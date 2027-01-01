import { setTimeout } from "node:timers/promises";

import { isRecord } from "@/functions";
import { Queue, Track } from "@/queue";
import { EventType, QueueEndReason, TrackEndReason } from "@/types";
import { VoiceManager, VoiceRegion, VoiceState } from "@/voice";

import type { Player } from "@/main";
import type { Node } from "@/node";
import type {
  APIPlayer,
  APITrack,
  CreateQueueOptions,
  EventPayload,
  LocalSyncReport,
  OperationStatus,
  PlayerUpdatePayload,
  QueueContext,
  RelocateReport,
  RelocateSkipReason,
  RemoteSyncReport,
  SyncReport,
  SyncTarget,
  TrackEndEventPayload,
  TrackExceptionEventPayload,
  TrackStartEventPayload,
  TrackStuckEventPayload,
} from "@/types";

interface RelocateEntry {
  load: number;
  value: Queue;
}

interface RelocateTarget {
  name: string;
  score: number;
  load: number;
  limit: number;
}

/**
 * Utility class for managing queues
 */
export class QueueManager<Context extends Record<string, unknown> = QueueContext> implements Partial<
  Map<string, Queue<Context>>
> {
  #player: Player;

  #cache = new Map<string, APIPlayer>();
  #queues = new Map<string, Queue<Context>>();

  #creates = new Map<string, Promise<Queue<Context>>>();
  #destroys = new Map<string, Promise<void>>();

  #syncs = new Map<string, Promise<SyncReport>>();
  #relocates = new Map<string, Promise<RelocateReport>>();

  constructor(player: Player) {
    if (player.queues === undefined) this.#player = player;
    else throw new Error("Manager already exists for this Player");
  }

  get player() {
    return this.#player;
  }

  get size() {
    return this.#queues.size;
  }

  /**
   * Raw lavalink player objects.
   * For reference or advanced usage only
   */
  get cache() {
    return this.#cache as ReadonlyMap<string, APIPlayer>;
  }

  get(guildId: string) {
    return this.#queues.get(guildId);
  }

  has(guildId: string) {
    return this.#queues.has(guildId);
  }

  keys() {
    return this.#queues.keys();
  }

  values() {
    return this.#queues.values();
  }

  entries() {
    return this.#queues.entries();
  }

  /**
   * Create a queue
   * @param options Options for creating the queue
   */
  async create(options: CreateQueueOptions<Context>) {
    if (!isRecord(options)) throw new Error("Create options must be an object");
    if (this.#creates.has(options.guildId)) return this.#creates.get(options.guildId)!;

    const promise = this.#create(options);
    this.#creates.set(options.guildId, promise);
    try {
      return await promise;
    } finally {
      this.#creates.delete(options.guildId);
    }
  }

  /**
   * Destroy a queue
   * @param guildId Id of the guild
   * @param reason Reason for destroying
   */
  async destroy(guildId: string, reason = "destroyed") {
    if (this.#destroys.has(guildId)) return this.#destroys.get(guildId)!;

    const promise = this.#destroy(guildId, reason);
    this.#destroys.set(guildId, promise);
    try {
      return await promise;
    } finally {
      this.#destroys.delete(guildId);
    }
  }

  /**
   * Sync queues by node
   * @param node Name of the node
   * @param target `local` for queue, `remote` for node (`local` by default)
   * @param delay Delay in milliseconds between each queue sync (`remote`) operation
   * @returns Summary of synced and missed/failed guilds
   */
  async sync(
    node: string,
    target: SyncTarget = "local",
    delay = this.#player.options.remoteSyncDelay
  ): Promise<SyncReport> {
    const _node = this.#player.nodes.get(node);
    if (!_node) throw new Error(`Node '${node}' not found`);
    if (!_node.ready) throw new Error(`Node '${node}' not ready`);

    if (target !== "local" && target !== "remote") throw new Error("Target must be 'local' or 'remote'");

    const key = `${node}:${target}`;
    if (this.#syncs.has(key)) return this.#syncs.get(key)!;

    const promise = this.#sync(_node, target, delay);
    this.#syncs.set(key, promise);
    try {
      return await promise;
    } finally {
      this.#syncs.delete(key);
    }
  }

  /**
   * Relocate queues by node
   * @param node Name of the node
   * @param delay Delay in milliseconds between each queue relocation
   * @returns Summary of relocated, skipped, and failed queues
   */
  async relocate(node: string, delay = this.#player.options.relocationDelay): Promise<RelocateReport> {
    if (!this.#player.nodes.has(node)) throw new Error(`Node '${node}' not found`);
    if (this.#relocates.has(node)) return this.#relocates.get(node)!;

    const promise = this.#relocate(node, delay);
    this.#relocates.set(node, promise);
    try {
      return await promise;
    } finally {
      this.#relocates.delete(node);
    }
  }

  async #create(options: CreateQueueOptions<Context>) {
    await this.#destroys.get(options.guildId);
    if (!this.#player.voices.has(options.guildId)) {
      await this.#player.voices.connect(options.guildId, options.voiceId, options);
    }
    return QueueManager._create(this, options);
  }

  async #destroy(guildId: string, reason: string) {
    try {
      await this.#creates.get(guildId);
    } catch {}
    const queue = this.#queues.get(guildId);
    if (!queue) return;
    try {
      await VoiceState._changePromise(queue.voice);
      await queue.rest.destroyPlayer(guildId);
    } catch {}
    await this.#player.voices.disconnect(guildId);
    VoiceManager._delete(this.#player.voices, guildId);
    this.#cache.delete(guildId);
    this.#queues.delete(guildId);
    this.#player.emit("queueDestroy", queue, reason);
  }

  #error(err: any) {
    return err instanceof Error ? err : new Error(`${err?.message ?? err}`);
  }

  #status(done: number, failed: number): OperationStatus {
    if (done === 0 && failed === 0) return "noop";
    if (failed === 0) return "complete";
    return done === 0 ? "failed" : "partial";
  }

  async #sync(node: Node, target: SyncTarget, delay: number) {
    const report = target === "local" ? await this.#syncLocal(node) : await this.#syncRemote(node.name, delay);
    this.#player.emit("queueSync", report);
    return report;
  }

  async #syncLocal(node: Node) {
    const report: LocalSyncReport = { node: node.name, target: "local", status: "noop", synced: [], missed: [] };
    for (const player of await node.rest.fetchPlayers()) {
      if (!this.#cache.has(player.guildId)) report.missed.push(player);
      else {
        QueueManager._update(this, player.guildId, player);
        report.synced.push(player.guildId);
      }
    }
    report.status = this.#status(report.synced.length, report.missed.length);
    return report;
  }

  async #syncRemote(node: string, delay: number) {
    const report: RemoteSyncReport = { node, target: "remote", status: "noop", synced: [], failed: [] };
    for (const queue of this.#queues.values().filter((q) => q.node.name === node)) {
      try {
        await queue.sync("remote");
        report.synced.push(queue.guildId);
      } catch (err) {
        report.failed.push({ guildId: queue.guildId, error: this.#error(err) });
      }
      await setTimeout(delay);
    }
    report.status = this.#status(report.synced.length, report.failed.length);
    return report;
  }

  #skipReason(queue: Queue, targets: number): RelocateSkipReason | null {
    if (targets === 0) return "noTargets";
    if (queue.unusable) return "unusable";
    if (queue.voice.reconnecting) return "reconnecting";
    if (queue.voice.changingNode) return "changingNode";
    return null;
  }

  #selectTarget(targets: RelocateTarget[]) {
    let curr = targets[0]!;
    for (const target of targets) {
      if (target.limit - target.load > curr.limit - curr.load) curr = target;
    }
    return curr;
  }

  #relocateTargets(node: string) {
    const targets: RelocateTarget[] = [];
    let totalScore = 0;
    for (const [name, stats] of this.#player.nodes.metrics) {
      if (name === node || !this.#player.nodes.state(name, "ready")) continue;
      const score = stats.memory * 0.6 + stats.workload * 0.4;
      totalScore += score;
      targets.push({ name, score, load: 0, limit: 0 });
    }
    if (targets.length === 0) return targets;
    if (totalScore === 0) {
      const score = 1 / targets.length;
      for (const target of targets) target.score = score;
    } else {
      for (const target of targets) target.score /= totalScore;
    }
    return targets;
  }

  async #relocate(node: string, delay: number) {
    const report: RelocateReport = { from: node, status: "noop", relocated: [], skipped: [], failed: [] };
    const targets = this.#relocateTargets(node);

    let totalLoad = 0;
    const entries = this.#queues
      .values()
      .reduce<RelocateEntry[]>((t, q) => {
        if (q.node.name !== node) return t;
        const reason = this.#skipReason(q, targets.length);
        if (reason !== null) report.skipped.push({ guildId: q.guildId, reason });
        else {
          const load = this.#cache.get(q.guildId)?.track == null ? 1 : 2;
          totalLoad += load;
          t.push({ load, value: q });
        }
        return t;
      }, [])
      .sort((a, b) => b.load - a.load);
    for (const target of targets) target.limit = target.score * totalLoad;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i]!;
      const reason = this.#skipReason(entry.value, targets.length);
      if (reason !== null) {
        report.skipped.push({ guildId: entry.value.guildId, reason });
        continue;
      }
      const target = this.#selectTarget(targets);
      try {
        await entry.value.voice.changeNode(target.name);
        report.relocated.push({ guildId: entry.value.guildId, to: target.name });
        target.load += entry.load;
      } catch (err) {
        report.failed.push({ guildId: entry.value.guildId, to: target.name, error: this.#error(err) });
      }
      await setTimeout(delay);
    }
    report.status = this.#status(report.relocated.length, report.failed.length);
    this.#player.emit("queueRelocate", report);
    return report;
  }

  #getLocalTrack(queue: Queue, track: APITrack, replaced = false) {
    if (!replaced && queue.current?.id === track.info.identifier) return queue.current;
    return new Track(track);
  }

  #onTrackStart(queue: Queue, payload: TrackStartEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track);
    this.#player.emit("trackStart", queue, track);
  }

  #onTrackError(queue: Queue, payload: TrackExceptionEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track);
    this.#player.emit("trackError", queue, track, payload.exception);
  }

  #onTrackStuck(queue: Queue, payload: TrackStuckEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track);
    this.#player.emit("trackStuck", queue, track, payload.thresholdMs);
  }

  async #onTrackEnd(queue: Queue, payload: TrackEndEventPayload) {
    const reason = payload.reason;
    const track = this.#getLocalTrack(queue, payload.track, reason === TrackEndReason.Replaced);
    this.#player.emit("trackFinish", queue, track, reason);

    if (reason !== TrackEndReason.Finished) return;

    if (queue.repeatMode !== "track" && track === queue.current) {
      queue.remove(0);
      queue.history.push(track);
    }
    try {
      const autoplay = queue.autoplay;
      if (queue.finished) {
        if (queue.repeatMode === "queue" && queue.hasPrevious) queue.upcoming.push(queue.history.shift()!);
        else if (autoplay) await queue.addRelated(track);
      }
      if (!queue.finished) {
        await queue.resume();
        return;
      }
      this.#player.emit("queueFinish", queue, autoplay ? QueueEndReason.NoRelated : QueueEndReason.Finished);
    } catch (err) {
      this.#player.emit("queueFinish", queue, QueueEndReason.RequestFailed, err);
    }
  }

  /**
   * @internal
   */
  static _onStateUpdate(self: QueueManager, payload: PlayerUpdatePayload) {
    const queue = self.#queues.get(payload.guildId);
    if (!queue) return;
    QueueManager._update(self, payload.guildId, { state: payload.state });
    const region = self.#player.voices.regions.get(queue.voice.regionId);
    if (region !== undefined) VoiceRegion._onPingUpdate(region, queue.node.name, payload.state);
    self.#player.emit("queueUpdate", queue, payload.state);
  }

  /**
   * @internal
   */
  static async _onEventUpdate(self: QueueManager, payload: EventPayload) {
    const cache = self.#cache.get(payload.guildId);
    const queue = self.#queues.get(payload.guildId);

    if (!cache || !queue) return;

    switch (payload.type) {
      case EventType.TrackStart:
        cache.track = payload.track;
        self.#onTrackStart(queue, payload);
        break;

      case EventType.TrackEnd:
        cache.track = null;
        return self.#onTrackEnd(queue, payload);

      case EventType.TrackException:
        cache.track = null;
        self.#onTrackError(queue, payload);
        break;

      case EventType.TrackStuck:
        cache.track = payload.track;
        self.#onTrackStuck(queue, payload);
        break;

      case EventType.WebSocketClosed:
        cache.state.connected = false;
        return VoiceManager._onVoiceClose(self.#player.voices, queue.voice, payload);
    }
  }

  /**
   * @internal
   */
  static _create<Context extends Record<string, unknown> = QueueContext>(
    self: QueueManager<Context>,
    options: CreateQueueOptions<Context>
  ) {
    if (self.#queues.has(options.guildId)) return self.#queues.get(options.guildId)!;
    const queue = new Queue(self.#player, options.guildId, options.context);
    self.#queues.set(options.guildId, queue);
    self.#player.emit("queueCreate", queue);
    return queue;
  }

  /**
   * @internal
   */
  static _update(self: QueueManager, guildId: string, payload: Partial<APIPlayer>, partial = true) {
    const data = self.#cache.get(guildId);
    if (data !== undefined) Object.assign(data, payload);
    else if (!partial) self.#cache.set(guildId, payload as APIPlayer);
  }

  /**
   * @internal
   */
  static _destroying(self: QueueManager, guildId: string) {
    return self.#destroys.has(guildId);
  }

  [Symbol.iterator]() {
    return this.#queues[Symbol.iterator]();
  }
}

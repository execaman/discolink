import { setImmediate } from "node:timers/promises";

import {
  OnEventUpdateSymbol,
  OnPingUpdateSymbol,
  OnStateUpdateSymbol,
  OnVoiceCloseSymbol,
  QueueCreateSymbol,
  QueueDestroySymbol,
  UpdateSymbol,
  VoiceDestroySymbol,
} from "@/constants/symbols";
import { isRecord, noop } from "@/functions";
import { Queue, Track } from "@/queue";
import { EventType, QueueEndReason, TrackEndReason } from "@/types";

import type { Player } from "@/main";
import type { Node } from "@/node";
import type {
  APIPlayer,
  APITrack,
  CreateQueueOptions,
  EventPayload,
  OperationStatus,
  PlayerUpdatePayload,
  QueueContext,
  RelocateReport,
  RelocateSkipReason,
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
  #cache = new Map<string, APIPlayer>();
  #queues = new Map<string, Queue<Context>>();

  #creates = new Map<string, Promise<Queue<Context>>>();
  #destroys = new Map<string, Promise<void>>();

  #syncs = new Map<string, Promise<SyncReport>>();
  #relocates = new Map<string, Promise<RelocateReport>>();

  readonly player: Player;

  constructor(player: Player) {
    if (player.queues === undefined) this.player = player;
    else throw new Error("Manager already exists for this Player");

    Object.defineProperty(this, "player" satisfies keyof QueueManager, {
      writable: false,
      enumerable: false,
      configurable: false,
    });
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
    if (!isRecord(options)) throw new Error("Queue create options must be an object");
    if (this.#creates.has(options.guildId)) return this.#creates.get(options.guildId)!;

    const resolver = Promise.withResolvers<Queue<Context>>();
    this.#creates.set(options.guildId, resolver.promise);

    await this.#destroys.get(options.guildId);
    try {
      if (!this.player.voices.has(options.guildId)) {
        await this.player.voices.connect(options.guildId, options.voiceId, options);
      }
      const queue = this[QueueCreateSymbol](options);
      resolver.resolve(queue);
    } catch (err) {
      resolver.reject(err);
    } finally {
      this.#creates.delete(options.guildId);
      return resolver.promise;
    }
  }

  /**
   * Destroy a queue
   * @param guildId Id of the guild
   * @param reason Reason for destroying
   */
  async destroy(guildId: string, reason = "destroyed") {
    try {
      await this.#creates.get(guildId);
    } catch {}

    if (this.#destroys.has(guildId)) return this.#destroys.get(guildId)!;

    const queue = this.#queues.get(guildId);
    if (!queue) return;

    const resolver = Promise.withResolvers<void>();
    this.#destroys.set(guildId, resolver.promise);
    try {
      await queue.rest.destroyPlayer(guildId).catch(noop);
      await this.player.voices.disconnect(guildId);
      this.player.voices[VoiceDestroySymbol](guildId);
      this.#cache.delete(guildId);
      this.#queues.delete(guildId);
      this.player.emit("queueDestroy", queue, reason);
    } finally {
      this.#destroys.delete(guildId);
      resolver.resolve();
      return resolver.promise;
    }
  }

  /**
   * Sync queues by node
   * @param node Name of the node
   * @param target `local` for queue, `remote` for node (`local` by default)
   * @returns Summary of synced and failed guilds
   */
  async sync(node: string, target: SyncTarget = "local"): Promise<SyncReport> {
    const _node = this.player.nodes.get(node);
    if (!_node) throw new Error(`Node '${node}' not found`);
    if (!_node.ready) throw new Error(`Node '${node}' not ready`);

    if (target !== "local" && target !== "remote") throw new Error("Target must be 'local' or 'remote'");

    const key = `${node}:${target}`;
    if (this.#syncs.has(key)) return this.#syncs.get(key)!;

    const promise = this.#sync(_node, target);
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
   * @returns Summary of relocated, skipped, and failed queues
   */
  async relocate(node: string): Promise<RelocateReport> {
    if (!this.player.nodes.has(node)) throw new Error(`Node '${node}' not found`);
    if (this.#relocates.has(node)) return this.#relocates.get(node)!;

    const promise = this.#relocate(node);
    this.#relocates.set(node, promise);
    try {
      return await promise;
    } finally {
      this.#relocates.delete(node);
    }
  }

  #error(err: any) {
    return err instanceof Error ? err : new Error(`${err?.message ?? err}`);
  }

  #status(done: number, failed: number): OperationStatus {
    if (done === 0 && failed === 0) return "noop";
    if (failed === 0) return "complete";
    return done === 0 ? "failed" : "partial";
  }

  async #sync(node: Node, target: SyncTarget) {
    const report = target === "local" ? await this.#syncLocal(node) : await this.#syncRemote(node.name);
    this.player.emit("queueSync", report);
    return report;
  }

  async #syncLocal(node: Node) {
    const report: SyncReport = { node: node.name, target: "local", status: "noop", synced: [], failed: [] };
    try {
      for (const player of await node.rest.fetchPlayers()) {
        this[UpdateSymbol](player.guildId, player);
        if (this.#cache.has(player.guildId)) report.synced.push(player.guildId);
      }
      report.status = this.#status(report.synced.length, 0);
    } catch (err) {
      report.status = "failed";
      report.error = this.#error(err);
    }
    return report;
  }

  async #syncRemote(node: string) {
    const report: SyncReport = { node, target: "remote", status: "noop", synced: [], failed: [] };
    for (const queue of this.#queues.values().filter((q) => q.node.name === node)) {
      try {
        await queue.sync("remote");
        report.synced.push(queue.guildId);
      } catch (err) {
        report.failed.push({ guildId: queue.guildId, error: this.#error(err) });
      }
      await setImmediate();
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
    for (const [name, stats] of this.player.nodes.metrics) {
      if (name === node || !this.player.nodes.state(name, "ready")) continue;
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

  async #relocate(node: string) {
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
      await setImmediate();
    }
    report.status = this.#status(report.relocated.length, report.failed.length);
    this.player.emit("queueRelocate", report);
    return report;
  }

  #getLocalTrack(queue: Queue, track: APITrack, replaced = false) {
    if (!replaced && queue.track?.id === track.info.identifier) return queue.track;
    return new Track(track);
  }

  #onTrackStart(queue: Queue, payload: TrackStartEventPayload) {
    this.player.emit("trackStart", queue, this.#getLocalTrack(queue, payload.track));
  }

  #onTrackError(queue: Queue, payload: TrackExceptionEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track);
    this.player.emit("trackError", queue, track, payload.exception);
  }

  #onTrackStuck(queue: Queue, payload: TrackStuckEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track);
    this.player.emit("trackStuck", queue, track, payload.thresholdMs);
  }

  async #onTrackEnd(queue: Queue, payload: TrackEndEventPayload) {
    const track = this.#getLocalTrack(queue, payload.track, payload.reason === TrackEndReason.Replaced);
    switch (payload.reason) {
      case TrackEndReason.Cleanup:
        if (track.id !== queue.track?.id) break;
        queue.previousTracks.push(queue.tracks.shift()!);
        break;
      case TrackEndReason.Finished:
        if (track.id !== queue.track?.id) break;
        if (queue.repeatMode !== "track") queue.previousTracks.push(queue.tracks.shift()!);
        break;
      default:
        this.player.emit("trackFinish", queue, track, payload.reason);
        return;
    }
    this.player.emit("trackFinish", queue, track, payload.reason);
    try {
      if (queue.finished) {
        if (queue.hasPrevious && queue.repeatMode === "queue") queue.tracks.push(queue.previousTracks.shift()!);
        else if (queue.autoplay) await queue.addRelated(track);
      }
      if (!queue.finished) {
        await queue.resume();
        return;
      }
      const reason = queue.autoplay ? QueueEndReason.NoRelated : QueueEndReason.Finished;
      this.player.emit("queueFinish", queue, reason);
    } catch (err) {
      this.player.emit("queueFinish", queue, QueueEndReason.RequestFailed, err);
    }
  }

  [OnStateUpdateSymbol](payload: PlayerUpdatePayload) {
    const queue = this.#queues.get(payload.guildId);
    if (!queue) return;
    this[UpdateSymbol](payload.guildId, { state: payload.state });
    this.player.voices.regions.get(queue.voice.regionId)?.[OnPingUpdateSymbol](queue.node.name, payload.state);
    this.player.emit("queueUpdate", queue, payload.state);
  }

  async [OnEventUpdateSymbol](payload: EventPayload) {
    const cache = this.#cache.get(payload.guildId);
    const queue = this.#queues.get(payload.guildId);

    if (!cache || !queue) return;

    switch (payload.type) {
      case EventType.TrackStart:
        cache.track = payload.track;
        this.#onTrackStart(queue, payload);
        break;

      case EventType.TrackEnd:
        cache.track = null;
        return this.#onTrackEnd(queue, payload);

      case EventType.TrackException:
        cache.track = null;
        this.#onTrackError(queue, payload);
        break;

      case EventType.TrackStuck:
        cache.track = payload.track;
        this.#onTrackStuck(queue, payload);
        break;

      case EventType.WebSocketClosed:
        cache.state.connected = false;
        return this.player.voices[OnVoiceCloseSymbol](queue.voice, payload);
    }
  }

  [QueueCreateSymbol](options: CreateQueueOptions<Context>) {
    if (this.#queues.has(options.guildId)) return this.#queues.get(options.guildId)!;
    const queue = new Queue<Context>(this.player, options.guildId, options.context);
    this.#queues.set(options.guildId, queue);
    this.player.emit("queueCreate", queue);
    return queue;
  }

  [QueueDestroySymbol](guildId: string) {
    return this.#destroys.get(guildId);
  }

  [UpdateSymbol](guildId: string, payload: Partial<APIPlayer>, partial = true) {
    const data = this.#cache.get(guildId);
    if (data !== undefined) Object.assign(data, payload);
    else if (!partial) this.#cache.set(guildId, payload as APIPlayer);
  }

  [Symbol.iterator]() {
    return this.#queues[Symbol.iterator]();
  }
}

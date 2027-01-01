import { clearTimeout, setTimeout } from "node:timers";

import { SnowflakeRegex, VoiceRegionIdRegex } from "@/constants";
import { isString, noop } from "@/functions";
import { QueueManager } from "@/queue";
import { VoiceCloseCodes } from "@/types";
import { VoiceRegion, VoiceState } from "@/voice";

import type { Player } from "@/main";
import type { Node } from "@/node";
import type {
  BotReadyPayload,
  BotVoiceState,
  ConnectOptions,
  CreateQueueOptions,
  DiscordDispatchPayload,
  PlayerUpdateRequestBody,
  VoiceServerUpdatePayload,
  VoiceStateUpdatePayload,
  WebSocketClosedEventPayload,
} from "@/types";

interface JoinRequest extends PromiseWithResolvers<VoiceState> {
  voiceId: string;
}

interface VoiceUpdatePayloads {
  state?: VoiceStateUpdatePayload["d"];
  server?: VoiceServerUpdatePayload["d"];
}

interface VoiceUpdateResolver extends PromiseWithResolvers<VoiceUpdatePayloads> {
  timeout: NodeJS.Timeout;
  updates: VoiceUpdatePayloads;
}

/**
 * Utility class for managing voice connections
 */
export class VoiceManager implements Partial<Map<string, VoiceState>> {
  #player: Player;

  #cache = new Map<string, BotVoiceState>();
  #voices = new Map<string, VoiceState>();

  #joins = new Map<string, JoinRequest>();
  #leaves = new Map<string, PromiseWithResolvers<void>>();

  #updates = new Map<string, Promise<void>>();
  #resolvers = new Map<string, VoiceUpdateResolver>();

  readonly regions = new Map<string, VoiceRegion>();

  constructor(player: Player) {
    if (player.voices === undefined) this.#player = player;
    else throw new Error("Manager already exists for this Player");

    Object.defineProperty(this, "regions" satisfies keyof VoiceManager, {
      writable: false,
      configurable: false,
    });
  }

  get player() {
    return this.#player;
  }

  get size() {
    return this.#voices.size;
  }

  /**
   * Raw voice state objects.
   * For reference or advanced usage only
   */
  get cache() {
    return this.#cache as ReadonlyMap<string, BotVoiceState>;
  }

  get(guildId: string) {
    return this.#voices.get(guildId);
  }

  has(guildId: string) {
    return this.#voices.has(guildId);
  }

  keys() {
    return this.#voices.keys();
  }

  values() {
    return this.#voices.values();
  }

  entries() {
    return this.#voices.entries();
  }

  /**
   * Connect to a voice channel
   * @param guildId Id of the guild
   * @param voiceId Id of the voice channel
   * @param options Options for the queue to be created
   */
  async connect(guildId: string, voiceId: string, options?: ConnectOptions) {
    if (!isString(guildId, SnowflakeRegex)) throw new Error("Guild Id is not a valid Discord Id");
    if (!isString(voiceId, SnowflakeRegex)) throw new Error("Voice Id is not a valid Discord Id");

    if (this.#joins.has(guildId)) {
      const request = this.#joins.get(guildId)!;
      if (request.voiceId === voiceId) return request.promise;
      throw new Error("Another connection to the same guild is in progress");
    }

    const request: JoinRequest = { ...Promise.withResolvers<VoiceState>(), voiceId };
    this.#joins.set(guildId, request);
    try {
      await this.#leaves.get(guildId)?.promise;

      let voice = this.#voices.get(guildId);
      if (voice !== undefined) this.#validateVoice(voice);

      const inSameVC = voice?.channelId === voiceId && voice.joined;
      if (inSameVC && voice?.connected) {
        request.resolve(voice);
        return request.promise;
      }

      const updates = inSameVC ? {} : await this.#awaitVoiceUpdates(guildId, voiceId, options?.timeout);
      if (!voice) voice = await this.#handleNew(updates, options);
      else await this.#handleExisting(voice, updates, false);

      this.#validateVoice(voice);
      request.resolve(voice);
    } catch (err) {
      if (!this.#voices.has(guildId) && !this.#leaves.has(guildId)) await this.#leave(guildId, options?.timeout);
      request.reject(err);
    } finally {
      this.#joins.delete(guildId);
    }
    return request.promise;
  }

  /**
   * Disconnect from a voice channel
   * @param guildId Id of the guild
   * @param timeout Timeout for state update in ms
   */
  async disconnect(guildId: string, timeout = this.#player.options.voiceTimeout) {
    if (this.#leaves.has(guildId)) return this.#leaves.get(guildId)!.promise;

    const resolver = Promise.withResolvers<void>();
    this.#leaves.set(guildId, resolver);

    try {
      await this.#joins.get(guildId)?.promise;
    } catch {}
    await this.#leave(guildId, timeout, resolver);

    this.#leaves.delete(guildId);
    resolver.resolve();
    return resolver.promise;
  }

  #createRegion(endpoint: string) {
    const regionId = endpoint.match(VoiceRegionIdRegex)?.[0] ?? "unknown";
    if (this.regions.has(regionId)) return this.regions.get(regionId)!;
    const region = new VoiceRegion(this.#player, regionId);
    this.regions.set(regionId, region);
    return region;
  }

  #validateVoice(input: string | VoiceState) {
    const voice = typeof input === "string" ? this.#voices.get(input) : input;
    if (!voice || voice.unusable) throw new Error("Connection is (or being) destroyed");
    return voice;
  }

  async #updatePlayer(isNew: boolean, node: Node, guildId: string, options: PlayerUpdateRequestBody) {
    if (!isNew) {
      const voice = this.#validateVoice(guildId);
      if (voice.changingNode) {
        try {
          await VoiceState._changePromise(voice);
        } catch {}
        this.#validateVoice(voice);
      }
      node = voice.node;
    }
    const player = await node.rest.updatePlayer(guildId, options);
    QueueManager._update(this.#player.queues, guildId, player, false);
  }

  async #handleNew({ state, server }: VoiceUpdatePayloads, options?: ConnectOptions) {
    if (!state && !server) throw new Error("No voice updates received");

    if (!state) throw new Error("No state update received");
    if (state.channel_id == null) throw new Error("No channel id received");

    if (!server) throw new Error("No server update received");
    if (server.endpoint == null) throw new Error("No server endpoint received");

    const region = this.#createRegion(server.endpoint);
    const node = options?.node === undefined ? region.getRelevantNode() : this.#player.nodes.get(options.node);

    if (!node?.ready) {
      if (node !== undefined) throw new Error(`Node '${node.name}' not ready`);
      else throw new Error(options?.node === undefined ? "No nodes available" : `Node '${options.node}' not found`);
    }

    const config: PlayerUpdateRequestBody = {};

    if (options?.filters !== undefined) config.filters = options.filters;
    if (options?.volume !== undefined) config.volume = options.volume;

    await this.#updatePlayer(true, node, server.guild_id, {
      ...config,
      voice: {
        channelId: state.channel_id,
        endpoint: server.endpoint,
        sessionId: state.session_id,
        token: server.token,
      },
    });

    this.#cache.set(server.guild_id, {
      channel_id: state.channel_id,
      deaf: state.deaf,
      endpoint: server.endpoint,
      in_channel: true,
      mute: state.mute,
      reconnecting: false,
      region_id: region.id,
      self_deaf: state.self_deaf,
      self_mute: state.self_mute,
      session_id: state.session_id,
      suppress: state.suppress,
      token: server.token,
    });

    const voice = new VoiceState(this.#player, node.name, server.guild_id);
    this.#voices.set(server.guild_id, voice);

    const opts: CreateQueueOptions = { guildId: server.guild_id, voiceId: state.channel_id };
    if (options?.context !== undefined) opts.context = options.context;

    QueueManager._create(this.#player.queues, opts);
    this.#player.emit("voiceConnect", voice);
    return voice;
  }

  #serialize(guildId: string, fn: () => Promise<void>) {
    const previous = this.#updates.get(guildId) ?? Promise.resolve();
    const current = previous.then(fn, fn);
    const settled = current.then(noop, noop);
    this.#updates.set(guildId, settled);
    settled.then(() => {
      if (this.#updates.get(guildId) === settled) this.#updates.delete(guildId);
    });
    return current;
  }

  #handleExisting(voice: VoiceState, { state, server }: VoiceUpdatePayloads, strict = true) {
    return this.#serialize(voice.guildId, async () => {
      if (strict && !state && !server) return;

      const cache = this.#cache.get(voice.guildId);
      if (!cache) return;

      let shouldConnect = !strict && !voice.connected;

      if (state !== undefined) {
        if (state.channel_id == null) cache.in_channel = false;
        else if (state.channel_id !== cache.channel_id || !cache.in_channel) {
          shouldConnect = true;
          cache.in_channel = true;
          cache.channel_id = state.channel_id;
        }
        if (state.session_id !== cache.session_id) {
          shouldConnect = true;
          cache.session_id = state.session_id;
        }
        cache.deaf = state.deaf;
        cache.mute = state.mute;
        cache.self_deaf = state.self_deaf;
        cache.self_mute = state.self_mute;
        cache.suppress = state.suppress;
      }

      if (server?.endpoint != null && (server.endpoint !== cache.endpoint || server.token !== cache.token)) {
        shouldConnect = true;
        cache.token = server.token;
        cache.endpoint = server.endpoint;
        cache.region_id = this.#createRegion(server.endpoint).id;
      }

      if (!shouldConnect || !cache.in_channel) return;

      const connected = voice.connected;
      await this.#updatePlayer(false, voice.node, voice.guildId, {
        voice: {
          channelId: cache.channel_id,
          endpoint: cache.endpoint,
          sessionId: cache.session_id,
          token: cache.token,
        },
      });
      if (!connected) this.#player.emit("voiceConnect", voice);
    });
  }

  async #sendVoiceUpdate(guildId: string, channelId: string | null) {
    return this.#player.options.forwardVoiceUpdate(guildId, {
      op: 4,
      d: {
        guild_id: guildId,
        channel_id: channelId,
        self_deaf: channelId !== null,
        self_mute: false,
      },
    });
  }

  async #awaitVoiceUpdates(guildId: string, voiceId: string, timeout = this.#player.options.voiceTimeout) {
    const resolver = Promise.withResolvers<VoiceUpdatePayloads>() as VoiceUpdateResolver;
    resolver.updates = {};
    resolver.timeout = setTimeout(resolver.resolve, timeout, resolver.updates);
    this.#resolvers.set(guildId, resolver);
    try {
      await this.#sendVoiceUpdate(guildId, voiceId);
      return await resolver.promise;
    } catch (err) {
      resolver.reject(err);
      return resolver.promise;
    } finally {
      clearTimeout(resolver.timeout);
      this.#resolvers.delete(guildId);
    }
  }

  async #leave(guildId: string, timeout = this.#player.options.voiceTimeout, resolver = this.#leaves.get(guildId)) {
    if (this.#voices.get(guildId)?.joined === false) return;
    const clear = resolver === undefined;
    resolver ??= Promise.withResolvers<void>();
    if (clear) this.#leaves.set(guildId, resolver);
    const timer = setTimeout(resolver.resolve, timeout);
    try {
      await this.#sendVoiceUpdate(guildId, null);
      const cache = this.#cache.get(guildId);
      if (cache !== undefined) cache.in_channel = false;
      await resolver.promise;
    } catch {
      if (clear) resolver.resolve();
    } finally {
      clearTimeout(timer);
      if (clear) this.#leaves.delete(guildId);
    }
  }

  /**
   * Handle payloads received by your bot
   * @param payload Dispatched payload
   */
  handleDispatch(payload: unknown): Promise<void>;
  async handleDispatch(payload: DiscordDispatchPayload) {
    if (payload.op !== 0) return;
    switch (payload.t) {
      case "VOICE_STATE_UPDATE":
        return this.#onStateUpdate(payload.d);
      case "VOICE_SERVER_UPDATE":
        return this.#onServerUpdate(payload.d);
      case "READY":
        return this.#onClientReady(payload.d);
    }
  }

  async #onClientReady(data: BotReadyPayload["d"]) {
    if (this.#player.ready) return;
    if (!this.#player.options.autoInit) return;
    return this.#player.init(data.user.id);
  }

  async #onStateUpdate(state: VoiceStateUpdatePayload["d"]) {
    if (!state.guild_id || state.user_id !== this.#player.clientId) return;
    const joined = state.channel_id != null;
    const resolver = this.#resolvers.get(state.guild_id);
    if (resolver !== undefined) {
      resolver.updates.state = state;
      if (!resolver.updates.server) resolver.timeout.refresh();
      else resolver.resolve(resolver.updates);
      if (!joined) this.#leaves.get(state.guild_id)?.resolve();
      return;
    }
    const voice = this.#voices.get(state.guild_id);
    if (voice !== undefined) {
      const leaving = this.#leaves.get(state.guild_id);
      const promise = this.#handleExisting(voice, { state }).catch(noop);
      return joined || !leaving ? promise : promise.finally(leaving.resolve);
    }
    if (!joined) this.#leaves.get(state.guild_id)?.resolve();
  }

  async #onServerUpdate(server: VoiceServerUpdatePayload["d"]) {
    const resolver = this.#resolvers.get(server.guild_id);
    if (!resolver) {
      const voice = this.#voices.get(server.guild_id);
      if (!voice) return;
      return this.#handleExisting(voice, { server }).catch(noop);
    }
    resolver.updates.server = server;
    if (!resolver.updates.state) resolver.timeout.refresh();
    else resolver.resolve(resolver.updates);
  }

  /**
   * @internal
   */
  static async _onVoiceClose(self: VoiceManager, voice: VoiceState, payload: WebSocketClosedEventPayload) {
    let shouldReconnect = false;
    switch (payload.code) {
      case VoiceCloseCodes.AuthenticationFailed:
      case VoiceCloseCodes.ServerNotFound:
      case VoiceCloseCodes.SessionNoLongerValid: {
        if (voice.reconnecting || !self.#player.options.voiceReconnect) break;
        const cache = self.#cache.get(payload.guildId);
        if (cache !== undefined) cache.reconnecting = !voice.unusable;
        shouldReconnect = true;
        break;
      }
    }
    self.#player.emit("voiceClose", voice, payload.code, payload.reason, payload.byRemote);
    if (!shouldReconnect || voice.unusable) return;
    try {
      await voice.reconnect();
      if (voice.joined) return;
      self.#player.emit("voiceDisconnect", voice, payload);
    } catch (err) {
      self.#player.emit("voiceDisconnect", voice, { ...payload, error: err });
    }
  }

  /**
   * @internal
   */
  static _delete(self: VoiceManager, guildId: string) {
    self.#cache.delete(guildId);
    self.#voices.delete(guildId);
  }

  [Symbol.iterator]() {
    return this.#voices[Symbol.iterator]();
  }
}

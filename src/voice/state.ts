import { NodeChangeSymbol, QueueDestroySymbol } from "@/constants/symbols";
import { noop } from "@/functions";

import type { Player } from "@/main";
import type { Node } from "@/node";
import type { APIPlayer, BotVoiceState, PlayerUpdateRequestBody } from "@/types";

/**
 * Class representing voice state of the bot as a guild member
 */
export class VoiceState {
  #changePromise: Promise<void> | null = null;
  #reconnectPromise: Promise<VoiceState> | null = null;

  #state: BotVoiceState;
  #player: APIPlayer;

  #node: Node;

  /**
   * Id of the guild
   */
  readonly guildId: string;
  readonly player: Player;

  constructor(player: Player, node: string, guildId: string) {
    if (player.voices.has(guildId)) throw new Error(`An identical voice state already exists`);

    const _node = player.nodes.get(node);

    if (!_node) throw new Error(`Node '${node}' not found`);
    if (!_node.ready) throw new Error(`Node '${node}' not ready`);

    const state = player.voices.cache.get(guildId);
    if (!state) throw new Error(`No connection found for guild '${guildId}'`);

    const _player = player.queues.cache.get(guildId);
    if (!_player) throw new Error(`No player found for guild '${guildId}'`);

    this.#node = _node;

    this.#state = state;
    this.#player = _player;

    this.guildId = guildId;
    this.player = player;

    const immutable: PropertyDescriptor = {
      writable: false,
      configurable: false,
    };

    Object.defineProperties(this, {
      guildId: immutable,
      player: { ...immutable, enumerable: false },
    } satisfies { [K in keyof VoiceState]?: PropertyDescriptor });
  }

  /**
   * Node of the voice connection
   */
  get node() {
    return this.#node;
  }

  /**
   * Ping of the node with the voice server
   */
  get ping() {
    return this.#player.state.ping;
  }

  /**
   * Token for the voice server
   */
  get token() {
    return this.#state.token;
  }

  /**
   * Endpoint of the voice server
   */
  get endpoint() {
    return this.#state.endpoint;
  }

  /**
   * Id of the voice region
   */
  get regionId() {
    return this.#state.region_id;
  }

  /**
   * Id of the voice session
   */
  get sessionId() {
    return this.#state.session_id;
  }

  /**
   * Id of the voice channel
   */
  get channelId() {
    return this.#state.channel_id;
  }

  /**
   * Whether the bot has deafened itself
   */
  get selfDeaf() {
    return this.#state.self_deaf;
  }

  /**
   * Whether the bot has muted itself
   */
  get selfMute() {
    return this.#state.self_mute;
  }

  /**
   * Whether the bot is deafened by the guild
   */
  get serverDeaf() {
    return this.#state.deaf;
  }

  /**
   * Whether the bot is muted by the guild
   */
  get serverMute() {
    return this.#state.mute;
  }

  /**
   * Whether the bot is in a voice channel at all
   */
  get joined() {
    return this.#state.in_channel;
  }

  /**
   * Whether the bot is suppressed (in stage audience, i.e. not a speaker)
   */
  get suppressed() {
    return this.#state.suppress;
  }

  /**
   * Whether the queue associated with this voice state is (or being) destroyed
   */
  get unusable() {
    return this.destroyed || this.player.queues[QueueDestroySymbol](this.guildId) !== undefined;
  }

  /**
   * Whether the queue associated with this voice state is destroyed
   */
  get destroyed() {
    return this.player.voices.get(this.guildId) !== this;
  }

  /**
   * Whether the node is connected to the voice server
   */
  get connected() {
    return this.#player.state.connected;
  }

  /**
   * Whether a reconnect is in progress
   */
  get reconnecting() {
    return this.#state.reconnecting;
  }

  /**
   * Whether the node has disconnected from the voice server and no attempts are being made to reconnect
   */
  get disconnected() {
    return !this.connected && !this.reconnecting;
  }

  /**
   * Whether the node of the voice connection is being changed
   */
  get changingNode() {
    return this.#changePromise !== null;
  }

  /**
   * Connect to a voice channel in guild by Id (current if not specified)
   * @param channelId Id of the voice channel
   */
  async connect(channelId = this.#state.channel_id) {
    return this.player.voices.connect(this.guildId, channelId);
  }

  /**
   * Rejoin current voice channel
   */
  async reconnect() {
    if (this.#reconnectPromise !== null) return this.#reconnectPromise;
    const resolver = Promise.withResolvers<VoiceState>();
    this.#reconnectPromise = resolver.promise;
    this.#state.reconnecting = true;
    try {
      await this.disconnect();
      const voice = await this.connect();
      resolver.resolve(voice);
    } catch (err) {
      resolver.reject(err);
    } finally {
      this.#state.reconnecting = false;
      this.#reconnectPromise = null;
      return resolver.promise;
    }
  }

  /**
   * Disconnect from the current voice channel
   */
  async disconnect() {
    return this.player.voices.disconnect(this.guildId);
  }

  /**
   * Change the node of the voice connection
   * @param name Name of the node. Auto-picks if not specified and throws if none are available.
   */
  async changeNode(name?: string) {
    name ??= this.player.voices.regions.get(this.regionId)?.getRelevantNode(this.#node.name)?.name;
    if (name === undefined) throw new Error("No nodes available");

    const node = this.player.nodes.get(name);

    if (!node) throw new Error(`Node '${name}' not found`);
    if (!node.ready) throw new Error(`Node '${name}' not ready`);

    if (this.#changePromise !== null) return this.#changePromise;
    if (name === this.#node.name) throw new Error(`Already on node '${name}'`);

    const resolver = Promise.withResolvers<void>();
    this.#changePromise = resolver.promise;

    const request: PlayerUpdateRequestBody = {
      voice: {
        channelId: this.#state.channel_id,
        endpoint: this.#state.endpoint,
        sessionId: this.#state.session_id,
        token: this.#state.token,
      },
      filters: this.#player.filters,
      paused: this.#player.paused,
      volume: this.#player.volume,
    };

    const track = this.#player.track;
    const wasPlaying = !this.#player.paused && track != null;

    if (wasPlaying && this.player.nodes.supports("source", track.info.sourceName, node.name)) {
      request.track = { encoded: track.encoded, userData: track.userData };
      request.position = this.#player.state.position;
    }

    await this.#node.rest.destroyPlayer(this.guildId).catch(noop);

    const previousNode = this.#node;
    this.#node = node;

    try {
      if (this.unusable) throw new Error("Connection is (or being) destroyed");
      const player = await node.rest.updatePlayer(this.guildId, request);
      Object.assign(this.#player, player);
      this.player.emit("voiceChange", this, previousNode, wasPlaying);
      resolver.resolve();
    } catch (err) {
      resolver.reject(err);
    } finally {
      this.#changePromise = null;
      return resolver.promise;
    }
  }

  [NodeChangeSymbol]() {
    return this.#changePromise;
  }
}

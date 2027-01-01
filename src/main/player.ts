import { EventEmitter } from "node:events";

import { DefaultPlayerOptions, SnowflakeRegex } from "@/constants";
import { isPlugin, isString } from "@/functions";
import { NodeManager } from "@/node";
import { Playlist, Queue, QueueManager, Track } from "@/queue";
import { LoadType } from "@/types";
import { VoiceManager } from "@/voice";

import type {
  CommonUserData,
  ConstrainEventMap,
  CreateQueueOptions,
  JsonObject,
  MergeUnionType,
  PlayOptions,
  PlayableSource,
  PlayerEventMap,
  PlayerInstanceOptions,
  PlayerOptions,
  PlayerPlugin,
  PluginEventMap,
  PluginRecord,
  QueueContext,
  RepeatMode,
  SearchOptions,
  SearchResult,
} from "@/types";

/**
 * Main class putting together all essential managers, also the entry point to get you started
 */
export class Player<
  Context extends Record<string, unknown> = QueueContext,
  Plugins extends PlayerPlugin[] = [],
> extends EventEmitter<ConstrainEventMap<PlayerEventMap & MergeUnionType<PluginEventMap<Plugins[number]>>>> {
  #initialized = false;
  #initPromise: Promise<void> | null = null;

  #clientId: string | null = null;

  readonly options: PlayerInstanceOptions;
  readonly plugins: PluginRecord<Plugins>;

  readonly nodes: NodeManager;
  readonly voices: VoiceManager;
  readonly queues: QueueManager<Context>;

  constructor(options: PlayerOptions<Plugins>) {
    super({ captureRejections: false });

    const _options = { ...DefaultPlayerOptions, ...options };

    if (typeof _options.forwardVoiceUpdate !== "function") throw new Error("Missing voice update function");

    this.options = _options;
    this.plugins = {} as PluginRecord<Plugins>;

    if (_options.plugins !== undefined) {
      for (const plugin of _options.plugins) {
        if (!isPlugin(plugin)) throw new Error("Invalid set of plugin(s)");
        (this.plugins as { [x: string]: PlayerPlugin })[plugin.name] = plugin;
      }
      delete _options.plugins;
    }

    this.nodes = new NodeManager(this);
    this.voices = new VoiceManager(this);
    this.queues = new QueueManager(this);

    const immutable: PropertyDescriptor = {
      writable: false,
      configurable: false,
    };

    Object.defineProperties(this, {
      options: immutable,
      plugins: immutable,
      nodes: immutable,
      voices: immutable,
      queues: immutable,
    } satisfies { [k in keyof Player]?: PropertyDescriptor });
  }

  /**
   * Whether the player is initialized
   */
  get ready() {
    return this.#initialized;
  }

  /**
   * Id of the Discord bot
   */
  get clientId() {
    return this.#clientId;
  }

  /**
   * Initialize the player
   * @param clientId Id of the Discord bot
   * @param nodes List of node create options
   */
  async init(clientId: string, nodes = this.options.nodes) {
    if (!isString(clientId, SnowflakeRegex)) throw new Error("Client Id is not a valid Discord Id");
    if (this.#initPromise !== null) return this.#initPromise;
    if (this.#initialized) return;

    const resolver = Promise.withResolvers<void>();
    this.#initPromise = resolver.promise;

    this.#clientId = clientId;
    try {
      nodes?.forEach((node) => this.nodes.create(node));
      for (const plugin of Object.values<PlayerPlugin>(this.plugins)) plugin.init(this);
      await this.nodes.connect();
      this.#initialized = true;
      (this as Player).emit("init");
      resolver.resolve();
    } catch (err) {
      resolver.reject(err);
    } finally {
      this.#initPromise = null;
    }
    return resolver.promise;
  }

  /**
   * Get the queue of a guild
   * @param guildId Id of the guild
   */
  getQueue(guildId: string): Queue<Context> | undefined;
  /**
   * Get the queue of a guild
   * @param guildId Id of the guild
   * @param error Whether to throw an error if no queue is found
   */
  getQueue(guildId: string, error: true): Queue<Context>;
  getQueue(guildId: string, error?: true) {
    const queue = this.queues.get(guildId);
    if (error && !queue) throw new Error(`No queue found for guild '${guildId}'`);
    return queue;
  }

  /**
   * Clear tracks from a guild's queue
   * @param guildId Id of the guild
   * @param group `history` or `upcoming` (both if none specified)
   */
  clearQueue(guildId: string, group?: "history" | "upcoming") {
    return this.getQueue(guildId, true).clear(group);
  }

  /**
   * Create (or get) the queue of a guild
   * @param options Queue create options
   */
  async createQueue(options: CreateQueueOptions<Context>) {
    return this.queues.create(options);
  }

  /**
   * Destroy the queue of a guild
   * @param guildId Id of the guild
   * @param reason Reason for destroying
   */
  async destroyQueue(guildId: string, reason?: string) {
    return this.queues.destroy(guildId, reason);
  }

  /**
   * Search tracks by query
   * @param query Query or URL
   * @param options Search options
   */
  async search(query: string, options?: SearchOptions): Promise<SearchResult> {
    if (!isString(query, "non-empty")) throw new Error("Query must be a non-empty string");

    const node = options?.node === undefined ? this.nodes.relevant()[0] : this.nodes.get(options.node);
    if (!node) throw new Error(options?.node === undefined ? "No nodes available" : `Node '${options.node}' not found`);

    query = isString(query, "url") ? query : `${options?.prefix ?? this.options.queryPrefix}:${query}`;
    const result = await node.rest.loadTracks(query);

    switch (result.loadType) {
      case LoadType.Empty:
        return { node: node.name, type: "empty", data: [] };
      case LoadType.Error:
        return { node: node.name, type: "error", data: result.data };
      case LoadType.Playlist:
        return { node: node.name, type: "playlist", data: new Playlist(result.data) };
      case LoadType.Search:
        return { node: node.name, type: "query", data: result.data.map((t) => new Track(t)) };
      case LoadType.Track:
        return { node: node.name, type: "track", data: new Track(result.data) };
      default:
        throw new Error(`Unexpected load result type from node '${node.name}'`);
    }
  }

  /**
   * Add (or resolve) a source to a guild's queue and start playback if the queue is stopped
   * @param source Source to play from
   * @param options Play options
   */
  async play(source: string | PlayableSource, options: PlayOptions<Context>) {
    const _options: typeof options = { useSameNode: this.options.useSameNode, ...options };
    let queue = this.queues.get(_options.guildId);
    if (typeof source === "string") {
      let result: SearchResult;
      if (!queue) result = await this.search(source, _options);
      else result = await queue.search(source, _options.prefix);
      if (result.type === "empty") throw new Error(`No results found for '${source}'`);
      if (result.type === "error") throw new Error(result.data.message ?? result.data.cause, { cause: result.data });
      source = result.type === "query" ? result.data[0]! : result.data;
      if (_options.node === undefined && _options.useSameNode) _options.node = result.node;
    }
    queue ??= await this.queues.create(_options);
    queue.add(source, _options.userData);
    if (queue.stopped) {
      await queue.play(0, {
        ...(_options.startTime === undefined ? {} : { startTime: _options.startTime }),
        ...(_options.endTime === undefined ? {} : { endTime: _options.endTime }),
        ...(_options.noReplace === undefined ? {} : { noReplace: _options.noReplace }),
      });
    }
    return queue;
  }

  /**
   * Add a track, list of tracks, or playlist to a guild's queue
   * @param guildId Id of the guild
   * @param source Track, list of tracks, or playlist to add
   * @param userData Object shallow-merged into the user data of each track from the source
   */
  add<UserData extends JsonObject = CommonUserData>(guildId: string, source: PlayableSource, userData?: UserData) {
    return this.getQueue(guildId, true).add(source, userData);
  }

  /**
   * Add related tracks to a guild's queue
   * @param guildId Id of the guild
   * @param source Track to refer (`null` or `undefined` for default)
   * @param userData Object shallow-merged into the user data of each related track
   */
  async addRelated<UserData extends JsonObject = CommonUserData>(
    guildId: string,
    source?: Track | null,
    userData?: UserData
  ) {
    return this.getQueue(guildId, true).addRelated(source, userData);
  }

  /**
   * Shuffle upcoming tracks of a queue
   * @param guildId Id of the guild
   */
  shuffle(guildId: string) {
    return this.getQueue(guildId, true).shuffle();
  }

  /**
   * Remove a specific track from a guild's queue
   * @param guildId Id of the guild
   * @param index Queue index (`0` current, `> 0` upcoming, `< 0` history)
   */
  remove(guildId: string, index: number): Track | undefined;
  /**
   * Remove multiple tracks from a guild's queue
   * @param guildId Id of the guild
   * @param indices Queue indices (`0` current, `> 0` upcoming, `< 0` history)
   */
  remove(guildId: string, indices: number[]): Track[];
  remove(guildId: string, input: number | number[]) {
    const queue = this.getQueue(guildId, true);
    return Array.isArray(input) ? queue.remove(input) : queue.remove(input);
  }

  /**
   * Jump to a specific track in queue
   * @param guildId Id of the guild
   * @param index Queue index (`0` current, `> 0` upcoming, `< 0` history)
   */
  async jump(guildId: string, index = 0) {
    return this.getQueue(guildId, true).play(index);
  }

  /**
   * Pause the queue of a guild
   * @param guildId Id of the guild
   */
  async pause(guildId: string) {
    return this.getQueue(guildId, true).pause();
  }

  /**
   * Resume the queue of a guild
   * @param guildId Id of the guild
   */
  async resume(guildId: string) {
    return this.getQueue(guildId, true).resume();
  }

  /**
   * Seek to a specific position in the current track
   * @param guildId Id of the guild
   * @param ms Position in milliseconds
   */
  async seek(guildId: string, ms: number) {
    return this.getQueue(guildId, true).seek(ms);
  }

  /**
   * Set volume of a queue
   * @param guildId Id of the guild
   * @param volume Numeric value between 0 and 1000
   */
  async setVolume(guildId: string, volume: number) {
    return this.getQueue(guildId, true).setVolume(volume);
  }

  /**
   * Play the next track in queue
   * @param guildId Id of the guild
   */
  async next(guildId: string) {
    return this.getQueue(guildId, true).next();
  }

  /**
   * Play the previous track in queue
   * @param guildId Id of the guild
   */
  async previous(guildId: string) {
    return this.getQueue(guildId, true).previous();
  }

  /**
   * Set autoplay of a queue
   * @param guildId Id of the guild
   * @param autoplay Whether to enable autoplay (`false` by default)
   */
  setAutoplay(guildId: string, autoplay?: boolean) {
    return this.getQueue(guildId, true).setAutoplay(autoplay);
  }

  /**
   * Set repeat mode of a queue
   * @param guildId Id of the guild
   * @param repeatMode `track`, `queue`, `none` (`none` by default)
   */
  setRepeatMode(guildId: string, repeatMode: RepeatMode) {
    return this.getQueue(guildId, true).setRepeatMode(repeatMode);
  }

  /**
   * Stop the queue of a guild
   * @param guildId Id of the guild
   */
  async stop(guildId: string) {
    return this.getQueue(guildId, true).stop();
  }
}

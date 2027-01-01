import { formatDuration, isArray, isNumber } from "@/functions";
import { FilterManager, Playlist, QueueManager, Track } from "@/queue";
import { VoiceState } from "@/voice";

import type { Player } from "@/main";
import type {
  APIPlayer,
  CommonUserData,
  JsonObject,
  PlayableSource,
  PlayerUpdateQueryParams,
  PlayerUpdateRequestBody,
  PlayTarget,
  QueueContext,
  QueuePlayOptions,
  RepeatMode,
  SyncTarget,
} from "@/types";

/**
 * Class representing a guild's queue.
 *
 * Queue index (`0` current, `> 0` upcoming, `< 0` history).
 */
export class Queue<Context extends Record<string, unknown> = QueueContext> {
  #player: Player;
  #cache: APIPlayer;

  #history: Track[] = [];
  #current: Track | null = null;
  #upcoming: Track[] = [];

  #autoplay = false;
  #repeatMode: RepeatMode = "none";

  /**
   * Context of the queue
   */
  context = {} as Context;

  /**
   * Voice state of the queue
   */
  readonly voice: VoiceState;

  /**
   * Filter manager of the queue
   */
  readonly filters: FilterManager;

  constructor(player: Player, guildId: string, context?: Context) {
    if (player.queues.has(guildId)) throw new Error("An identical queue already exists");

    const _player = player.queues.cache.get(guildId);
    if (!_player) throw new Error(`No player found for guild '${guildId}'`);

    const voice = player.voices.get(guildId);
    if (!voice) throw new Error(`No connection found for guild '${guildId}'`);

    this.#player = player;
    this.#cache = _player;

    if (context !== undefined) this.context = context;

    this.voice = voice;
    this.filters = new FilterManager(player, guildId);

    const immutable: PropertyDescriptor = {
      writable: false,
      configurable: false,
    };

    Object.defineProperties(this, {
      voice: immutable,
      filters: immutable,
    } satisfies { [k in keyof Queue]?: PropertyDescriptor });
  }

  get player() {
    return this.#player;
  }

  /**
   * Id of the guild
   */
  get guildId() {
    return this.voice.guildId;
  }

  /**
   * Node of the queue
   */
  get node() {
    return this.voice.node;
  }

  /**
   * Alias for `node.rest`
   */
  get rest() {
    return this.voice.node.rest;
  }

  /**
   * Whether the queue is (or being) destroyed
   */
  get unusable() {
    return this.destroyed || QueueManager._destroying(this.#player.queues, this.guildId);
  }

  /**
   * Whether this queue instance is destroyed
   */
  get destroyed() {
    return this.#player.queues.get(this.guildId) !== this;
  }

  /**
   * Whether the current track is paused
   */
  get paused() {
    return this.#current !== null && this.#cache.paused && this.#cache.track != null;
  }

  /**
   * Whether a current track exists but the lavalink player has no track
   */
  get stopped() {
    return this.#current !== null && this.#cache.track == null;
  }

  /**
   * Whether a track is currently playing
   */
  get playing() {
    return this.#current !== null && !this.#cache.paused && this.#cache.track != null;
  }

  /**
   * Whether autoplay is enabled
   */
  get autoplay() {
    return this.#autoplay;
  }

  /**
   * Whether the queue has no tracks at all
   */
  get empty() {
    return this.#current === null && this.#upcoming.length === 0 && this.#history.length === 0;
  }

  /**
   * Whether there are no current or upcoming tracks
   */
  get finished() {
    return this.#current === null && this.#upcoming.length === 0;
  }

  /**
   * Whether there is an upcoming track
   */
  get hasNext() {
    return this.#upcoming.length > 0;
  }

  /**
   * Whether there is a previous track
   */
  get hasPrevious() {
    return this.#history.length > 0;
  }

  /**
   * Previous tracks
   */
  get history() {
    return this.#history;
  }

  /**
   * Current track
   */
  get current() {
    return this.#current;
  }

  /**
   * Upcoming tracks
   */
  get upcoming() {
    return this.#upcoming;
  }

  /**
   * Volume of the lavalink player
   */
  get volume() {
    return this.#cache.volume;
  }

  /**
   * Repeat mode of the queue
   */
  get repeatMode() {
    return this.#repeatMode;
  }

  /**
   * Number of upcoming tracks
   */
  get length() {
    return this.#upcoming.length;
  }

  /**
   * Number of previous, current, and upcoming tracks
   */
  get totalLength() {
    return this.#history.length + this.#upcoming.length + (this.#current === null ? 0 : 1);
  }

  /**
   * Current playback position in milliseconds
   */
  get position() {
    if (this.#cache.paused) return this.#cache.state.position;
    return this.#cache.state.position + (Date.now() - this.#cache.state.time);
  }

  /**
   * Formatted current playback position
   */
  get formattedPosition() {
    return formatDuration(this.position);
  }

  /**
   * Duration of the current track in milliseconds (`Infinity` if live)
   */
  get duration() {
    return this.#current?.duration ?? 0;
  }

  /**
   * Formatted duration of the current track (`Live` if live)
   */
  get formattedDuration() {
    return this.#current?.formattedDuration ?? "00:00";
  }

  async #update(data: PlayerUpdateRequestBody, params?: PlayerUpdateQueryParams) {
    if (this.unusable) throw new Error("Queue is (or being) destroyed");
    const player = await this.rest.updatePlayer(this.guildId, data, params);
    Object.assign(this.#cache, player);
  }

  /**
   * Sync player state between local cache and lavalink
   * @param target `local` for queue, `remote` for node (`local` by default)
   */
  async sync(target: SyncTarget = "local") {
    if (this.unusable) throw new Error("Queue is (or being) destroyed");
    if (target === "local") {
      const player = await this.rest.fetchPlayer(this.guildId);
      Object.assign(this.#cache, player);
      return;
    }
    if (target !== "remote") throw new Error("Target must be 'local' or 'remote'");
    const request: PlayerUpdateRequestBody = {
      voice: {
        channelId: this.voice.channelId,
        endpoint: this.voice.endpoint,
        sessionId: this.voice.sessionId,
        token: this.voice.token,
      },
      filters: this.#cache.filters,
      paused: this.#cache.paused,
      volume: this.#cache.volume,
    };
    if (this.#cache.track != null) {
      request.track = { encoded: this.#cache.track.encoded, userData: this.#cache.track.userData };
      request.position = this.#cache.state.position;
    }
    return this.#update(request);
  }

  /**
   * Search for tracks with this queue's node
   * @param query Query or URL
   * @param prefix Query prefix
   */
  async search(query: string, prefix = this.#player.options.queryPrefix) {
    return this.#player.search(query, { prefix, node: this.node.name });
  }

  #addTrack(track: Track, userData?: JsonObject) {
    if (userData !== undefined) Object.assign(track.userData, userData);
    if (this.#current === null) this.#current = track;
    else this.#upcoming.push(track);
  }

  /**
   * Add a track, list of tracks, or playlist to the queue
   * @param source track, list of tracks, or playlist
   * @param userData Object shallow-merged into the user data of each track from the source
   */
  add<UserData extends JsonObject = CommonUserData>(source: PlayableSource, userData?: UserData) {
    if (source instanceof Track) this.#addTrack(source, userData);
    else if (source instanceof Playlist) for (const track of source.tracks) this.#addTrack(track, userData);
    else if (isArray(source, (t) => t instanceof Track)) for (const track of source) this.#addTrack(track, userData);
    else throw new Error("Source must be a track, playlist, or array of tracks");
    return this;
  }

  /**
   * Add related tracks to the queue
   * @param source Track to refer (`null` or `undefined` for default)
   * @param userData Object shallow-merged into the user data of each related track
   */
  async addRelated<UserData extends JsonObject = CommonUserData>(source?: Track | null, userData?: UserData) {
    source ??= this.#current ?? this.#history[this.#history.length - 1] ?? this.#upcoming[this.#upcoming.length - 1];
    if (!source) throw new Error("Queue is empty, no source track to refer");
    const tracks = await this.#player.options.fetchRelatedTracks(this, source);
    this.add(tracks, userData);
    return tracks;
  }

  /**
   * Shuffle upcoming tracks
   */
  shuffle() {
    const tracks = this.#upcoming;
    if (tracks.length < 2) return this;
    for (let i = 0; i < tracks.length; i++) {
      const j = Math.floor(Math.random() * (i + 1));
      [tracks[i], tracks[j]] = [tracks[j]!, tracks[i]!];
    }
    return this;
  }

  /**
   * Remove a specific track from the queue
   * @param index Queue index (`0` current, `> 0` upcoming, `< 0` history)
   */
  remove(index: number): Track | undefined;
  /**
   * Remove multiple tracks from the queue
   * @param indices Array of queue index (`0` current, `> 0` upcoming, `< 0` history)
   */
  remove(indices: number[]): Track[];
  remove(input: number | number[]) {
    if (isNumber(input, "integer")) {
      if (input === 0) {
        if (this.#current === null || !this.stopped) return;
        const track = this.#current;
        this.#current = null;
        return track;
      }
      return (input < 0 ? this.#history : this.#upcoming).splice(input < 0 ? input : input - 1, 1)[0];
    }
    if (!isArray(input, (i) => isNumber(i, "integer"))) throw new Error("Input must be a index or array of indices");
    const tracks: Track[] = [];
    let deletions = 0;
    for (const i of [...new Set(input)].sort((a, b) => a - b)) {
      const index = i < 0 ? i : i - deletions;
      if (index === 0) {
        if (this.#current !== null && this.stopped) {
          tracks.push(this.#current);
          this.#current = null;
        }
        continue;
      }
      const [track] = (index < 0 ? this.#history : this.#upcoming).splice(index < 0 ? index : index - 1, 1);
      if (!track) continue;
      tracks.push(track);
      if (index > 0) deletions++;
    }
    return tracks;
  }

  /**
   * Clear tracks from the queue
   * @param group `history` or `upcoming` (all, including current when stopped, if none specified)
   */
  clear(group?: "history" | "upcoming") {
    switch (group) {
      case "history":
        this.#history.length = 0;
        break;
      case "upcoming":
        this.#upcoming.length = 0;
        break;
      default:
        this.#history.length = 0;
        this.#upcoming.length = 0;
        if (this.stopped) this.#current = null;
    }
  }

  /**
   * Play a track from the queue or load an explicit track
   * @param target Queue index (`0` current, `> 0` upcoming, `< 0` history) or a track to load
   * @param options Play options
   */
  async play<UserData extends JsonObject = CommonUserData>(
    target: PlayTarget,
    options: QueuePlayOptions<UserData> = {}
  ) {
    if (options.noReplace && this.#cache.track != null) return null;

    if (target instanceof Track) {
      this.#current = target;
    } else {
      if (!isNumber(target, "integer")) throw new Error("Target must be a queue index or a track");
      if (this.empty) throw new Error("The queue is empty at the moment");

      if (target > 0) {
        if (--target >= this.#upcoming.length) throw new Error("Index out of range");
        if (this.#current !== null) this.#history.push(this.#current);
        if (target !== 0) this.#history.push(...this.#upcoming.splice(0, target));
        this.#current = this.#upcoming.shift() ?? null;
      } else if (target < 0) {
        if (-target > this.#history.length) throw new Error("Index out of range");
        if (this.#current !== null) this.#upcoming.unshift(this.#current);
        if (target !== -1) this.#upcoming.unshift(...this.#history.splice(target + 1));
        this.#current = this.#history.pop() ?? null;
      }
    }

    if (this.#current === null) throw new Error("There is no current track");
    if (options.userData !== undefined) Object.assign(this.#current.userData, options.userData);

    const body: PlayerUpdateRequestBody = {
      track: { encoded: this.#current.encoded, userData: this.#current.userData },
      ...(options.startTime === undefined ? {} : { position: options.startTime }),
      ...(options.endTime === undefined ? {} : { endTime: options.endTime }),
    };

    await this.#update(body, options.noReplace ? { noReplace: true } : undefined);
    return this.#current;
  }

  /**
   * Pause the lavalink player
   * @returns The paused track, `null` otherwise
   */
  async pause() {
    await this.#update({ paused: true });
    return this.paused ? this.#current : null;
  }

  /**
   * Resume the current track if paused/stopped, play the upcoming track if available while current is not otherwise
   * @returns The playing track, `null` otherwise
   */
  async resume() {
    if (this.stopped) return this.play(0);
    if (this.#current === null && this.hasNext) return this.play(1);
    await this.#update({ paused: false });
    return this.playing ? this.#current : null;
  }

  /**
   * Jump to a specific position in the current track
   * @param ms Position in milliseconds
   */
  async seek(ms: number) {
    if (this.#current === null) throw new Error("No track is currently playing");
    if (!this.#current.isSeekable) throw new Error("Current track is not seekable");
    if (!isNumber(ms, "whole")) throw new Error("Seek time must be a whole number");
    if (ms > this.#current.duration) throw new Error("Specified time to seek is out of range");
    const _body: PlayerUpdateRequestBody = { paused: false, position: ms };
    if (this.#cache.track?.info.identifier !== this.#current.id) {
      _body.track = { encoded: this.#current.encoded, userData: this.#current.userData };
    }
    await this.#update(_body);
    return this.#cache.state.position;
  }

  /**
   * Set the lavalink player's volume
   * @param volume Numeric value between 0 and 1000
   */
  async setVolume(volume: number) {
    if (!isNumber(volume, "whole")) throw new Error("Volume must be a whole number");
    if (volume > 1000) throw new Error("Volume cannot be more than 1000");
    await this.#update({ volume });
    return this.#cache.volume;
  }

  /**
   * Play the next track in queue
   * @returns The next track, `null` otherwise
   */
  async next() {
    if (this.hasNext) return this.play(1);
    if (this.#repeatMode === "queue" && this.hasPrevious) {
      this.#upcoming.push(this.#history.shift()!);
      return this.play(1);
    }
    if (this.#autoplay && !this.empty) {
      const _current = this.#current === null;
      const _related = (await this.addRelated()).length;
      if (_related === 0) return null;
      if (_current) return this.play(0);
      return this.play(this.#upcoming.length - _related + 1);
    }
    return null;
  }

  /**
   * Play the previous track in queue
   * @returns The previous track, `null` otherwise
   */
  async previous() {
    if (this.hasPrevious) return this.play(-1);
    return null;
  }

  /**
   * Set autoplay mode
   * @param autoplay Whether to enable autoplay (`false` by default)
   */
  setAutoplay(autoplay = false) {
    if (typeof autoplay === "boolean") this.#autoplay = autoplay;
    else throw new Error("Autoplay must be a boolean value");
    return this.#autoplay;
  }

  /**
   * Set repeat mode
   * @param repeatMode `track`, `queue`, `none` (`none` by default)
   */
  setRepeatMode(repeatMode: RepeatMode = "none") {
    if (repeatMode === "track" || repeatMode === "queue" || repeatMode === "none") this.#repeatMode = repeatMode;
    else throw new Error("Repeat mode can only be set to track, queue, or none");
    return this.#repeatMode;
  }

  /**
   * Stop the lavalink player
   */
  async stop() {
    return this.#update({ track: { encoded: null } });
  }

  /**
   * Destroy this queue instance
   * @param reason Reason for destroying
   */
  async destroy(reason?: string) {
    if (this.destroyed) return;
    return this.#player.queues.destroy(this.guildId, reason);
  }
}

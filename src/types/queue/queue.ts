import type { CommonUserData, JsonObject } from "../utility";
import type { Playlist, Track } from "@/queue";

/**
 * Repeat modes of a queue
 */
export type RepeatMode = "none" | "track" | "queue";

export type PlayTarget = number | Track;

export type PlayableSource = Track | Track[] | Playlist;

export interface QueuePlayOptions<UserData extends JsonObject = CommonUserData> {
  /**
   * Track start position in milliseconds.
   */
  startTime?: number;

  /**
   * Track end time in milliseconds. `null` clears a previously set end time.
   */
  endTime?: number | null;

  /**
   * Object shallow-merged into the selected track's user data.
   */
  userData?: UserData;

  /**
   * Whether to avoid replacing the currently playing track.
   */
  noReplace?: boolean;
}

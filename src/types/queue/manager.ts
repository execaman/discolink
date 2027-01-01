import type { APIPlayer, PlayerUpdateRequestBody, QueueContext } from "@/types";

/**
 * Reasons for queue finish
 */
export const enum QueueEndReason {
  /**
   * The queue ended normally
   */
  Finished = "finished",

  /**
   * The queue ended for being empty with autoplay enabled
   */
  NoRelated = "noRelated",

  /**
   * The queue ended for an unsuccessful request to Lavalink
   */
  RequestFailed = "requestFailed",
}

/**
 * Options for creating a queue via manager
 */
export interface CreateQueueOptions<Context extends Record<string, unknown> = QueueContext> extends Pick<
  PlayerUpdateRequestBody,
  "filters" | "volume"
> {
  guildId: string;
  voiceId: string;
  node?: string;
  context?: Context;
}

/**
 * Outcome of a sync or relocate operation
 */
export type OperationStatus = "complete" | "partial" | "failed" | "noop";

/**
 * Reason a queue was skipped during relocation
 */
export type RelocateSkipReason = "unusable" | "reconnecting" | "changingNode" | "noTargets";

export interface BaseSyncReport {
  /**
   * Name of the node
   */
  node: string;

  /**
   * Target of the operation
   */
  target: string;

  /**
   * Outcome of the operation
   */
  status: OperationStatus;

  /**
   * Ids of guilds that were synced
   */
  synced: string[];
}

/**
 * Summary of a local sync operation
 */
export interface LocalSyncReport extends BaseSyncReport {
  target: "local";

  /**
   * Raw players of guilds whose cache was not found
   */
  missed: APIPlayer[];
}

/**
 * Summary of a remote sync operation
 */
export interface RemoteSyncReport extends BaseSyncReport {
  target: "remote";

  /**
   * Ids of guilds that failed to sync, with errors
   */
  failed: { guildId: string; error: Error }[];
}

/**
 * Summary of a sync operation
 */
export type SyncReport = LocalSyncReport | RemoteSyncReport;

/**
 * Target of a sync operation
 */
export type SyncTarget = SyncReport["target"];

/**
 * Summary of a relocate operation
 */
export interface RelocateReport {
  /**
   * Name of the node queues were relocated from
   */
  from: string;

  /**
   * Outcome of the operation
   */
  status: OperationStatus;

  /**
   * Queues that were relocated
   */
  relocated: { guildId: string; to: string }[];

  /**
   * Queues that were skipped
   */
  skipped: { guildId: string; reason: RelocateSkipReason }[];

  /**
   * Queues that failed to relocate
   */
  failed: { guildId: string; to: string; error: Error }[];
}

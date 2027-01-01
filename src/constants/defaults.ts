import type { NodeOptions, PlayerOptions, RESTOptions } from "@/types";

declare const $clientName: string;
declare const $clientVersion: string;
declare const $clientHomepage: string;

/**
 * Default REST constructor options
 * @remarks A sealed object, options can be updated but not added/removed
 */
export const DefaultRestOptions = Object.seal({
  version: 4,
  userAgent: $clientName + "/" + $clientVersion + " (" + $clientHomepage + ")",
  stackTrace: false,
  requestTimeout: 10_000,
} as const satisfies Partial<RESTOptions>);

/**
 * Default Node constructor options
 * @remarks A sealed object, options can be updated but not added/removed
 */
export const DefaultNodeOptions = Object.seal({
  statsInterval: 60_000,
  highestLatency: 2_000,
  reconnectDelay: 10_000,
  reconnectLimit: 3,
  handshakeTimeout: 5_000,
} as const satisfies Partial<Omit<NodeOptions, keyof RESTOptions>>);

/**
 * Default Player constructor options
 * @remarks A sealed object, options can be updated but not added/removed
 */
export const DefaultPlayerOptions = Object.seal({
  autoInit: true,
  autoSync: true,
  autoFetchInfo: true,
  queryPrefix: "ytsearch",
  useSameNode: true,
  nodePenalty: 0.7,
  voicePenalty: 0,
  regionWindow: 300_000,
  voiceTimeout: 10_000,
  voiceReconnect: true,
  relocateQueues: true,
  remoteSyncDelay: 2_000,
  relocationDelay: 2_000,
  async fetchRelatedTracks() {
    return [];
  },
} as const satisfies Partial<PlayerOptions>);

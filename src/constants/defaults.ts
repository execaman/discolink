import type { NodeOptions, PlayerOptions, RESTOptions } from "@/types";

declare const $clientName: string;
declare const $clientVersion: string;
declare const $clientHomepage: string;

/**
 * Default REST constructor options
 */
export const DefaultRestOptions = Object.seal({
  version: 4,
  userAgent: $clientName + "/" + $clientVersion + " (" + $clientHomepage + ")",
  stackTrace: false,
  requestTimeout: 10_000,
} as const satisfies Partial<RESTOptions>);

/**
 * Default Node constructor options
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
 */
export const DefaultPlayerOptions = Object.seal({
  autoInit: true,
  autoSync: true,
  autoFetchInfo: true,
  queryPrefix: "ytsearch",
  nodePenalty: 0.7,
  voicePenalty: 0,
  regionWindow: 300_000,
  voiceTimeout: 10_000,
  voiceReconnect: true,
  relocateQueues: true,
  async fetchRelatedTracks() {
    return [];
  },
} as const satisfies Partial<PlayerOptions>);

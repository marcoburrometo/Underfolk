import { z } from "zod";
import { ColonyEvent } from "@underfolk/domain";

/**
 * Versioned wire protocol between the authoritative simulation service and
 * web clients. Every server message carries colonyId, epoch, sequence and
 * serverTime so clients can detect stale authors (fencing) and gaps
 * (resync). Bump PROTOCOL_VERSION on breaking changes.
 */
export const PROTOCOL_VERSION = 1;

const envelope = {
  v: z.literal(PROTOCOL_VERSION),
  colonyId: z.string().min(1),
  /** Lease epoch of the publishing worker. Messages from stale epochs are dropped. */
  epoch: z.number().int().nonnegative(),
  /** Monotonic per-colony sequence. A gap means the client must request a resync. */
  sequence: z.number().int().nonnegative(),
  /** Server wall-clock milliseconds, for interpolation buffers. */
  serverTime: z.number(),
};

export const AntSnapshot = z.object({
  id: z.number().int(),
  x: z.number(),
  y: z.number(),
  role: z.enum(["queen", "worker"]),
  state: z.string(),
  carrying: z.enum(["none", "food", "soil"]),
});
export type AntSnapshot = z.infer<typeof AntSnapshot>;

export const TerrainChunkDelta = z.object({
  chunkX: z.number().int(),
  chunkY: z.number().int(),
  /** Chunk version after applying this delta. */
  version: z.number().int(),
  /** Flat cell updates: [index, material, index, material, ...]. */
  cells: z.array(z.number().int()),
});
export type TerrainChunkDelta = z.infer<typeof TerrainChunkDelta>;

export const ResourceSnapshot = z.object({
  id: z.string(),
  kind: z.string(),
  x: z.number().int(),
  y: z.number().int(),
  remaining: z.number(),
  attributedTo: z.string().optional(),
});
export type ResourceSnapshot = z.infer<typeof ResourceSnapshot>;

export const SnapshotMessage = z.object({
  ...envelope,
  type: z.literal("snapshot"),
  tick: z.number().int(),
  ants: z.array(AntSnapshot),
  resources: z.array(ResourceSnapshot),
  /** Reference to the full terrain checkpoint (Storage path) + per-chunk versions. */
  terrainManifest: z.object({
    checkpointPath: z.string(),
    chunkVersions: z.array(z.number().int()),
  }),
});
export type SnapshotMessage = z.infer<typeof SnapshotMessage>;

export const DeltaMessage = z.object({
  ...envelope,
  type: z.literal("delta"),
  tick: z.number().int(),
  ants: z.array(AntSnapshot),
  resources: z.array(ResourceSnapshot),
  terrain: z.array(TerrainChunkDelta),
  events: z.array(ColonyEvent),
});
export type DeltaMessage = z.infer<typeof DeltaMessage>;

export const ErrorMessage = z.object({
  v: z.literal(PROTOCOL_VERSION),
  type: z.literal("error"),
  code: z.enum(["staleEpoch", "unknownColony", "resyncRequired", "internal"]),
  message: z.string(),
});
export type ErrorMessage = z.infer<typeof ErrorMessage>;

export const ServerMessage = z.discriminatedUnion("type", [
  SnapshotMessage,
  DeltaMessage,
  ErrorMessage,
]);
export type ServerMessage = z.infer<typeof ServerMessage>;

export const SubscribeMessage = z.object({
  v: z.literal(PROTOCOL_VERSION),
  type: z.literal("subscribe"),
  colonyId: z.string().min(1),
  /** Last sequence the client applied, for gap detection on reconnect. */
  lastSequence: z.number().int().nonnegative().optional(),
});
export type SubscribeMessage = z.infer<typeof SubscribeMessage>;

export const ClientMessage = z.discriminatedUnion("type", [SubscribeMessage]);
export type ClientMessage = z.infer<typeof ClientMessage>;

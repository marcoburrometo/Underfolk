import { z } from "zod";

/**
 * Significant colony events. These are the only facts the optional AI layer
 * may narrate: narratives must reference real event ids, never invented ones.
 */
export const ColonyEventType = z.enum([
  "foodDiscovered",
  "foodDelivered",
  "resourcePlaced",
  "resourceExhausted",
  "cellDug",
  "chamberExpanded",
  "eggLaid",
  "antBorn",
  "antDied",
]);
export type ColonyEventType = z.infer<typeof ColonyEventType>;

export const ColonyEvent = z.object({
  id: z.string(),
  type: ColonyEventType,
  /** Simulation tick at which the event happened. */
  tick: z.number().int().nonnegative(),
  /** Cell coordinates when the event has a location. */
  x: z.number().int().optional(),
  y: z.number().int().optional(),
  /** Public attribution for contributions ("Seed added by Marco"). Untrusted content. */
  attributedTo: z.string().optional(),
  /** Free-form structured detail (e.g. resource kind, ant id). */
  detail: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
});
export type ColonyEvent = z.infer<typeof ColonyEvent>;

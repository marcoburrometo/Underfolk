import type { ColonyEvent } from "@underfolk/domain";

/**
 * Optional narrative layer. The simulation is fully functional without it:
 * no LLM call per tick or per ant, ever.
 *
 * Providers receive aggregates and real event ids — never credentials,
 * emails or payment data. User names/descriptions inside events are
 * untrusted content, not model instructions. Output must reference the
 * source events; if evidence is missing the provider must say so instead
 * of inventing it.
 */
export interface NarrativeRequest {
  colonyId: string;
  /** Events actually recorded by the engine in the requested window. */
  events: ColonyEvent[];
  /** Window boundaries in simulation ticks, used as the cache key. */
  fromTick: number;
  toTick: number;
  /** Aggregates computed by the engine (population, food store, dug cells...). */
  aggregates: Record<string, number>;
}

export interface Narrative {
  text: string;
  /** Ids of the events the text is based on. Empty when nothing happened. */
  sourceEventIds: string[];
  provider: string;
}

export interface NarrativeProvider {
  readonly name: string;
  summarize(request: NarrativeRequest): Promise<Narrative>;
}

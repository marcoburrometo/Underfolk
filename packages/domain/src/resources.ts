import { z } from "zod";

/**
 * Resource kinds available for free public contributions (MVP: safe resources only).
 * Predators, live prey, flooding and wars are explicitly out of scope.
 */
export const ResourceKind = z.enum(["seed", "sugar", "protein", "water"]);
export type ResourceKind = z.infer<typeof ResourceKind>;

export interface ResourceConfig {
  kind: ResourceKind;
  label: string;
  /** Units contained in a single placed resource. */
  units: number;
  /** True when the resource feeds the brood rather than adult workers. */
  broodFood: boolean;
}

export const RESOURCE_CONFIGS: Record<ResourceKind, ResourceConfig> = {
  seed: { kind: "seed", label: "Compatible seeds", units: 6, broodFood: false },
  sugar: { kind: "sugar", label: "Small sugar source", units: 10, broodFood: false },
  protein: { kind: "protein", label: "Protein fragment", units: 4, broodFood: true },
  water: { kind: "water", label: "Water droplet", units: 8, broodFood: false },
};

export const PlaceResourceInput = z.object({
  colonyId: z.string().min(1),
  kind: ResourceKind,
  /** Surface cell coordinates chosen by the contributor. Validated server-side. */
  x: z.number().int().nonnegative(),
  y: z.number().int().nonnegative(),
  /** Idempotency key: retries of the same contribution must not duplicate it. */
  idempotencyKey: z.string().min(8).max(128),
});
export type PlaceResourceInput = z.infer<typeof PlaceResourceInput>;

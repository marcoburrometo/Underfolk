import type { ResourceKind } from "@underfolk/domain";

export interface Point {
  x: number;
  y: number;
}

export const Material = {
  Air: 0,
  Soil: 1,
  Rock: 2,
  Tunnel: 3,
} as const;
export type Material = (typeof Material)[keyof typeof Material];

export type AntRole = "queen" | "worker";

export type AntState =
  | "rest"
  | "explore"
  | "forage"
  | "carryFood"
  | "dig"
  | "carrySoil"
  | "returnHome";

export type Carrying = "none" | "food" | "soil";

export interface Ant {
  id: number;
  role: AntRole;
  /** Continuous position in cell units. */
  x: number;
  y: number;
  /** Position at the previous tick, for render interpolation. */
  prevX: number;
  prevY: number;
  state: AntState;
  carrying: Carrying;
  energy: number;
  age: number;
  lifespan: number;
  path: Point[] | null;
  pathIndex: number;
  /** Target food source id while foraging, dig job id while digging. */
  targetId: number | null;
  /** Steps walked since picking up food; controls trail deposit strength. */
  stepsSinceFood: number;
  /** Ticks before the ant re-evaluates its task (hysteresis against oscillation). */
  decisionCooldown: number;
  /** Ticks spent working on the current dig cell. */
  workTicks: number;
}

export interface FoodSource {
  id: number;
  kind: ResourceKind;
  x: number;
  y: number;
  initialUnits: number;
  remaining: number;
  discovered: boolean;
  /** Public attribution when placed by a visitor; natural sources have none. */
  attributedTo?: string;
}

export interface BroodItem {
  id: number;
  stage: "egg" | "larva" | "pupa";
  x: number;
  y: number;
  /** Ticks spent in the current stage. Development pauses when food is scarce. */
  stageAge: number;
}

export interface DigJob {
  id: number;
  x: number;
  y: number;
  /** Work required, derived from cell hardness. */
  required: number;
  progress: number;
  claimedBy: number | null;
}

export interface WorldConfig {
  seed: number;
  width: number;
  height: number;
  /** Mean terrain surface row (y grows downward; rows above are sky). */
  surfaceLevel: number;
  initialWorkers: number;
  maxWorkers: number;
  ticksPerSecond: number;
}

export const DEFAULT_CONFIG: WorldConfig = {
  seed: 1,
  width: 96,
  height: 64,
  surfaceLevel: 18,
  initialWorkers: 20,
  maxWorkers: 300,
  ticksPerSecond: 10,
};

export interface WorldStats {
  tick: number;
  population: number;
  broodCount: number;
  foodStore: number;
  foodDelivered: number;
  foodConsumed: number;
  dugCells: number;
  spoilHeap: number;
  activeResources: number;
}

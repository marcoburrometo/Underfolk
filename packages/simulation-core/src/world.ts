import type { ColonyEvent, ColonyEventType, ResourceKind } from "@underfolk/domain";
import { LIMITS, RESOURCE_CONFIGS } from "@underfolk/domain";
import { TerrainGrid } from "./grid.js";
import { PheromoneField } from "./pheromone.js";
import { findPath, findPathAdjacent } from "./path.js";
import { Rng } from "./rng.js";
import type {
  Ant,
  BroodItem,
  DigJob,
  FoodSource,
  Point,
  WorldConfig,
  WorldStats,
} from "./types.js";
import { DEFAULT_CONFIG, Material } from "./types.js";

const PERCEPTION_RADIUS = 6;
const MOVE_SPEED = 0.35; // cells per tick
const TRAIL_DEPOSIT = 1;
const TRAIL_STEP_FALLOFF = 0.97;
const TRAIL_THRESHOLD = 0.03;
const TRAIL_DECAY = 0.995;
const ENERGY_LOW = 25;
const ENERGY_EAT_BELOW = 70;
const ENERGY_PER_FOOD = 45;
const BASE_ENERGY_DRAIN = 0.008;
const WORK_ENERGY_DRAIN = 0.02;
const REST_RECOVERY = 0.08;
const REST_TICKS = 60;
const DECISION_COOLDOWN = 20;
const EGG_INTERVAL = 900;
const EGG_FOOD_COST = 2;
const EGG_TICKS = 600;
const LARVA_TICKS = 1200;
const PUPA_TICKS = 900;
const LARVA_FEED_INTERVAL = 400;
const NATURAL_REGEN_INTERVAL = 1200;
const MIN_NATURAL_SOURCES = 3;
const DIG_POWER = 1;
const EVENT_BUFFER = 500;

interface WorldSnapshotCounters {
  foodDelivered: number;
  foodConsumed: number;
  dugCells: number;
  spoilHeap: number;
}

/**
 * Authoritative agent-based colony simulation. Independent from React, any
 * renderer and any AI provider. Collective behavior emerges from local
 * perception, needs, pheromone trails and terrain — there is no hidden
 * final blueprint the colony merely reveals, and no LLM in the loop.
 */
export class World {
  readonly config: WorldConfig;
  readonly terrain: TerrainGrid;
  readonly foodTrail: PheromoneField;
  readonly ants: Ant[] = [];
  readonly resources: FoodSource[] = [];
  readonly brood: BroodItem[] = [];
  readonly digJobs: DigJob[] = [];
  readonly surfaceHeight: number[] = [];

  readonly entrance: Point;
  readonly queenPos: Point;
  readonly storagePos: Point;
  readonly spoilPos: Point;

  tick = 0;
  foodStore = 4;

  private readonly rng: Rng;
  private readonly events: ColonyEvent[] = [];
  private nextAntId = 1;
  private nextResourceId = 1;
  private nextBroodId = 1;
  private nextJobId = 1;
  private nextEventId = 1;
  private ticksSinceEgg = 0;
  private counters: WorldSnapshotCounters = {
    foodDelivered: 0,
    foodConsumed: 0,
    dugCells: 0,
    spoilHeap: 0,
  };

  constructor(config: Partial<WorldConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.rng = new Rng(this.config.seed);
    this.terrain = new TerrainGrid(this.config.width, this.config.height);
    this.foodTrail = new PheromoneField(this.config.width, this.config.height);

    this.generateTerrain();
    const entranceX = Math.floor(this.config.width / 2);
    const entranceSurface = this.surfaceHeight[entranceX] ?? this.config.surfaceLevel;
    this.entrance = { x: entranceX, y: entranceSurface - 1 };

    const chamberY = entranceSurface + 8;
    this.carveInitialNest(entranceX, entranceSurface, chamberY);
    this.queenPos = { x: entranceX, y: chamberY };
    this.storagePos = { x: entranceX - 1, y: chamberY };
    const spoilX = Math.min(this.config.width - 2, entranceX + 4);
    this.spoilPos = { x: spoilX, y: (this.surfaceHeight[spoilX] ?? entranceSurface) - 1 };

    this.spawnQueen();
    for (let i = 0; i < this.config.initialWorkers; i++) this.spawnWorker(false);
    this.spawnInitialFood();
  }

  // ---------------------------------------------------------------- setup

  private generateTerrain(): void {
    const { width, height, surfaceLevel } = this.config;
    let level = surfaceLevel;
    for (let x = 0; x < width; x++) {
      if (this.rng.next() < 0.3) level += this.rng.int(-1, 1);
      level = Math.max(surfaceLevel - 3, Math.min(surfaceLevel + 3, level));
      this.surfaceHeight[x] = level;
      for (let y = 0; y < height; y++) {
        if (y >= level) {
          this.terrain.setMaterial(x, y, Material.Soil);
          const depth = y - level;
          this.terrain.setHardness(x, y, 18 + Math.min(30, depth * 2));
        }
      }
    }
    // Scattered rock blobs: obstacles that cannot be dug through.
    const blobCount = Math.floor((width * height) / 400);
    for (let i = 0; i < blobCount; i++) {
      const bx = this.rng.int(2, width - 3);
      const surface = this.surfaceHeight[bx] ?? surfaceLevel;
      const by = this.rng.int(surface + 4, height - 3);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (this.rng.next() < 0.7 && this.terrain.inBounds(bx + dx, by + dy)) {
            if (this.terrain.material(bx + dx, by + dy) === Material.Soil) {
              this.terrain.setMaterial(bx + dx, by + dy, Material.Rock);
            }
          }
        }
      }
    }
  }

  private carveInitialNest(entranceX: number, entranceSurface: number, chamberY: number): void {
    for (let y = entranceSurface; y <= chamberY; y++) {
      this.terrain.setMaterial(entranceX, y, Material.Tunnel);
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const x = entranceX + dx;
        const y = chamberY + dy;
        if (this.terrain.inBounds(x, y)) this.terrain.setMaterial(x, y, Material.Tunnel);
      }
    }
  }

  private spawnQueen(): void {
    this.ants.push(this.makeAnt("queen", this.queenPos.x, this.queenPos.y));
  }

  private spawnWorker(emitEvent: boolean): void {
    const spots = this.terrain.walkableNeighbors(this.queenPos.x, this.queenPos.y);
    const spot = this.rng.pick(spots) ?? this.queenPos;
    const worker = this.makeAnt("worker", spot.x, spot.y);
    this.ants.push(worker);
    if (emitEvent) this.emit("antBorn", { x: spot.x, y: spot.y, detail: { antId: worker.id } });
  }

  private makeAnt(role: Ant["role"], x: number, y: number): Ant {
    return {
      id: this.nextAntId++,
      role,
      x,
      y,
      prevX: x,
      prevY: y,
      state: role === "queen" ? "rest" : "explore",
      carrying: "none",
      energy: 100,
      age: 0,
      lifespan: this.rng.int(15000, 24000),
      path: null,
      pathIndex: 0,
      targetId: null,
      stepsSinceFood: 0,
      decisionCooldown: 0,
      workTicks: 0,
    };
  }

  private spawnInitialFood(): void {
    for (let i = 0; i < MIN_NATURAL_SOURCES; i++) this.spawnNaturalFood();
  }

  private spawnNaturalFood(): void {
    const kind: ResourceKind = this.rng.next() < 0.6 ? "seed" : "sugar";
    for (let attempt = 0; attempt < 20; attempt++) {
      const x = this.rng.int(2, this.config.width - 3);
      if (Math.abs(x - this.entrance.x) < 6) continue;
      const y = (this.surfaceHeight[x] ?? this.config.surfaceLevel) - 1;
      if (!this.terrain.isWalkable(x, y)) continue;
      if (this.resources.some((r) => r.remaining > 0 && r.x === x && r.y === y)) continue;
      const units = RESOURCE_CONFIGS[kind].units;
      this.resources.push({
        id: this.nextResourceId++,
        kind,
        x,
        y,
        initialUnits: units,
        remaining: units,
        discovered: false,
      });
      return;
    }
  }

  // ------------------------------------------------------------ public API

  /**
   * Free public contribution entry point. Enforces the shared world budget
   * and surface placement rules; cooldowns and per-account budgets belong to
   * the command gateway (M3), not the engine.
   */
  placeResource(
    kind: ResourceKind,
    x: number,
    y: number,
    attributedTo?: string,
  ): { ok: true; resourceId: number } | { ok: false; reason: string } {
    if (!this.terrain.inBounds(x, y)) return { ok: false, reason: "outOfBounds" };
    const active = this.resources.filter((r) => r.remaining > 0).length;
    if (active >= LIMITS.maxActivePublicResources) {
      return { ok: false, reason: "worldBudgetExceeded" };
    }
    const surface = this.surfaceHeight[x] ?? this.config.surfaceLevel;
    const isSurface = this.terrain.material(x, y) === Material.Air && y === surface - 1;
    if (!isSurface || !this.terrain.isWalkable(x, y)) {
      return { ok: false, reason: "invalidTerrain" };
    }
    const units = RESOURCE_CONFIGS[kind].units;
    const resource: FoodSource = {
      id: this.nextResourceId++,
      kind,
      x,
      y,
      initialUnits: units,
      remaining: units,
      discovered: false,
      ...(attributedTo !== undefined ? { attributedTo } : {}),
    };
    this.resources.push(resource);
    this.emit("resourcePlaced", {
      x,
      y,
      ...(attributedTo !== undefined ? { attributedTo } : {}),
      detail: { kind, units },
    });
    return { ok: true, resourceId: resource.id };
  }

  recentEvents(count: number): ColonyEvent[] {
    return this.events.slice(-count);
  }

  get stats(): WorldStats {
    return {
      tick: this.tick,
      population: this.ants.length,
      broodCount: this.brood.length,
      foodStore: this.foodStore,
      foodDelivered: this.counters.foodDelivered,
      foodConsumed: this.counters.foodConsumed,
      dugCells: this.counters.dugCells,
      spoilHeap: this.counters.spoilHeap,
      activeResources: this.resources.filter((r) => r.remaining > 0).length,
    };
  }

  /** FNV-1a hash of authoritative state, for determinism checks. */
  hashState(): number {
    let h = 0x811c9dc5;
    const mix = (value: number) => {
      h ^= value & 0xff;
      h = Math.imul(h, 0x01000193);
      h ^= (value >>> 8) & 0xff;
      h = Math.imul(h, 0x01000193);
    };
    for (let i = 0; i < this.terrain.materials.length; i++) {
      mix(this.terrain.materials[i] ?? 0);
    }
    for (const ant of this.ants) {
      mix(Math.round(ant.x * 16));
      mix(Math.round(ant.y * 16));
      mix(ant.id);
    }
    mix(this.foodStore);
    mix(this.counters.dugCells);
    return h >>> 0;
  }

  // ------------------------------------------------------------------ tick

  step(): void {
    this.tick++;
    this.foodTrail.decay(TRAIL_DECAY);
    this.refillDigJobs();

    for (const ant of this.ants) {
      ant.prevX = ant.x;
      ant.prevY = ant.y;
    }

    for (let i = this.ants.length - 1; i >= 0; i--) {
      const ant = this.ants[i];
      if (ant === undefined) continue;
      this.updateAnt(ant, i);
    }

    this.updateBrood();
    this.updateQueenLaying();

    if (this.tick % NATURAL_REGEN_INTERVAL === 0) {
      const natural = this.resources.filter(
        (r) => r.remaining > 0 && r.attributedTo === undefined,
      ).length;
      if (natural < MIN_NATURAL_SOURCES) this.spawnNaturalFood();
    }
  }

  // ------------------------------------------------------------------ ants

  private updateAnt(ant: Ant, index: number): void {
    if (ant.role === "queen") {
      // Protected in the MVP: the queen rests in her chamber and never dies.
      return;
    }

    ant.age++;
    if (ant.age >= ant.lifespan) {
      this.releaseClaims(ant);
      this.ants.splice(index, 1);
      this.emit("antDied", {
        x: Math.round(ant.x),
        y: Math.round(ant.y),
        detail: { antId: ant.id },
      });
      return;
    }

    const drain = ant.state === "dig" ? WORK_ENERGY_DRAIN : BASE_ENERGY_DRAIN;
    ant.energy = Math.max(0, ant.energy - drain);
    if (ant.decisionCooldown > 0) ant.decisionCooldown--;

    switch (ant.state) {
      case "rest":
        this.updateRest(ant);
        break;
      case "explore":
        this.updateExplore(ant);
        break;
      case "forage":
        this.updateForage(ant);
        break;
      case "carryFood":
        this.updateCarryFood(ant);
        break;
      case "dig":
        this.updateDig(ant);
        break;
      case "carrySoil":
        this.updateCarrySoil(ant);
        break;
      case "returnHome":
        this.updateReturnHome(ant);
        break;
    }
  }

  private cellOf(ant: Ant): Point {
    return { x: Math.round(ant.x), y: Math.round(ant.y) };
  }

  private moveAlongPath(ant: Ant): "moving" | "arrived" | "blocked" {
    if (ant.path === null || ant.pathIndex >= ant.path.length) return "arrived";
    const waypoint = ant.path[ant.pathIndex];
    if (waypoint === undefined) return "arrived";
    if (!this.terrain.isWalkable(waypoint.x, waypoint.y)) {
      // Terrain changed under the plan: invalidate and re-plan.
      ant.path = null;
      return "blocked";
    }
    const dx = waypoint.x - ant.x;
    const dy = waypoint.y - ant.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= MOVE_SPEED) {
      ant.x = waypoint.x;
      ant.y = waypoint.y;
      ant.pathIndex++;
      if (ant.pathIndex >= ant.path.length) {
        ant.path = null;
        return "arrived";
      }
      return "moving";
    }
    ant.x += (dx / distance) * MOVE_SPEED;
    ant.y += (dy / distance) * MOVE_SPEED;
    return "moving";
  }

  private setPath(ant: Ant, path: Point[] | null): boolean {
    if (path === null) return false;
    ant.path = path;
    ant.pathIndex = 0;
    return true;
  }

  private decide(ant: Ant): void {
    ant.targetId = null;
    ant.path = null;
    ant.workTicks = 0;

    if (ant.energy < ENERGY_LOW) {
      ant.state = "returnHome";
      return;
    }

    const cell = this.cellOf(ant);
    const visible = this.findVisibleFood(cell);
    if (visible !== null) {
      ant.state = "forage";
      ant.targetId = visible.id;
      ant.decisionCooldown = DECISION_COOLDOWN;
      return;
    }

    if (this.foodTrail.get(cell.x, cell.y) > TRAIL_THRESHOLD) {
      ant.state = "forage";
      ant.targetId = null;
      ant.decisionCooldown = DECISION_COOLDOWN;
      return;
    }

    const job = this.claimDigJob(ant);
    if (job !== null) {
      ant.state = "dig";
      ant.targetId = job.id;
      ant.decisionCooldown = DECISION_COOLDOWN;
      return;
    }

    ant.state = "explore";
    ant.decisionCooldown = DECISION_COOLDOWN;
  }

  private updateRest(ant: Ant): void {
    ant.energy = Math.min(100, ant.energy + REST_RECOVERY);
    ant.workTicks++;
    if (ant.workTicks >= REST_TICKS) this.decide(ant);
  }

  private updateExplore(ant: Ant): void {
    const cell = this.cellOf(ant);

    if (ant.decisionCooldown === 0) {
      const visible = this.findVisibleFood(cell);
      if (visible !== null) {
        ant.state = "forage";
        ant.targetId = visible.id;
        ant.path = null;
        return;
      }
      const trail = this.bestTrailNeighbor(cell);
      if (trail !== null) {
        ant.state = "forage";
        ant.targetId = null;
        ant.path = null;
        return;
      }
      const job = this.claimDigJob(ant);
      if (job !== null) {
        ant.state = "dig";
        ant.targetId = job.id;
        ant.path = null;
        ant.decisionCooldown = DECISION_COOLDOWN;
        return;
      }
      if (ant.energy < ENERGY_LOW) {
        ant.state = "returnHome";
        ant.path = null;
        return;
      }
    }

    if (ant.path === null) {
      const target = this.randomWanderTarget(cell);
      if (target === null || !this.setPath(ant, findPath(this.terrain, cell, target, 2000))) {
        ant.decisionCooldown = 0;
        return;
      }
      ant.decisionCooldown = DECISION_COOLDOWN;
    }
    const result = this.moveAlongPath(ant);
    if (result === "arrived" || result === "blocked") {
      ant.path = null;
      ant.decisionCooldown = 0;
    }
  }

  private randomWanderTarget(from: Point): Point | null {
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = from.x + this.rng.int(-8, 8);
      const y = from.y + this.rng.int(-6, 6);
      if (this.terrain.isWalkable(x, y)) return { x, y };
    }
    return null;
  }

  private findVisibleFood(cell: Point): FoodSource | null {
    let best: FoodSource | null = null;
    let bestDistance = Infinity;
    for (const resource of this.resources) {
      if (resource.remaining <= 0) continue;
      const distance = Math.hypot(resource.x - cell.x, resource.y - cell.y);
      if (distance <= PERCEPTION_RADIUS && distance < bestDistance) {
        best = resource;
        bestDistance = distance;
      }
    }
    return best;
  }

  private bestTrailNeighbor(cell: Point): Point | null {
    const here = this.foodTrail.get(cell.x, cell.y);
    let best: Point | null = null;
    let bestValue = Math.max(here, TRAIL_THRESHOLD);
    for (const neighbor of this.terrain.walkableNeighbors(cell.x, cell.y)) {
      const value = this.foodTrail.get(neighbor.x, neighbor.y);
      if (value > bestValue) {
        best = neighbor;
        bestValue = value;
      }
    }
    return best;
  }

  private updateForage(ant: Ant): void {
    const cell = this.cellOf(ant);

    if (ant.targetId !== null) {
      const resource = this.resources.find((r) => r.id === ant.targetId);
      if (resource === undefined || resource.remaining <= 0) {
        this.decide(ant);
        return;
      }
      if (cell.x === resource.x && cell.y === resource.y) {
        resource.remaining--;
        if (!resource.discovered) {
          resource.discovered = true;
          this.emit("foodDiscovered", {
            x: resource.x,
            y: resource.y,
            detail: { kind: resource.kind, antId: ant.id },
          });
        }
        if (resource.remaining <= 0) {
          this.emit("resourceExhausted", {
            x: resource.x,
            y: resource.y,
            detail: { kind: resource.kind },
          });
        }
        ant.carrying = "food";
        ant.stepsSinceFood = 0;
        ant.state = "carryFood";
        ant.path = null;
        return;
      }
      if (ant.path === null) {
        if (!this.setPath(ant, findPath(this.terrain, cell, { x: resource.x, y: resource.y }))) {
          this.decide(ant);
          return;
        }
      }
      const result = this.moveAlongPath(ant);
      if (result === "blocked") ant.path = null;
      return;
    }

    // Trail following: climb the pheromone gradient towards the food end.
    const visible = this.findVisibleFood(cell);
    if (visible !== null) {
      ant.targetId = visible.id;
      ant.path = null;
      return;
    }
    if (ant.path === null) {
      const next = this.bestTrailNeighbor(cell);
      if (next === null) {
        this.decide(ant);
        return;
      }
      this.setPath(ant, [next]);
    }
    this.moveAlongPath(ant);
  }

  private updateCarryFood(ant: Ant): void {
    const cell = this.cellOf(ant);
    ant.stepsSinceFood++;
    this.foodTrail.deposit(
      cell.x,
      cell.y,
      TRAIL_DEPOSIT * Math.pow(TRAIL_STEP_FALLOFF, ant.stepsSinceFood),
    );

    if (cell.x === this.storagePos.x && cell.y === this.storagePos.y) {
      // Delivery decrements the load exactly once.
      ant.carrying = "none";
      this.foodStore++;
      this.counters.foodDelivered++;
      this.emit("foodDelivered", { x: cell.x, y: cell.y, detail: { antId: ant.id } });
      this.decide(ant);
      return;
    }
    if (ant.path === null) {
      if (!this.setPath(ant, findPath(this.terrain, cell, this.storagePos))) {
        // Storage unreachable (should not happen): drop task, re-decide later.
        ant.decisionCooldown = DECISION_COOLDOWN;
        return;
      }
    }
    const result = this.moveAlongPath(ant);
    if (result === "blocked") ant.path = null;
  }

  private updateDig(ant: Ant): void {
    const job = this.digJobs.find((j) => j.id === ant.targetId);
    if (job === undefined || job.claimedBy !== ant.id) {
      this.decide(ant);
      return;
    }
    const cell = this.cellOf(ant);
    const adjacent = Math.abs(cell.x - job.x) + Math.abs(cell.y - job.y) === 1;

    if (!adjacent) {
      if (ant.path === null) {
        const path = findPathAdjacent(this.terrain, cell, { x: job.x, y: job.y });
        if (!this.setPath(ant, path)) {
          // Unreachable front: discard the job entirely.
          this.removeDigJob(job.id);
          this.decide(ant);
          return;
        }
      }
      const result = this.moveAlongPath(ant);
      if (result === "blocked") ant.path = null;
      return;
    }

    if (this.terrain.material(job.x, job.y) !== Material.Soil) {
      this.removeDigJob(job.id);
      this.decide(ant);
      return;
    }

    job.progress += DIG_POWER;
    if (job.progress >= job.required) {
      // The gallery opens only when the work on this cell is complete.
      this.terrain.setMaterial(job.x, job.y, Material.Tunnel);
      this.counters.dugCells++;
      this.emit("cellDug", { x: job.x, y: job.y, detail: { antId: ant.id } });
      this.removeDigJob(job.id);
      ant.carrying = "soil";
      ant.state = "carrySoil";
      ant.path = null;
      ant.targetId = null;
    }
  }

  private updateCarrySoil(ant: Ant): void {
    const cell = this.cellOf(ant);
    if (cell.x === this.spoilPos.x && cell.y === this.spoilPos.y) {
      ant.carrying = "none";
      this.counters.spoilHeap++;
      this.decide(ant);
      return;
    }
    if (ant.path === null) {
      if (!this.setPath(ant, findPath(this.terrain, cell, this.spoilPos))) {
        ant.decisionCooldown = DECISION_COOLDOWN;
        return;
      }
    }
    const result = this.moveAlongPath(ant);
    if (result === "blocked") ant.path = null;
  }

  private updateReturnHome(ant: Ant): void {
    const cell = this.cellOf(ant);
    if (cell.x === this.storagePos.x && cell.y === this.storagePos.y) {
      if (this.foodStore > 0 && ant.energy < ENERGY_EAT_BELOW) {
        this.foodStore--;
        this.counters.foodConsumed++;
        ant.energy = Math.min(100, ant.energy + ENERGY_PER_FOOD);
        return;
      }
      ant.state = "rest";
      ant.workTicks = 0;
      return;
    }
    if (ant.path === null) {
      if (!this.setPath(ant, findPath(this.terrain, cell, this.storagePos))) {
        ant.state = "rest";
        ant.workTicks = 0;
        return;
      }
    }
    const result = this.moveAlongPath(ant);
    if (result === "blocked") ant.path = null;
  }

  private releaseClaims(ant: Ant): void {
    for (const job of this.digJobs) {
      if (job.claimedBy === ant.id) job.claimedBy = null;
    }
  }

  // ------------------------------------------------------------- dig plans

  private maxOpenJobs(): number {
    const workers = this.ants.filter((a) => a.role === "worker").length;
    return Math.max(2, Math.floor(workers / 5));
  }

  private refillDigJobs(): void {
    const max = this.maxOpenJobs();
    if (this.digJobs.length >= max) return;
    if (this.tick % 25 !== 1 && this.tick > 1) return;

    const candidates: Array<{ x: number; y: number; weight: number }> = [];
    for (let y = 0; y < this.terrain.height; y++) {
      for (let x = 0; x < this.terrain.width; x++) {
        if (!this.terrain.isDigFront(x, y)) continue;
        if (this.digJobs.some((j) => j.x === x && j.y === y)) continue;
        // Keep digging underground: never open the surface from below.
        let touchesAir = false;
        let tunnelNeighbors = 0;
        for (const [nx, ny] of [
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ] as const) {
          if (!this.terrain.inBounds(nx, ny)) continue;
          const m = this.terrain.material(nx, ny);
          if (m === Material.Air) touchesAir = true;
          if (m === Material.Tunnel) tunnelNeighbors++;
        }
        if (touchesAir) continue;
        const surface = this.surfaceHeight[x] ?? this.config.surfaceLevel;
        const depth = Math.max(1, y - surface);
        candidates.push({ x, y, weight: depth * tunnelNeighbors });
      }
    }

    while (this.digJobs.length < max && candidates.length > 0) {
      const chosen = this.rng.weightedPick(candidates, (c) => c.weight);
      if (chosen === undefined) break;
      candidates.splice(candidates.indexOf(chosen), 1);
      this.digJobs.push({
        id: this.nextJobId++,
        x: chosen.x,
        y: chosen.y,
        required: this.terrain.hardnessAt(chosen.x, chosen.y),
        progress: 0,
        claimedBy: null,
      });
    }
  }

  private claimDigJob(ant: Ant): DigJob | null {
    if (ant.energy < 40) return null;
    const cell = this.cellOf(ant);
    let best: DigJob | null = null;
    let bestDistance = Infinity;
    for (const job of this.digJobs) {
      if (job.claimedBy !== null) continue;
      const distance = Math.abs(job.x - cell.x) + Math.abs(job.y - cell.y);
      if (distance < bestDistance) {
        best = job;
        bestDistance = distance;
      }
    }
    if (best !== null) best.claimedBy = ant.id;
    return best;
  }

  private removeDigJob(id: number): void {
    const index = this.digJobs.findIndex((j) => j.id === id);
    if (index >= 0) this.digJobs.splice(index, 1);
  }

  // ----------------------------------------------------------- brood/queen

  private updateQueenLaying(): void {
    this.ticksSinceEgg++;
    if (this.ticksSinceEgg < EGG_INTERVAL) return;
    const population = this.ants.length + this.brood.length;
    // At the population cap, brood production slows down; workers are never
    // deleted to make room.
    if (population >= this.config.maxWorkers) return;
    if (this.foodStore < EGG_FOOD_COST) return;
    this.ticksSinceEgg = 0;
    this.foodStore -= EGG_FOOD_COST;
    this.counters.foodConsumed += EGG_FOOD_COST;
    const spot =
      this.rng.pick(this.terrain.walkableNeighbors(this.queenPos.x, this.queenPos.y)) ??
      this.queenPos;
    this.brood.push({
      id: this.nextBroodId++,
      stage: "egg",
      x: spot.x,
      y: spot.y,
      stageAge: 0,
    });
    this.emit("eggLaid", { x: spot.x, y: spot.y });
  }

  private updateBrood(): void {
    for (let i = this.brood.length - 1; i >= 0; i--) {
      const item = this.brood[i];
      if (item === undefined) continue;
      if (item.stage === "larva") {
        // Larvae need feeding; development pauses (not death) when food is scarce.
        if (item.stageAge > 0 && item.stageAge % LARVA_FEED_INTERVAL === 0) {
          if (this.foodStore <= 0) continue;
          this.foodStore--;
          this.counters.foodConsumed++;
        }
      }
      item.stageAge++;
      if (item.stage === "egg" && item.stageAge >= EGG_TICKS) {
        item.stage = "larva";
        item.stageAge = 0;
      } else if (item.stage === "larva" && item.stageAge >= LARVA_TICKS) {
        item.stage = "pupa";
        item.stageAge = 0;
      } else if (item.stage === "pupa" && item.stageAge >= PUPA_TICKS) {
        this.brood.splice(i, 1);
        if (this.ants.length < this.config.maxWorkers) this.spawnWorker(true);
      }
    }
  }

  // ---------------------------------------------------------------- events

  private emit(
    type: ColonyEventType,
    extra: Partial<Pick<ColonyEvent, "x" | "y" | "attributedTo" | "detail">> = {},
  ): void {
    this.events.push({
      id: `e${this.nextEventId++}`,
      type,
      tick: this.tick,
      ...extra,
    });
    if (this.events.length > EVENT_BUFFER) this.events.splice(0, this.events.length - EVENT_BUFFER);
  }
}

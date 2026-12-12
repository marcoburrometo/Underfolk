import { describe, expect, it } from "vitest";
import { Material, PheromoneField, World } from "../src/index.js";

function runWorld(seed: number, ticks: number): World {
  const world = new World({ seed });
  for (let i = 0; i < ticks; i++) world.step();
  return world;
}

describe("determinism", () => {
  it("produces identical state for the same seed", () => {
    const a = runWorld(42, 800);
    const b = runWorld(42, 800);
    expect(a.hashState()).toBe(b.hashState());
    expect(a.stats).toEqual(b.stats);
  });

  it("produces different worlds for different seeds", () => {
    const a = runWorld(1, 200);
    const b = runWorld(2, 200);
    expect(a.hashState()).not.toBe(b.hashState());
  });
});

describe("terrain integrity", () => {
  it("never lets ants occupy solid cells", () => {
    const world = new World({ seed: 7 });
    for (let i = 0; i < 2000; i++) {
      world.step();
      if (i % 50 !== 0) continue;
      for (const ant of world.ants) {
        const x = Math.round(ant.x);
        const y = Math.round(ant.y);
        expect(world.terrain.isSolid(x, y), `ant ${ant.id} inside solid at ${x},${y}`).toBe(false);
      }
    }
  });

  it("digs only cells that stay connected to the nest (accessible fronts)", () => {
    const world = runWorld(11, 4000);
    expect(world.stats.dugCells).toBeGreaterThan(0);

    // Flood fill from the queen chamber through walkable cells: every tunnel
    // cell must be reachable, i.e. nothing was dug in isolation.
    const { terrain } = world;
    const visited = new Set<number>();
    const queue = [world.queenPos];
    visited.add(world.queenPos.y * terrain.width + world.queenPos.x);
    while (queue.length > 0) {
      const current = queue.pop();
      if (current === undefined) break;
      for (const n of terrain.walkableNeighbors(current.x, current.y)) {
        const k = n.y * terrain.width + n.x;
        if (!visited.has(k)) {
          visited.add(k);
          queue.push(n);
        }
      }
    }
    for (let y = 0; y < terrain.height; y++) {
      for (let x = 0; x < terrain.width; x++) {
        if (terrain.material(x, y) === Material.Tunnel) {
          expect(visited.has(y * terrain.width + x), `tunnel at ${x},${y} is disconnected`).toBe(
            true,
          );
        }
      }
    }
  });

  it("every excavated cell produces exactly one soil unit (spoil + carried)", () => {
    const world = runWorld(13, 4000);
    const carryingSoil = world.ants.filter((a) => a.carrying === "soil").length;
    expect(world.stats.spoilHeap + carryingSoil).toBe(world.stats.dugCells);
  });
});

describe("food economy", () => {
  it("never duplicates food: picked units equal delivered plus in-transit", () => {
    const world = runWorld(23, 5000);
    const picked = world.resources.reduce((sum, r) => sum + (r.initialUnits - r.remaining), 0);
    const carried = world.ants.filter((a) => a.carrying === "food").length;
    expect(world.stats.foodDelivered + carried).toBe(picked);
    // The store only grows through deliveries and shrinks through consumption.
    expect(world.foodStore).toBe(4 + world.stats.foodDelivered - world.stats.foodConsumed);
    expect(world.foodStore).toBeGreaterThanOrEqual(0);
  });
});

describe("pheromone trails", () => {
  it("decays unused trails to zero", () => {
    const field = new PheromoneField(10, 10);
    field.deposit(5, 5, 1);
    field.decay(0.9);
    expect(field.get(5, 5)).toBeCloseTo(0.9);
    for (let i = 0; i < 200; i++) field.decay(0.9);
    expect(field.get(5, 5)).toBe(0);
  });

  it("deposit keeps the strongest mark", () => {
    const field = new PheromoneField(4, 4);
    field.deposit(1, 1, 0.5);
    field.deposit(1, 1, 0.2);
    expect(field.get(1, 1)).toBe(0.5);
  });
});

describe("public resource placement", () => {
  it("rejects placement on solid or out-of-range terrain", () => {
    const world = new World({ seed: 5 });
    expect(world.placeResource("seed", 10, world.config.height - 2)).toEqual({
      ok: false,
      reason: "invalidTerrain",
    });
    expect(world.placeResource("seed", -1, 0)).toEqual({ ok: false, reason: "outOfBounds" });
  });

  it("enforces the shared world budget atomically", () => {
    const world = new World({ seed: 5 });
    let accepted = world.resources.filter((r) => r.remaining > 0).length;
    for (let x = 2; x < world.config.width - 2; x++) {
      const surface = world.surfaceHeight[x];
      if (surface === undefined) continue;
      const result = world.placeResource("sugar", x, surface - 1, "tester");
      if (result.ok) accepted++;
    }
    expect(accepted).toBe(20);
    const extraX = 3;
    const surface = world.surfaceHeight[extraX] ?? 0;
    expect(world.placeResource("sugar", extraX, surface - 1)).toEqual({
      ok: false,
      reason: "worldBudgetExceeded",
    });
  });

  it("records attribution on contributed resources", () => {
    const world = new World({ seed: 5 });
    const x = world.entrance.x + 8;
    const surface = world.surfaceHeight[x] ?? 0;
    const result = world.placeResource("seed", x, surface - 1, "Marco");
    expect(result.ok).toBe(true);
    const event = world.recentEvents(1)[0];
    expect(event?.type).toBe("resourcePlaced");
    expect(event?.attributedTo).toBe("Marco");
  });
});

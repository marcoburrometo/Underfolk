import type { TerrainGrid } from "./grid.js";
import type { Point } from "./types.js";

interface Node {
  x: number;
  y: number;
  g: number;
  f: number;
  parent: Node | null;
}

/**
 * A* over walkable cells (4-directional moves, Manhattan heuristic).
 * Returns the waypoint list from start to goal inclusive, or null when the
 * goal is unreachable within the expansion budget. Paths never cross solid
 * cells; callers must re-plan when terrain changes invalidate them.
 */
export function findPath(
  grid: TerrainGrid,
  start: Point,
  goal: Point,
  maxExpansions = 8000,
): Point[] | null {
  if (!grid.isWalkable(goal.x, goal.y)) return null;
  if (start.x === goal.x && start.y === goal.y) return [start];

  const open = new Map<number, Node>();
  const closed = new Set<number>();
  const key = (x: number, y: number) => y * grid.width + x;

  const h = (x: number, y: number) => Math.abs(x - goal.x) + Math.abs(y - goal.y);
  const startNode: Node = { x: start.x, y: start.y, g: 0, f: h(start.x, start.y), parent: null };
  open.set(key(start.x, start.y), startNode);

  let expansions = 0;
  while (open.size > 0 && expansions < maxExpansions) {
    expansions++;
    let best: Node | null = null;
    for (const node of open.values()) {
      if (best === null || node.f < best.f) best = node;
    }
    if (best === null) break;
    open.delete(key(best.x, best.y));
    closed.add(key(best.x, best.y));

    if (best.x === goal.x && best.y === goal.y) {
      const path: Point[] = [];
      let cursor: Node | null = best;
      while (cursor !== null) {
        path.push({ x: cursor.x, y: cursor.y });
        cursor = cursor.parent;
      }
      path.reverse();
      return path;
    }

    const neighbors = [
      { x: best.x + 1, y: best.y },
      { x: best.x - 1, y: best.y },
      { x: best.x, y: best.y + 1 },
      { x: best.x, y: best.y - 1 },
    ];
    for (const n of neighbors) {
      if (!grid.isWalkable(n.x, n.y)) continue;
      const k = key(n.x, n.y);
      if (closed.has(k)) continue;
      const g = best.g + 1;
      const existing = open.get(k);
      if (existing === undefined || g < existing.g) {
        open.set(k, { x: n.x, y: n.y, g, f: g + h(n.x, n.y), parent: best });
      }
    }
  }
  return null;
}

/**
 * Path to any walkable cell orthogonally adjacent to a (typically solid)
 * target cell. Used to approach dig fronts without entering solid terrain.
 */
export function findPathAdjacent(
  grid: TerrainGrid,
  start: Point,
  target: Point,
  maxExpansions = 8000,
): Point[] | null {
  const candidates = [
    { x: target.x + 1, y: target.y },
    { x: target.x - 1, y: target.y },
    { x: target.x, y: target.y + 1 },
    { x: target.x, y: target.y - 1 },
  ]
    .filter((c) => grid.isWalkable(c.x, c.y))
    .sort(
      (a, b) =>
        Math.abs(a.x - start.x) +
        Math.abs(a.y - start.y) -
        (Math.abs(b.x - start.x) + Math.abs(b.y - start.y)),
    );

  for (const candidate of candidates) {
    const path = findPath(grid, start, candidate, maxExpansions);
    if (path !== null) return path;
  }
  return null;
}

import { Material } from "./types.js";

export const CHUNK_SIZE = 16;

/**
 * Chunked terrain grid. Cells are solid (soil/rock) or open (air/tunnel).
 * Chunk versions let renderers and the sync protocol update only what
 * changed instead of rebuilding the whole world.
 *
 * Walkability convention (documented game approximation): ants climb, so an
 * air cell is walkable when it touches solid ground in its 8-neighborhood;
 * tunnels are always walkable. Open sky is not traversable.
 */
export class TerrainGrid {
  readonly width: number;
  readonly height: number;
  readonly chunksX: number;
  readonly chunksY: number;
  readonly materials: Uint8Array;
  readonly hardness: Uint8Array;
  readonly chunkVersions: Uint32Array;
  /** Bumped on every cell change; cheap dirty check for renderers. */
  version = 0;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.chunksX = Math.ceil(width / CHUNK_SIZE);
    this.chunksY = Math.ceil(height / CHUNK_SIZE);
    this.materials = new Uint8Array(width * height);
    this.hardness = new Uint8Array(width * height);
    this.chunkVersions = new Uint32Array(this.chunksX * this.chunksY);
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }

  index(x: number, y: number): number {
    return y * this.width + x;
  }

  material(x: number, y: number): Material {
    return this.materials[this.index(x, y)] as Material;
  }

  hardnessAt(x: number, y: number): number {
    return this.hardness[this.index(x, y)] ?? 0;
  }

  setMaterial(x: number, y: number, material: Material): void {
    const i = this.index(x, y);
    if (this.materials[i] === material) return;
    this.materials[i] = material;
    this.version++;
    const chunk = Math.floor(y / CHUNK_SIZE) * this.chunksX + Math.floor(x / CHUNK_SIZE);
    const current = this.chunkVersions[chunk] ?? 0;
    this.chunkVersions[chunk] = current + 1;
  }

  setHardness(x: number, y: number, value: number): void {
    this.hardness[this.index(x, y)] = value;
  }

  isSolid(x: number, y: number): boolean {
    const m = this.material(x, y);
    return m === Material.Soil || m === Material.Rock;
  }

  private hasSolidNeighbor8(x: number, y: number): boolean {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (this.inBounds(nx, ny) && this.isSolid(nx, ny)) return true;
      }
    }
    return false;
  }

  isWalkable(x: number, y: number): boolean {
    if (!this.inBounds(x, y)) return false;
    const m = this.material(x, y);
    if (m === Material.Tunnel) return true;
    if (m === Material.Air) return this.hasSolidNeighbor8(x, y);
    return false;
  }

  /** Walkable 4-neighbors of a cell. */
  walkableNeighbors(x: number, y: number): Array<{ x: number; y: number }> {
    const out: Array<{ x: number; y: number }> = [];
    const candidates = [
      { x: x + 1, y },
      { x: x - 1, y },
      { x, y: y + 1 },
      { x, y: y - 1 },
    ];
    for (const c of candidates) {
      if (this.isWalkable(c.x, c.y)) out.push(c);
    }
    return out;
  }

  /**
   * True when a solid cell is an accessible dig front: it touches at least
   * one tunnel cell (never open air — digging stays underground in the MVP).
   */
  isDigFront(x: number, y: number): boolean {
    if (!this.inBounds(x, y) || this.material(x, y) !== Material.Soil) return false;
    const neighbors = [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const;
    for (const [nx, ny] of neighbors) {
      if (this.inBounds(nx, ny) && this.material(nx, ny) === Material.Tunnel) return true;
    }
    return false;
  }
}

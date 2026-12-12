/**
 * Scalar pheromone field. Deposits take the max of current and new value;
 * the whole field decays multiplicatively every tick so unused trails fade.
 * Diffusion is intentionally omitted in the MVP (documented approximation).
 */
export class PheromoneField {
  readonly width: number;
  readonly height: number;
  readonly values: Float32Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.values = new Float32Array(width * height);
  }

  private index(x: number, y: number): number {
    return y * this.width + x;
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 0;
    return this.values[this.index(x, y)] ?? 0;
  }

  deposit(x: number, y: number, value: number): void {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = this.index(x, y);
    const current = this.values[i] ?? 0;
    if (value > current) this.values[i] = value;
  }

  decay(factor: number, floor = 1e-4): void {
    for (let i = 0; i < this.values.length; i++) {
      const v = (this.values[i] ?? 0) * factor;
      this.values[i] = v < floor ? 0 : v;
    }
  }
}

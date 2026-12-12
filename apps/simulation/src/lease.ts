/**
 * Single-writer guarantee per colony: a worker may simulate and publish a
 * colony only while it holds the lease for it. Epochs are fencing tokens —
 * every acquisition bumps the epoch, and consumers must reject checkpoints,
 * commands and messages from stale epochs.
 *
 * This in-memory implementation backs local development and tests. In
 * production the same contract is implemented on a shared store
 * (simulationLeases/{id} in Firestore); do NOT rely on instance limits or
 * load-balancer affinity as a single-writer guarantee during rollouts.
 */
export interface Lease {
  colonyId: string;
  workerId: string;
  epoch: number;
  expiresAtMs: number;
}

export class LeaseManager {
  private readonly leases = new Map<string, Lease>();
  private readonly ttlMs: number;
  private readonly now: () => number;

  constructor(ttlMs = 15000, now: () => number = Date.now) {
    this.ttlMs = ttlMs;
    this.now = now;
  }

  /** Acquire the colony lease. Returns null while another worker holds it. */
  acquire(colonyId: string, workerId: string): Lease | null {
    const current = this.leases.get(colonyId);
    const now = this.now();
    if (current !== undefined && current.expiresAtMs > now && current.workerId !== workerId) {
      return null;
    }
    const lease: Lease = {
      colonyId,
      workerId,
      epoch: (current?.epoch ?? 0) + 1,
      expiresAtMs: now + this.ttlMs,
    };
    this.leases.set(colonyId, lease);
    return lease;
  }

  /**
   * Renew an owned lease without changing the epoch. Fails (null) when the
   * lease expired or was taken over — the caller must stop simulating and
   * publishing immediately.
   */
  renew(colonyId: string, workerId: string, epoch: number): Lease | null {
    const current = this.leases.get(colonyId);
    const now = this.now();
    if (
      current === undefined ||
      current.workerId !== workerId ||
      current.epoch !== epoch ||
      current.expiresAtMs <= now
    ) {
      return null;
    }
    const renewed: Lease = { ...current, expiresAtMs: now + this.ttlMs };
    this.leases.set(colonyId, renewed);
    return renewed;
  }

  /** True when the given epoch is the live one for the colony. */
  isCurrent(colonyId: string, epoch: number): boolean {
    const current = this.leases.get(colonyId);
    return current !== undefined && current.epoch === epoch && current.expiresAtMs > this.now();
  }

  release(colonyId: string, workerId: string, epoch: number): void {
    const current = this.leases.get(colonyId);
    if (current !== undefined && current.workerId === workerId && current.epoch === epoch) {
      // Keep the entry so the epoch keeps increasing monotonically.
      this.leases.set(colonyId, { ...current, expiresAtMs: 0 });
    }
  }
}

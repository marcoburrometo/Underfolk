import type { AntSnapshot, DeltaMessage, ResourceSnapshot } from "@underfolk/protocol";
import { PROTOCOL_VERSION } from "@underfolk/protocol";
import { World } from "@underfolk/simulation-core";
import type { Lease, LeaseManager } from "./lease.js";

export interface RoomOptions {
  colonyId: string;
  seed: number;
  workerId: string;
  /** Simulation rate (plan default: 10). */
  ticksPerSecond?: number;
  /** Publish rate for deltas (plan default: 5). */
  snapshotsPerSecond?: number;
}

type Broadcast = (message: DeltaMessage) => void;

/**
 * One live colony room: ticks the world, publishes versioned deltas and
 * stops the moment its lease is lost (fencing). Checkpoint persistence and
 * command ingestion arrive with M2; the structure and invariants are here
 * so M2 does not have to retrofit them.
 */
export class ColonyRoom {
  readonly colonyId: string;
  readonly world: World;
  private readonly leases: LeaseManager;
  private readonly workerId: string;
  private lease: Lease | null = null;
  private sequence = 0;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private publishTimer: ReturnType<typeof setInterval> | null = null;
  private renewTimer: ReturnType<typeof setInterval> | null = null;
  private readonly subscribers = new Set<Broadcast>();
  private readonly ticksPerSecond: number;
  private readonly snapshotsPerSecond: number;
  private lastPublishedTick = 0;

  constructor(options: RoomOptions, leases: LeaseManager) {
    this.colonyId = options.colonyId;
    this.workerId = options.workerId;
    this.leases = leases;
    this.ticksPerSecond = options.ticksPerSecond ?? 10;
    this.snapshotsPerSecond = options.snapshotsPerSecond ?? 5;
    this.world = new World({ seed: options.seed });
  }

  get epoch(): number {
    return this.lease?.epoch ?? -1;
  }

  get running(): boolean {
    return this.tickTimer !== null;
  }

  start(): boolean {
    this.lease = this.leases.acquire(this.colonyId, this.workerId);
    if (this.lease === null) return false;

    this.tickTimer = setInterval(() => this.world.step(), 1000 / this.ticksPerSecond);
    this.publishTimer = setInterval(() => this.publish(), 1000 / this.snapshotsPerSecond);
    this.renewTimer = setInterval(() => {
      if (this.lease === null) return;
      const renewed = this.leases.renew(this.colonyId, this.workerId, this.lease.epoch);
      if (renewed === null) {
        // Lost the lease: stop simulating AND publishing immediately.
        this.stop();
      } else {
        this.lease = renewed;
      }
    }, 5000);
    return true;
  }

  stop(): void {
    if (this.tickTimer !== null) clearInterval(this.tickTimer);
    if (this.publishTimer !== null) clearInterval(this.publishTimer);
    if (this.renewTimer !== null) clearInterval(this.renewTimer);
    this.tickTimer = null;
    this.publishTimer = null;
    this.renewTimer = null;
    if (this.lease !== null) {
      this.leases.release(this.colonyId, this.workerId, this.lease.epoch);
      this.lease = null;
    }
  }

  subscribe(broadcast: Broadcast): () => void {
    this.subscribers.add(broadcast);
    return () => this.subscribers.delete(broadcast);
  }

  buildDelta(): DeltaMessage | null {
    if (this.lease === null || !this.leases.isCurrent(this.colonyId, this.lease.epoch)) {
      return null;
    }
    const ants: AntSnapshot[] = this.world.ants.map((ant) => ({
      id: ant.id,
      x: ant.x,
      y: ant.y,
      role: ant.role,
      state: ant.state,
      carrying: ant.carrying,
    }));
    const resources: ResourceSnapshot[] = this.world.resources
      .filter((r) => r.remaining > 0)
      .map((r) => ({
        id: String(r.id),
        kind: r.kind,
        x: r.x,
        y: r.y,
        remaining: r.remaining,
        ...(r.attributedTo !== undefined ? { attributedTo: r.attributedTo } : {}),
      }));
    const message: DeltaMessage = {
      v: PROTOCOL_VERSION,
      type: "delta",
      colonyId: this.colonyId,
      epoch: this.lease.epoch,
      sequence: this.sequence++,
      serverTime: Date.now(),
      tick: this.world.tick,
      ants,
      resources,
      terrain: [],
      events: this.world.recentEvents(20).filter((e) => e.tick > this.lastPublishedTick),
    };
    this.lastPublishedTick = this.world.tick;
    return message;
  }

  private publish(): void {
    const message = this.buildDelta();
    if (message === null) {
      this.stop();
      return;
    }
    for (const broadcast of this.subscribers) broadcast(message);
  }
}

import { describe, expect, it } from "vitest";
import { LeaseManager } from "../src/lease.js";

describe("lease fencing (two workers during a rollout)", () => {
  it("refuses a second worker while the lease is live", () => {
    const manager = new LeaseManager(1000, () => 0);
    const a = manager.acquire("colony", "worker-a");
    expect(a).not.toBeNull();
    expect(manager.acquire("colony", "worker-b")).toBeNull();
  });

  it("hands over with a higher epoch after expiry and fences the old one", () => {
    let now = 0;
    const manager = new LeaseManager(1000, () => now);
    const a = manager.acquire("colony", "worker-a");
    expect(a?.epoch).toBe(1);

    now = 2000; // worker-a crashed or stalled past the TTL
    const b = manager.acquire("colony", "worker-b");
    expect(b?.epoch).toBe(2);

    // The old worker must fail to renew and must observe its epoch is stale.
    expect(manager.renew("colony", "worker-a", 1)).toBeNull();
    expect(manager.isCurrent("colony", 1)).toBe(false);
    expect(manager.isCurrent("colony", 2)).toBe(true);
  });

  it("keeps epochs monotonic across release and re-acquire", () => {
    const manager = new LeaseManager(1000, () => 0);
    const a = manager.acquire("colony", "worker-a");
    expect(a?.epoch).toBe(1);
    manager.release("colony", "worker-a", 1);
    const b = manager.acquire("colony", "worker-b");
    expect(b?.epoch).toBe(2);
  });
});

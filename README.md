# Underfolk

Living public ant colonies. Anyone can observe a colony in real time and contribute
resources for free; payment exists only to found a new colony. No selling of ants,
resources, boosts or subscriptions — ever.

> Found a colony. Let's watch it grow together.

The full product specification lives in [ANT_COLONY_PLAN.md](./ANT_COLONY_PLAN.md).

## Status

| Milestone | State |
| --- | --- |
| M0 — Bootstrap (monorepo, contracts, CI) | ✅ done |
| M1 — Autonomous local terrarium (vertical slice) | ✅ done |
| M2 — Shared synchronized world | 🔜 scaffolded (protocol, lease/fencing, WS rooms) |
| M3+ — Contributions, lifecycle, founding, AI, beta | planned |

The M1 terrarium is a **local prototype running in the browser**: it is not published
as a synchronized world. One queen and 20 workers explore, forage, dig tunnels from
accessible fronts and carry the soil out to a visible mound — all from local rules and
pheromone trails, with no direct commands and no LLM in the loop.

## Repository layout

| Path | Purpose |
| --- | --- |
| `apps/web` | Next.js App Router UI: directory, terrarium page, (later) account & checkout |
| `apps/simulation` | Cloud Run service: authoritative ticks, WebSocket rooms, lease/fencing |
| `packages/simulation-core` | Terrain, agents, pheromones, digging, lifecycle — no React/Firebase |
| `packages/domain` | Rules, limits, schemas, permissions, colony events |
| `packages/protocol` | Versioned wire messages (colonyId, epoch, sequence, serverTime) |
| `packages/renderer` | React Three Fiber 2.5D terrarium scene (instanced ants & terrain) |
| `packages/ai` | Optional `NarrativeProvider` adapters: disabled / template (Gemini/local in M6) |
| `firebase` | Emulator config, deny-by-default Rules, indexes |
| `docs` | Decisions, benchmarks, asset licensing notes |

## Getting started

Requirements: Node ≥ 22, pnpm ≥ 9 (`corepack enable`).

```bash
pnpm install

# Web app (http://localhost:3000 → /colonies/demo)
pnpm dev:web

# Simulation service (http://localhost:8080/healthz, WS rooms)
pnpm dev:sim

# Firebase emulators (optional for M0/M1 — requires firebase-tools)
cd firebase && npx firebase-tools emulators:start --project demo-underfolk
```

Checks:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Copy `.env.example` to `apps/web/.env.local` when configuring Firebase. AI is
disabled by default; checkout stays in sandbox and is not part of the prototype.
Use separate Firebase projects for dev and prod.

## Principles encoded here

- Seeded, deterministic simulation: same seed → same world (tested).
- Ants never pass through solid cells; galleries open only when digging completes
  on an accessible front (tested).
- Food and soil are conserved: nothing duplicates, delivery decrements once (tested).
- Pheromone trails decay when unused; a resource outside perception range does not
  instantly change every agent (tested).
- Shared world budget for public resources is enforced in the engine (tested);
  cooldowns and per-account budgets belong to the server gateway (M3).
- One writer per colony via leases with epoch fencing (tested); stale epochs must
  stop publishing.

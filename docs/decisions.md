# Architectural decisions (M0/M1)

Working log of the choices made while implementing the plan. Each entry states the
decision, why, and what would change it.

## ADR-001 — pnpm monorepo with source-linked internal packages

Internal packages (`@underfolk/*`) expose `src/index.ts` directly; `apps/web`
transpiles them via `transpilePackages`, `apps/simulation` bundles them with esbuild.
No per-package build step keeps iteration fast at this size. Revisit if packages gain
external consumers.

## ADR-002 — 2.5D rendering, simulation on a 2D grid

The engine simulates a chunked 2D grid (side view); the renderer adds depth, light
and materials. The cross-section view is a visualization convention, not a claim
that a natural nest is flat.

## ADR-003 — Walkability approximation

Ants climb: an air cell is walkable when it touches solid terrain in its
8-neighborhood; tunnels are always walkable; open sky never is. Movement is
4-directional over A* paths; paths are invalidated when the terrain changes.
A documented game approximation, not biology.

## ADR-004 — Pheromone recruitment model

Carriers returning with food deposit a trail whose strength falls off with steps
walked since pickup, so the gradient points toward the food. Unused trails decay
multiplicatively each tick. Diffusion is omitted in the MVP. Resources are never
globally known on placement: discovery is by local perception (radius 6 cells) or by
following a trail.

## ADR-005 — Digging stays underground in the MVP

Dig candidates are soil cells adjacent to tunnels and never adjacent to air, so the
colony cannot breach the surface from below; the initial entrance is the only
surface opening. Excavated soil becomes one unit carried to a visible aggregated
mound near the entrance (no persistent per-grain particles).

## ADR-006 — Relaxing defaults for colony survival

Workers have a finite lifespan with turnover; the queen is protected from death in
the MVP; minimal natural food regenerates slowly away from the entrance so an
unvisited colony stabilizes instead of collapsing. Larvae pause development (never
die) when food is scarce; at the population cap the queen stops laying — workers are
never deleted to make room.

## ADR-007 — Lease epochs as fencing tokens

`LeaseManager` hands out monotonically increasing epochs per colony. Rooms stop
simulating and publishing the moment renewal fails. The in-memory implementation is
for development and tests; production uses the same contract on
`simulationLeases/{id}`. Instance limits and LB affinity are explicitly not a
single-writer guarantee.

## ADR-008 — AI strictly optional

`NarrativeProvider` with `disabled` (default) and `template` implementations.
`gemini`/`local` resolve to the template fallback until M6, so enabling them can
never change the simulation. Providers receive aggregates and real event ids only.

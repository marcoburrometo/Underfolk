"use client";

import type { ColonyEvent, ResourceKind } from "@underfolk/domain";
import { LIMITS, RESOURCE_CONFIGS } from "@underfolk/domain";
import type { SimHandle } from "@underfolk/renderer";
import { World } from "@underfolk/simulation-core";
import type { WorldStats } from "@underfolk/simulation-core";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";

const TerrariumCanvas = dynamic(
  () => import("@underfolk/renderer").then((m) => m.TerrariumCanvas),
  { ssr: false, loading: () => <p style={{ padding: "1rem" }}>Loading terrarium…</p> },
);

const TICK_INTERVAL_MS = 100; // 10 ticks/s

function seedFromId(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

const EVENT_LABELS: Record<ColonyEvent["type"], string> = {
  foodDiscovered: "Food discovered",
  foodDelivered: "Food stored in the nest",
  resourcePlaced: "Resource added",
  resourceExhausted: "Resource exhausted",
  cellDug: "New cell excavated",
  chamberExpanded: "Chamber expanded",
  eggLaid: "Egg laid",
  antBorn: "Worker emerged",
  antDied: "Worker died",
};

export default function TerrariumClient({ colonyId }: { colonyId: string }) {
  const sim = useMemo<SimHandle>(() => {
    const world = new World({ seed: seedFromId(colonyId) });
    return { world, lastTickMs: 0, tickIntervalMs: TICK_INTERVAL_MS, paused: false };
  }, [colonyId]);

  const [stats, setStats] = useState<WorldStats>(() => sim.world.stats);
  const [events, setEvents] = useState<ColonyEvent[]>([]);
  const [selectedKind, setSelectedKind] = useState<ResourceKind | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [cooldownLeft, setCooldownLeft] = useState(0);
  const lastContributionRef = useRef(0);

  useEffect(() => {
    sim.paused = paused;
    if (paused) return;
    sim.lastTickMs = performance.now();
    const interval = setInterval(() => {
      for (let i = 0; i < speed; i++) sim.world.step();
      sim.lastTickMs = performance.now();
    }, TICK_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [sim, paused, speed]);

  // Low-frequency HUD refresh: React state is never updated per agent/frame.
  useEffect(() => {
    const interval = setInterval(() => {
      setStats(sim.world.stats);
      setEvents(sim.world.recentEvents(8).slice().reverse());
      const elapsed = (Date.now() - lastContributionRef.current) / 1000;
      setCooldownLeft(
        lastContributionRef.current === 0
          ? 0
          : Math.max(0, Math.ceil(LIMITS.contributionCooldownSeconds - elapsed)),
      );
    }, 500);
    return () => clearInterval(interval);
  }, [sim]);

  const handlePick = (x: number, _y: number) => {
    if (selectedKind === null) return;
    if (cooldownLeft > 0) {
      setMessage(`Cooldown active: try again in ${cooldownLeft}s.`);
      return;
    }
    const surface = sim.world.surfaceHeight[x];
    if (surface === undefined) {
      setMessage("Pick a spot on the surface.");
      return;
    }
    const result = sim.world.placeResource(selectedKind, x, surface - 1, "you");
    if (result.ok) {
      lastContributionRef.current = Date.now();
      setCooldownLeft(LIMITS.contributionCooldownSeconds);
      setMessage(`${RESOURCE_CONFIGS[selectedKind].label} added. The ants must still find it.`);
      setSelectedKind(null);
    } else if (result.reason === "worldBudgetExceeded") {
      setMessage(
        `This colony already has ${LIMITS.maxActivePublicResources} active resources. Wait until some are consumed.`,
      );
    } else {
      setMessage("That spot is not valid — pick clear ground on the surface.");
    }
  };

  return (
    <div className="terrarium-page">
      <header className="terrarium-header">
        <Link href="/">← Underfolk</Link>
        <h1>Colony “{colonyId}”</h1>
        <span className="badge">Local prototype (M1) — not a synchronized world</span>
        <span style={{ flex: 1 }} />
        <button className="button secondary" onClick={() => setPaused((p) => !p)}>
          {paused ? "Resume" : "Pause"}
        </button>
        <button className="button secondary" onClick={() => setSpeed((s) => (s === 1 ? 4 : 1))}>
          Speed {speed}×
        </button>
      </header>

      <div className="terrarium-main">
        <div className="terrarium-canvas">
          <TerrariumCanvas sim={sim} onPickCell={handlePick} />
        </div>

        <aside className="terrarium-sidebar">
          <section>
            <h3 className="section">Colony</h3>
            <dl className="stats-grid">
              <dt>Tick</dt>
              <dd>{stats.tick}</dd>
              <dt>Population</dt>
              <dd>{stats.population}</dd>
              <dt>Brood</dt>
              <dd>{stats.broodCount}</dd>
              <dt>Food store</dt>
              <dd>{stats.foodStore}</dd>
              <dt>Food delivered</dt>
              <dd>{stats.foodDelivered}</dd>
              <dt>Cells dug</dt>
              <dd>{stats.dugCells}</dd>
              <dt>Soil heap</dt>
              <dd>{stats.spoilHeap}</dd>
              <dt>Active resources</dt>
              <dd>
                {stats.activeResources}/{LIMITS.maxActivePublicResources}
              </dd>
            </dl>
          </section>

          <section>
            <h3 className="section">Add a resource</h3>
            <p className="notice">
              Pick a resource, then click a clear spot on the surface. Ants discover it through
              local perception — nothing teleports to the nest.
            </p>
            <div className="resource-palette">
              {(Object.keys(RESOURCE_CONFIGS) as ResourceKind[]).map((kind) => (
                <button
                  key={kind}
                  className={selectedKind === kind ? "selected" : ""}
                  onClick={() => setSelectedKind((k) => (k === kind ? null : kind))}
                >
                  {RESOURCE_CONFIGS[kind].label}
                </button>
              ))}
            </div>
            {cooldownLeft > 0 ? (
              <p className="notice warn">Next contribution available in {cooldownLeft}s.</p>
            ) : null}
            {message !== null ? <p className="notice">{message}</p> : null}
          </section>

          <section>
            <h3 className="section">Recent events</h3>
            {events.length === 0 ? (
              <p className="notice">Nothing significant yet — the colony is settling in.</p>
            ) : (
              <ul className="event-feed">
                {events.map((event) => (
                  <li key={event.id}>
                    <strong>{EVENT_LABELS[event.type]}</strong>
                    {event.attributedTo !== undefined ? ` by ${event.attributedTo}` : ""} · tick{" "}
                    {event.tick}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

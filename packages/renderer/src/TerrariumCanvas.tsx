"use client";

import { MapControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { World } from "@underfolk/simulation-core";
import { Material } from "@underfolk/simulation-core";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Shared mutable handle between the ticking loop (owned by the app) and the
 * render loop. Authoritative positions change at tick rate; the renderer
 * interpolates between the previous and the current tick for smooth motion.
 * No React state is updated per agent per frame.
 */
export interface SimHandle {
  world: World;
  /** Wall-clock ms of the latest completed tick. */
  lastTickMs: number;
  /** Interval between ticks in ms (100 at 10 ticks/s). */
  tickIntervalMs: number;
  paused: boolean;
}

export interface TerrariumCanvasProps {
  sim: SimHandle;
  /** Called with cell coordinates when the visitor picks a surface spot. */
  onPickCell?: (x: number, y: number) => void;
}

const COLOR_SOIL = new THREE.Color("#6d4c35");
const COLOR_SOIL_DEEP = new THREE.Color("#4a3322");
const COLOR_TUNNEL = new THREE.Color("#8a6845");
const COLOR_TUNNEL_DEEP = new THREE.Color("#5e452e");
const COLOR_ROCK = new THREE.Color("#7a7a72");
const COLOR_WORKER = new THREE.Color("#1c120b");
const COLOR_QUEEN = new THREE.Color("#5c1f12");
const COLOR_CARRY_FOOD = new THREE.Color("#4f7a28");
const COLOR_CARRY_SOIL = new THREE.Color("#8a6a4f");
const COLOR_BROOD = new THREE.Color("#efe6d0");
const RESOURCE_COLORS: Record<string, THREE.Color> = {
  seed: new THREE.Color("#c9a227"),
  sugar: new THREE.Color("#f0e3b8"),
  protein: new THREE.Color("#c96a5a"),
  water: new THREE.Color("#5aa7d6"),
};

const tmpMatrix = new THREE.Matrix4();
const tmpColor = new THREE.Color();

function TerrainInstances({ sim }: { sim: SimHandle }) {
  const { world } = sim;
  const capacity = world.terrain.width * world.terrain.height;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const renderedVersion = useRef(-1);

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh === null) return;
    if (renderedVersion.current === world.terrain.version) return;
    renderedVersion.current = world.terrain.version;

    let count = 0;
    const { terrain } = world;
    for (let y = 0; y < terrain.height; y++) {
      for (let x = 0; x < terrain.width; x++) {
        const material = terrain.material(x, y);
        if (material === Material.Air) continue;
        const surface = world.surfaceHeight[x] ?? 0;
        const depth = Math.min(1, Math.max(0, (y - surface) / 30));
        if (material === Material.Tunnel) {
          // Dug galleries render as recessed, lighter cells so dark ants
          // stay readable inside them.
          tmpMatrix.makeScale(1, 1, 0.1);
          tmpMatrix.setPosition(x, -y, -0.45);
          mesh.setMatrixAt(count, tmpMatrix);
          tmpColor.copy(COLOR_TUNNEL).lerp(COLOR_TUNNEL_DEEP, depth);
          mesh.setColorAt(count, tmpColor);
          count++;
          continue;
        }
        tmpMatrix.makeScale(1, 1, 1);
        tmpMatrix.setPosition(x, -y, 0);
        mesh.setMatrixAt(count, tmpMatrix);
        if (material === Material.Rock) {
          tmpColor.copy(COLOR_ROCK);
        } else {
          tmpColor.copy(COLOR_SOIL).lerp(COLOR_SOIL_DEEP, depth);
          // Subtle deterministic grain so soil does not look flat.
          const grain = (((x * 73856093) ^ (y * 19349663)) % 13) / 13;
          tmpColor.offsetHSL(0, 0, (grain - 0.5) * 0.05);
        }
        mesh.setColorAt(count, tmpColor);
        count++;
      }
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function AntInstances({ sim }: { sim: SimHandle }) {
  const capacity = sim.world.config.maxWorkers + 1;
  const meshRef = useRef<THREE.InstancedMesh>(null);

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh === null) return;
    const { world } = sim;
    const alpha = sim.paused
      ? 1
      : Math.min(1, Math.max(0, (performance.now() - sim.lastTickMs) / sim.tickIntervalMs));

    let count = 0;
    for (const ant of world.ants) {
      const x = ant.prevX + (ant.x - ant.prevX) * alpha;
      const y = ant.prevY + (ant.y - ant.prevY) * alpha;
      const scale = ant.role === "queen" ? 0.85 : 0.45;
      tmpMatrix.makeScale(scale, scale * 0.7, scale);
      tmpMatrix.setPosition(x, -y, 0.55);
      mesh.setMatrixAt(count, tmpMatrix);
      if (ant.role === "queen") tmpColor.copy(COLOR_QUEEN);
      else if (ant.carrying === "food") tmpColor.copy(COLOR_CARRY_FOOD);
      else if (ant.carrying === "soil") tmpColor.copy(COLOR_CARRY_SOIL);
      else tmpColor.copy(COLOR_WORKER);
      mesh.setColorAt(count, tmpColor);
      count++;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]} frustumCulled={false}>
      <sphereGeometry args={[0.5, 10, 8]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function ResourceInstances({ sim }: { sim: SimHandle }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const capacity = 64;

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh === null) return;
    let count = 0;
    for (const resource of sim.world.resources) {
      if (resource.remaining <= 0 || count >= capacity) continue;
      const fraction = Math.max(0.3, resource.remaining / resource.initialUnits);
      const scale = 0.7 * fraction;
      tmpMatrix.makeScale(scale, scale, scale);
      tmpMatrix.setPosition(resource.x, -resource.y + 0.1, 0.4);
      mesh.setMatrixAt(count, tmpMatrix);
      mesh.setColorAt(count, RESOURCE_COLORS[resource.kind] ?? COLOR_BROOD);
      count++;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]} frustumCulled={false}>
      <sphereGeometry args={[0.6, 10, 8]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function BroodInstances({ sim }: { sim: SimHandle }) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const capacity = 128;

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh === null) return;
    let count = 0;
    for (const item of sim.world.brood) {
      if (count >= capacity) break;
      const scale = item.stage === "egg" ? 0.18 : item.stage === "larva" ? 0.26 : 0.32;
      tmpMatrix.makeScale(scale, scale, scale);
      tmpMatrix.setPosition(item.x + 0.2, -item.y - 0.2, 0.5);
      mesh.setMatrixAt(count, tmpMatrix);
      mesh.setColorAt(count, COLOR_BROOD);
      count++;
    }
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, capacity]} frustumCulled={false}>
      <sphereGeometry args={[0.5, 8, 6]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

function SpoilHeap({ sim }: { sim: SimHandle }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { spoilPos } = sim.world;

  useFrame(() => {
    const mesh = meshRef.current;
    if (mesh === null) return;
    // Excavated soil goes to a visible aggregated mound, not into thin air.
    const units = sim.world.stats.spoilHeap;
    const size = Math.min(3, 0.3 + Math.cbrt(units) * 0.35);
    mesh.visible = units > 0;
    mesh.scale.set(size, size * 0.6, size);
    mesh.position.set(spoilPos.x, -spoilPos.y - 0.5 + size * 0.3, 0.2);
  });

  return (
    <mesh ref={meshRef} visible={false}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshLambertMaterial color="#5d4330" />
    </mesh>
  );
}

function PickPlane({ sim, onPickCell }: TerrariumCanvasProps) {
  const { width, height } = sim.world.terrain;
  if (onPickCell === undefined) return null;
  return (
    <mesh
      position={[width / 2 - 0.5, -height / 2 + 0.5, -0.2]}
      onClick={(event) => {
        event.stopPropagation();
        const x = Math.round(event.point.x);
        const y = Math.round(-event.point.y);
        onPickCell(x, y);
      }}
    >
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}

function Backdrop({ sim }: { sim: SimHandle }) {
  const { width, height } = sim.world.terrain;
  return (
    <mesh position={[width / 2 - 0.5, -height / 2, -1]}>
      <planeGeometry args={[width * 3, height * 3]} />
      <meshBasicMaterial color="#aecfdd" />
    </mesh>
  );
}

export function TerrariumCanvas({ sim, onPickCell }: TerrariumCanvasProps) {
  const { width, height } = sim.world.terrain;
  const target = useMemo(
    () => new THREE.Vector3(width / 2, -height / 2.6, 0),
    [width, height],
  );

  return (
    <Canvas
      orthographic
      camera={{ position: [target.x, target.y, 100], zoom: 14, near: 0.1, far: 500 }}
      dpr={[1, 2]}
      style={{ width: "100%", height: "100%", touchAction: "none" }}
    >
      <ambientLight intensity={1.1} />
      <directionalLight position={[20, 40, 60]} intensity={1.2} />
      <Backdrop sim={sim} />
      <TerrainInstances sim={sim} />
      <SpoilHeap sim={sim} />
      <ResourceInstances sim={sim} />
      <BroodInstances sim={sim} />
      <AntInstances sim={sim} />
      {onPickCell !== undefined ? <PickPlane sim={sim} onPickCell={onPickCell} /> : null}
      <MapControls
        target={target}
        enableRotate={false}
        screenSpacePanning
        minZoom={5}
        maxZoom={60}
        zoomSpeed={1.2}
      />
    </Canvas>
  );
}

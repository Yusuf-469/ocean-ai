import { Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Stage, STAGES, StageState } from "../lib/api";

// The pipeline as a physical line. It has no clock of its own: the hull and the
// stations move only when the props change (real events in the workspace, the
// reader's scroll on the landing page), and the canvas renders on demand.

export interface ForgeLineProps {
  stages: Record<Stage, StageState>;
  focus: number; // station index the hull sits at; fractional while scrolling
  tiles?: { key: string; passed: boolean }[];
  dock?: string; // shown at the repair bay, e.g. "Iteration 2 of 3"
  onSelect?: (stage: Stage) => void;
}

const SPACING = 3.2;
const stationX = (i: number) => (i - 3) * SPACING;
const REPAIR = STAGES.findIndex((s) => s.id === "repair_loop");
const QUALITY = STAGES.findIndex((s) => s.id === "quality_lab");
const WORD: Record<StageState, string> = { pending: "Pending", running: "Running", passed: "Passed", failed: "Failed" };

// three.js wants "rgb(r, g, b)"; the tokens are stored as "r g b" for Tailwind's alpha syntax
function token(name: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return new THREE.Color(`rgb(${raw.split(/\s+/).join(", ")})`);
}

export function ForgeLine(props: ForgeLineProps) {
  return (
    <div className="h-full w-full" aria-hidden>
      <Canvas frameloop="demand" dpr={[1, 1.5]} camera={{ position: [0, 5.5, 9], fov: 40 }}>
        <Scene {...props} />
      </Canvas>
    </div>
  );
}

function Scene({ stages, focus, tiles = [], dock, onSelect }: ForgeLineProps) {
  const colors = useMemo(() => ({
    hull: token("hull"), seam: token("seam"), blueprint: token("blueprint"), paper: token("paper"),
    heat: token("heat"), verified: token("verified"), oxide: token("oxide"), bulkhead: token("bulkhead"),
  }), []);
  const { invalidate } = useThree();
  useEffect(() => invalidate(), [stages, focus, tiles, dock, invalidate]);

  return (
    <>
      <color attach="background" args={[colors.hull]} />
      <fog attach="fog" args={[colors.hull, 12, 30]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[4, 8, 6]} intensity={1.1} color="#ffd9b0" />
      <directionalLight position={[-6, 4, -6]} intensity={0.5} color="#9fc4ff" />
      <gridHelper args={[60, 60, colors.blueprint, colors.blueprint]} position={[0, -0.01, 0]} />
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[SPACING * 7, 0.1, 2.6]} />
        <meshStandardMaterial color={colors.bulkhead} />
      </mesh>
      <mesh position={[stationX(REPAIR), 0.05, 2.8]}>
        <boxGeometry args={[2.8, 0.1, 2.2]} />
        <meshStandardMaterial color={colors.bulkhead} />
      </mesh>
      {dock && (
        <Html position={[stationX(REPAIR), 0.2, 4.2]} center>
          <p className="tabular whitespace-nowrap text-[13px] text-paper-dim">{dock}</p>
        </Html>
      )}
      {STAGES.map((s, i) => (
        <Station key={s.id} index={i} label={s.label} state={stages[s.id]} colors={colors} onSelect={() => onSelect?.(s.id)} />
      ))}
      <CaseTiles tiles={tiles} colors={colors} />
      <Hull focus={focus} inDock={stages.repair_loop === "running"} color={colors.paper} />
    </>
  );
}

type Colors = Record<"hull" | "seam" | "blueprint" | "paper" | "heat" | "verified" | "oxide" | "bulkhead", THREE.Color>;

function Station({ index, label, state, colors, onSelect }: {
  index: number; label: string; state: StageState; colors: Colors; onSelect: () => void;
}) {
  const frame = { pending: colors.seam, running: colors.heat, passed: colors.verified, failed: colors.oxide }[state];
  const glow = state === "running" ? 0.9 : 0;
  const x = stationX(index);
  const material = <meshStandardMaterial color={frame} emissive={frame} emissiveIntensity={glow} />;
  return (
    <group position={[x, 0, 0]} onClick={(e) => { e.stopPropagation(); onSelect(); }}
      onPointerOver={() => (document.body.style.cursor = "pointer")} onPointerOut={() => (document.body.style.cursor = "")}>
      {[-1.15, 1.15].map((z) => (
        <mesh key={z} position={[0, 1.1, z]}>
          <boxGeometry args={[0.16, 2.2, 0.16]} />
          {material}
        </mesh>
      ))}
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[0.18, 0.16, 2.6]} />
        {material}
      </mesh>
      <Html position={[0, 2.85, 0]} center>
        <p className="whitespace-nowrap text-center text-[13px] leading-4">
          <span className={state === "pending" ? "text-paper-dim" : "text-paper"}>{index + 1} {label}</span>
          <br />
          <span className={{ pending: "text-paper-dim", running: "text-heat", passed: "text-verified", failed: "text-oxide" }[state]}>
            {WORD[state]}
          </span>
        </p>
      </Html>
    </group>
  );
}

// One tile per scored case under the quality lab: the only progress bar in the scene, and a literal one.
function CaseTiles({ tiles, colors }: { tiles: { key: string; passed: boolean }[]; colors: Colors }) {
  const perRow = 12;
  return (
    <group position={[stationX(QUALITY) - 1.1, 0.14, 1.65]}>
      {tiles.map((t, i) => (
        <mesh key={t.key} position={[(i % perRow) * 0.2, 0, Math.floor(i / perRow) * 0.2]}>
          <boxGeometry args={[0.15, 0.06, 0.15]} />
          <meshStandardMaterial color={t.passed ? colors.verified : colors.oxide} />
        </mesh>
      ))}
    </group>
  );
}

function hullGeometry(): THREE.ExtrudeGeometry {
  const side = new THREE.Shape();
  side.moveTo(-1.05, 0.55);
  side.lineTo(1.3, 0.55); // deck
  side.lineTo(0.85, 0); // raked bow
  side.lineTo(-0.85, 0); // keel
  side.closePath();
  const geometry = new THREE.ExtrudeGeometry(side, { depth: 0.8, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  geometry.translate(0, 0, -0.4);
  return geometry;
}

// Glides to the active station (and into the repair bay during the loop); asks for frames only while moving.
function Hull({ focus, inDock, color }: { focus: number; inDock: boolean; color: THREE.Color }) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(hullGeometry, []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame(({ camera, invalidate }, delta) => {
    if (!group.current) return;
    target.set(stationX(focus), 0.12, inDock ? 2.8 : 0);
    const step = 1 - Math.exp(-delta * 9);
    group.current.position.lerp(target, step);
    camera.position.x += (group.current.position.x * 0.6 - camera.position.x) * step;
    camera.lookAt(camera.position.x, 1, 0);
    if (group.current.position.distanceTo(target) > 0.002) invalidate();
  });
  return (
    <group ref={group} position={[stationX(focus), 0.12, inDock ? 2.8 : 0]}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.55} />
      </mesh>
      <mesh position={[-0.35, 0.8, 0]}>
        <boxGeometry args={[0.6, 0.5, 0.55]} />
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.55} />
      </mesh>
    </group>
  );
}

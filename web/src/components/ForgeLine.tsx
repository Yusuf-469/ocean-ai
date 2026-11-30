import { ContactShadows, Html } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Scanline, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { Stage, STAGES, StageState } from "../lib/api";

// The pipeline as a physical line. In the workspace it has no clock of its own: the
// hull and stations move only when real events change the props, and the canvas
// renders on demand. The landing page opts into `ambient` (continuous frames, a slow
// hull float) because there the scene is scenery for the reader's scroll.

export interface ForgeLineProps {
  stages: Record<Stage, StageState>;
  focus: number; // station index the hull sits at; fractional while scrolling
  tiles?: { key: string; passed: boolean }[];
  dock?: string; // shown at the repair bay, e.g. "Iteration 2 of 3"
  onSelect?: (stage: Stage) => void;
  build?: number; // 0..1: how much of the slipway and its stations has been drawn in
  view?: { height: number; distance: number }; // camera target; the camera eases toward it
  ambient?: boolean;
  tour?: boolean; // landing page: the hull sails station to station on its own, starting from `focus`
  onStation?: (index: number) => void; // the station the touring hull is at, when it changes
  labels?: boolean; // station names floating over the line; off where the page names the stations itself
}

const DEFAULT_VIEW = { height: 5.5, distance: 9 };
const FRINGE = new THREE.Vector2(0.0012, 0.0008);

const SPACING = 3.2;
const stationX = (i: number) => (i - 3) * SPACING;
const REPAIR = STAGES.findIndex((s) => s.id === "repair_loop");
const QUALITY = STAGES.findIndex((s) => s.id === "quality_lab");
const LABEL_REACH = 1.2; // stations further than this from the hull show only their number, so far labels can't pile up
const WORD: Record<StageState, string> = { pending: "Pending", running: "Running", passed: "Passed", failed: "Failed" };

// three.js wants "rgb(r, g, b)"; the tokens are stored as "r g b" for Tailwind's alpha syntax
function token(name: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return new THREE.Color(`rgb(${raw.split(/\s+/).join(", ")})`);
}

export function ForgeLine(props: ForgeLineProps) {
  const view = props.view ?? DEFAULT_VIEW;
  return (
    <div className="h-full w-full" aria-hidden>
      <Canvas frameloop={props.ambient ? "always" : "demand"} dpr={[1, 1.5]}
        camera={{ position: [stationX(props.focus) * 0.6, view.height, view.distance], fov: 40 }}>
        <Scene {...props} />
        {/* threshold 1: only the running station's untonemapped emissive (2.4) exceeds it, so nothing else glows */}
        <EffectComposer>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={0.9} radius={0.6} />
          {/* the portfolio's camcorder signal: colour fringing, scanlines, tape grain, dark glass edges */}
          <ChromaticAberration offset={FRINGE} radialModulation modulationOffset={0.35} />
          <Scanline density={1.6} opacity={0.12} blendFunction={BlendFunction.MULTIPLY} />
          <Noise opacity={0.06} premultiply blendFunction={BlendFunction.ADD} />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}

function Scene({ stages, focus, tiles = [], dock, onSelect, build = 1, view = DEFAULT_VIEW, ambient = false, tour = false, onStation, labels = true }: ForgeLineProps) {
  const colors = useMemo(() => ({
    hull: token("hull"), seam: token("seam"), blueprint: token("blueprint"), paper: token("paper"),
    heat: token("heat"), verified: token("verified"), oxide: token("oxide"), bulkhead: token("bulkhead"),
  }), []);
  const { invalidate } = useThree();
  useEffect(() => { invalidate(); }, [stages, focus, tiles, dock, build, view, invalidate]);

  return (
    <>
      <color attach="background" args={[colors.hull]} />
      <fog attach="fog" args={[colors.hull, 10, 26]} />
      <ambientLight intensity={0.55} />
      {/* pale key from the front, teal rim from behind: the portfolio's light */}
      <directionalLight position={[4, 8, 6]} intensity={1.2} color="#e6f4f4" />
      <directionalLight position={[-6, 5, -8]} intensity={1.1} color="#79c7c7" />
      <gridHelper args={[60, 60, colors.blueprint, colors.blueprint]} position={[0, -0.01, 0]} />
      <mesh position={[0, 0.05, 0]} scale={[Math.max(0.001, build), 1, 1]}>
        <boxGeometry args={[SPACING * 7, 0.1, 2.6]} />
        <meshStandardMaterial color={colors.bulkhead} />
      </mesh>
      <ContactShadows position={[0, 0.11, 0]} scale={[SPACING * 8, 6]} opacity={0.55} blur={2.2} far={2.5} resolution={512} />
      <mesh position={[stationX(REPAIR), 0.05, 2.8]}>
        <boxGeometry args={[2.8, 0.1, 2.2]} />
        <meshStandardMaterial color={colors.bulkhead} />
      </mesh>
      {dock && (
        <Html position={[stationX(REPAIR), 0.2, 4.2]} center zIndexRange={[5, 0]}>
          <p className="tabular whitespace-nowrap text-[13px] text-paper-dim">{dock}</p>
        </Html>
      )}
      {STAGES.map((s, i) => (
        <Station key={s.id} index={i} label={s.label} state={stages[s.id]} colors={colors} onSelect={() => onSelect?.(s.id)}
          near={Math.abs(i - focus) <= LABEL_REACH} labelled={labels}
          rise={Math.min(1, Math.max(0, build * STAGES.length - i))} />
      ))}
      <CaseTiles tiles={tiles} colors={colors} />
      {build >= 1 && <Hull focus={focus} inDock={stages.repair_loop === "running"} color={colors.paper} view={view} float={ambient}
        tour={tour} onStation={onStation} />}
    </>
  );
}

type Colors = Record<"hull" | "seam" | "blueprint" | "paper" | "heat" | "verified" | "oxide" | "bulkhead", THREE.Color>;

function Station({ index, label, state, colors, onSelect, rise, near, labelled }: {
  index: number; label: string; state: StageState; colors: Colors; onSelect: () => void; rise: number; near: boolean; labelled: boolean;
}) {
  const frame = { pending: colors.seam, running: colors.heat, passed: colors.verified, failed: colors.oxide }[state];
  const running = state === "running";
  const x = stationX(index);
  // running: emissive pushed past the bloom threshold and not tone mapped, so it is the only thing that glows
  const material = <meshStandardMaterial color={frame} emissive={frame} emissiveIntensity={running ? 2.4 : 0} toneMapped={!running} />;
  if (rise <= 0) return null;
  return (
    <group position={[x, 0, 0]} scale={[1, rise, 1]} onClick={(e) => { e.stopPropagation(); onSelect(); }}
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
      {labelled && rise >= 1 && <Html position={[0, 2.85, 0]} center distanceFactor={6.5} zIndexRange={[5, 0]}>
        <p className="whitespace-nowrap text-center text-[14px] leading-5">
          <span className={state === "pending" ? "text-paper-dim" : "text-paper"}>{near ? `${index + 1} ${label}` : index + 1}</span>
          {near && <>
            <br />
            <span className={{ pending: "text-paper-dim", running: "text-heat", passed: "text-verified", failed: "text-oxide" }[state]}>
              {WORD[state]}
            </span>
          </>}
        </p>
      </Html>}
    </group>
  );
}

// One tile per scored case under the quality lab: the only progress bar in the scene, and a literal one.
// New tiles grow in one after another; in demand mode it asks for frames only while one is still growing.
function CaseTiles({ tiles, colors }: { tiles: { key: string; passed: boolean }[]; colors: Colors }) {
  const perRow = 12;
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const born = useRef(new Map<string, number>());
  useFrame(({ clock, invalidate }, delta) => {
    let growing = false;
    tiles.forEach((t, i) => {
      const mesh = meshes.current[i];
      if (!mesh) return;
      if (!born.current.has(t.key)) born.current.set(t.key, clock.elapsedTime + i * 0.035);
      const target = clock.elapsedTime >= born.current.get(t.key)! ? 1 : 0;
      const next = THREE.MathUtils.damp(mesh.scale.x, target, 10, delta);
      mesh.scale.setScalar(Math.abs(next - target) < 0.002 ? target : next);
      if (mesh.scale.x !== 1) growing = true;
    });
    if (growing) invalidate();
  });
  return (
    <group position={[stationX(QUALITY) - 1.1, 0.14, 1.65]}>
      {tiles.map((t, i) => (
        <mesh key={t.key} ref={(m) => { meshes.current[i] = m; }} scale={0.001}
          position={[(i % perRow) * 0.2, 0, Math.floor(i / perRow) * 0.2]}>
          <boxGeometry args={[0.15, 0.06, 0.15]} />
          <meshStandardMaterial color={t.passed ? colors.verified : colors.oxide} />
        </mesh>
      ))}
    </group>
  );
}

export function hullGeometry(): THREE.ExtrudeGeometry {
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

// The tour: each leg eases out of one station and into the next, then rests there a while; after
// the last station it glides back to the first. Smoothstep easing, so speed never jumps.
const LEG = 4.6; // seconds per station: glide plus rest
const GLIDE = 0.42; // share of a leg spent moving
const LAST = STAGES.length - 1;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10); // smootherstep: zero speed and acceleration at both ends

function tourFocus(seconds: number): number {
  const cycle = LEG * (LAST + 1);
  const t = ((seconds % cycle) + cycle) % cycle;
  const leg = Math.floor(t / LEG);
  const p = Math.min(1, (t - leg * LEG) / (LEG * GLIDE));
  const from = leg;
  const to = leg === LAST ? 0 : leg + 1;
  return from + (to - from) * ease(p);
}

// Glides to the active station (and into the repair bay during the loop) with the camera easing
// after it; in demand mode it asks for frames only while something is still moving.
function Hull({ focus, inDock, color, view, float, tour, onStation }: {
  focus: number; inDock: boolean; color: THREE.Color; view: { height: number; distance: number }; float: boolean;
  tour: boolean; onStation?: (index: number) => void;
}) {
  const group = useRef<THREE.Group>(null);
  const geometry = useMemo(hullGeometry, []);
  const target = useMemo(() => new THREE.Vector3(), []);
  const eye = useMemo(() => new THREE.Vector3(), []);
  const start = useRef<number | null>(null); // clock time the tour was (re)started, so it resumes from `focus`
  const station = useRef(-1);
  useEffect(() => { start.current = null; }, [tour]);
  useFrame(({ camera, invalidate, clock }, delta) => {
    if (!group.current) return;
    let at = focus;
    if (tour) {
      // begin at the end of the glide into `focus`, so resuming never jumps
      if (start.current === null) start.current = clock.elapsedTime - (Math.round(focus) - 1) * LEG - LEG * GLIDE;
      at = tourFocus(clock.elapsedTime - start.current);
      const here = Math.round(at);
      if (here !== station.current) { station.current = here; onStation?.(here); }
    }
    const bob = float ? Math.sin(clock.elapsedTime * 1.1) * 0.05 : 0;
    target.set(stationX(at), 0.12 + bob, inDock && !tour ? 2.8 : 0);
    // touring: follow the eased path closely; picked by hand: a soft, unhurried glide
    group.current.position.lerp(target, tour ? 1 - Math.exp(-delta * 12) : 1 - Math.exp(-delta * 3.2));
    group.current.rotation.z = float ? Math.sin(clock.elapsedTime * 0.8) * 0.015 : 0;
    eye.set(group.current.position.x * 0.6, view.height, view.distance);
    camera.position.lerp(eye, 1 - Math.exp(-delta * 2.2));
    camera.lookAt(camera.position.x, 1, 0);
    if (group.current.position.distanceTo(target) > 0.002 || camera.position.distanceTo(eye) > 0.002) invalidate();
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

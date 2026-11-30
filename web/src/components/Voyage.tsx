import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, ChromaticAberration, EffectComposer, Noise, Scanline, Vignette } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { memo, MutableRefObject, useMemo, useRef } from "react";
import * as THREE from "three";
import { poseAt, QUALITY, REPAIR, STATIONS } from "../lib/voyage";

// The landing page scene: a boat travelling down a stream past the seven stations. It has no
// state of its own. Every frame it reads the scroll-driven time from `time`, eases toward it once,
// and computes every transform from the timeline, so nothing chases anything and nothing snaps.

const TEAL = new THREE.Color("#79c7c7");
const HEAT = new THREE.Color("#2bff5e");
const FAIL = new THREE.Color("#ff5470");
const PAPER = new THREE.Color("#eef4f4");
const WATER_Y = 0;
const HALF_WIDTH = 1.35; // half the stream's width
const RAIL_Y = 2.6; // height of the repair ring rail
const RING = 1.15; // repair ring radius
const LIFT = 1.35; // how high the crane lifts the boat
const FRINGE = new THREE.Vector2(0.0011, 0.0007);

// a gently winding stream with a lead-in and lead-out past the first and last stations
const POINTS = Array.from({ length: STATIONS + 2 }, (_, k) => {
  const i = k - 1;
  return new THREE.Vector3((i - 3) * 3.4, WATER_Y, Math.sin(i * 1.1) * 0.9);
});
const CURVE = new THREE.CatmullRomCurve3(POINTS, false, "centripetal");
const tAt = (s: number) => (s + 1) / (STATIONS + 1); // station s sits on control point s + 1
const side = (tangent: THREE.Vector3) => new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();

// the boat: a side profile with a raked bow, extruded to its beam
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

interface Props {
  time: MutableRefObject<number>; // target timeline time, written by the page's scroll handler
  trials: boolean[]; // pass/fail of each graded test, for the quality lab tiles
  onStage: (stage: number) => void;
  compact?: boolean; // a short strip (the run workspace): ride closer and keep the boat centred
}

export const Voyage = memo(function Voyage({ time, trials, onStage, compact = false }: Props) {
  return (
    <div className="h-full w-full" aria-hidden>
      <Canvas dpr={[1, 1.5]} camera={{ position: [-10, 9, 14], fov: 42 }}>
        <Scene time={time} trials={trials} onStage={onStage} compact={compact} />
        <EffectComposer>
          <Bloom luminanceThreshold={1} mipmapBlur intensity={0.85} radius={0.55} />
          <ChromaticAberration offset={FRINGE} radialModulation modulationOffset={0.35} />
          <Scanline density={1.6} opacity={0.1} blendFunction={BlendFunction.MULTIPLY} />
          <Noise opacity={0.05} premultiply blendFunction={BlendFunction.ADD} />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      </Canvas>
    </div>
  );
});

function Scene({ time, trials, onStage, compact = false }: Props) {
  const boat = useRef<THREE.Group>(null);
  const cradle = useRef<THREE.Group>(null);
  const cables = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshStandardMaterial>(null);
  const torch = useRef<THREE.PointLight>(null);
  // one material per station, shared by its posts and beam, so the whole frame glows together
  const stationMats = useMemo(() => Array.from({ length: STATIONS }, () => new THREE.MeshStandardMaterial({ color: TEAL, toneMapped: false })), []);
  const tiles = useRef<(THREE.Mesh | null)[]>([]);
  const water = useMemo(waterMaterial, []);
  const hull = useMemo(hullGeometry, []);
  const geo = useMemo(() => {
    const stations = Array.from({ length: STATIONS }, (_, i) => {
      const t = tAt(i);
      const at = CURVE.getPoint(t);
      const tangent = CURVE.getTangent(t);
      return { at, tangent, n: side(tangent), yaw: Math.atan2(-tangent.z, tangent.x) };
    });
    const rp = stations[REPAIR];
    return { stations, ringCenter: rp.at.clone().addScaledVector(rp.n, RING), ribbon: ribbon() };
  }, []);

  // the eased time and everything derived from it; refs, so a frame never re-renders React
  const live = useRef({ T: 0, stage: -1, yaw: 0, prevX: 0 });
  const tmp = useMemo(() => ({ pos: new THREE.Vector3(), dir: new THREE.Vector3(), eye: new THREE.Vector3(), look: new THREE.Vector3(), lookAt: new THREE.Vector3(1e9, 0, 0) }), []);

  useFrame(({ camera, clock, size }, delta) => {
    const dt = Math.min(delta, 0.05); // a long frame (tab switch) must not fling the boat
    const L = live.current;
    L.T = THREE.MathUtils.damp(L.T, time.current, 4, dt); // exponential: approaches, never overshoots
    const pose = poseAt(L.T);
    const t = clock.elapsedTime;
    water.uniforms.time.value = t;

    if (pose.stage !== L.stage) { L.stage = pose.stage; onStage(pose.stage); }

    // where the boat is: on the stream, or carried around the repair ring by the crane
    const st = geo.stations[REPAIR];
    if (pose.loop > 0 && pose.loop < 1) {
      const a = pose.loop * Math.PI * 2;
      tmp.pos.copy(geo.ringCenter).addScaledVector(st.n, -Math.cos(a) * RING).addScaledVector(st.tangent, Math.sin(a) * RING);
      tmp.dir.copy(st.n).multiplyScalar(Math.sin(a)).addScaledVector(st.tangent, Math.cos(a));
    } else {
      const u = tAt(pose.s);
      tmp.pos.copy(CURVE.getPoint(u));
      tmp.dir.copy(CURVE.getTangent(u));
    }
    const afloat = 1 - pose.lift;
    tmp.pos.y = WATER_Y + 0.1 + pose.lift * LIFT + afloat * Math.sin(t * 1.3) * 0.035;

    // heading follows the stream (or the ring); turn rate banks the hull a touch, like a real boat
    const yaw = Math.atan2(-tmp.dir.z, tmp.dir.x);
    const turn = Math.atan2(Math.sin(yaw - L.yaw), Math.cos(yaw - L.yaw));
    L.yaw += turn;
    const g = boat.current;
    if (g) {
      g.position.copy(tmp.pos);
      g.rotation.set(
        afloat * Math.sin(t * 0.9) * 0.035 - THREE.MathUtils.clamp(turn / Math.max(dt, 1e-3), -2, 2) * 0.012,
        L.yaw,
        afloat * Math.sin(t * 1.1 + 1) * 0.02 + pose.lift * Math.sin(t * 2.1) * 0.008,
        "YXZ",
      );
    }

    // the crane: the cradle is parked at the rail above the station until it engages, then it
    // carries the boat; the cables always run from the rail straight down to the cradle
    const carrying = pose.cradle > 0;
    const parkY = RAIL_Y - 0.25;
    const cradleY = THREE.MathUtils.lerp(parkY, tmp.pos.y - 0.06, pose.cradle);
    if (cradle.current) {
      cradle.current.position.set(carrying ? tmp.pos.x : st.at.x, cradleY, carrying ? tmp.pos.z : st.at.z);
      cradle.current.rotation.y = carrying ? L.yaw : st.yaw;
    }
    if (cables.current) {
      const length = Math.max(0.05, RAIL_Y - cradleY);
      cables.current.position.set(cradle.current!.position.x, RAIL_Y - length / 2, cradle.current!.position.z);
      cables.current.rotation.y = cradle.current!.rotation.y;
      cables.current.scale.set(1, length, 1);
    }
    if (torch.current) {
      torch.current.position.copy(tmp.pos).setY(tmp.pos.y + 0.6);
      torch.current.intensity = pose.heat * 6;
    }

    // a station glows as the boat nears it: one continuous falloff, so nothing ever flips on and off
    stationMats.forEach((m, i) => {
      const near = Math.max(0, 1 - Math.abs(pose.s - i) / 0.6);
      const w = near * near * (3 - 2 * near);
      m.color.copy(TEAL).lerp(HEAT, w);
      m.emissive.copy(HEAT);
      m.emissiveIntensity = w * 2.2;
      if (i === REPAIR && ring.current) {
        ring.current.color.copy(TEAL).lerp(HEAT, Math.max(w, pose.heat));
        ring.current.emissiveIntensity = 0.15 + Math.max(w * 2.2, pose.heat * 2.6);
      }
    });

    // quality lab: one tile per graded test, laid while the boat is there
    const laid = Math.min(1, Math.max(0, pose.s - (QUALITY - 0.6)) / 0.9);
    tiles.current.forEach((m, i) => {
      if (!m) return;
      const target = i < Math.round(laid * trials.length) ? 1 : 0;
      m.scale.setScalar(THREE.MathUtils.damp(m.scale.x, target, 9, dt) || 0.0001);
    });

    // camera: rides alongside, pulls back and up for the crane, starts high and far for the title
    const arrival = 1 - Math.min(1, L.T / 0.5);
    const wide = size.width >= 1024 && !compact;
    const lead = compact ? 0.6 : wide ? 2.6 : 0.6; // desktop landing: frame the boat left of the side panel
    const crane = pose.cradle;
    if (compact) tmp.eye.set(tmp.pos.x - 0.6 - arrival * 6, 4.4 + crane * 1.3 + arrival * 3.5, tmp.pos.z + 7.6 + crane * 1.5 + arrival * 4);
    else tmp.eye.set(tmp.pos.x - 0.6 + arrival * -6, 6.2 + crane * 1.4 + arrival * 3.5, tmp.pos.z + 11 + crane * 1.8 + arrival * 4);
    camera.position.lerp(tmp.eye, 1 - Math.exp(-dt * 2.2));
    // phones: the panel covers the lower screen, so aim below the boat to lift it into the upper half
    tmp.look.set(tmp.pos.x + lead, 0.5 + pose.lift * 0.8 - (wide || compact ? 0 : 1.8), tmp.pos.z);
    if (tmp.lookAt.x > 1e8) tmp.lookAt.copy(tmp.look);
    tmp.lookAt.lerp(tmp.look, 1 - Math.exp(-dt * 3));
    camera.lookAt(tmp.lookAt);
  });

  const q = geo.stations[QUALITY];
  return (
    <>
      <color attach="background" args={["#030405"]} />
      <fog attach="fog" args={["#030405", 11, 30]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 8, 6]} intensity={1.15} color="#e6f4f4" />
      <directionalLight position={[-6, 5, -8]} intensity={1.1} color="#79c7c7" />
      <gridHelper args={[80, 80, "#79c7c7", "#1e3a3c"]} position={[0, -0.02, 0]} />
      <mesh geometry={geo.ribbon} material={water} />

      {geo.stations.map((s, i) => i === REPAIR ? null : (
        <group key={i} position={s.at} rotation={[0, s.yaw, 0]}>
          {[-HALF_WIDTH - 0.1, HALF_WIDTH + 0.1].map((z) => (
            <mesh key={z} position={[0, 1.1, z]} material={stationMats[i]}>
              <boxGeometry args={[0.16, 2.2, 0.16]} />
            </mesh>
          ))}
          <mesh position={[0, 2.25, 0]} material={stationMats[i]}>
            <boxGeometry args={[0.18, 0.16, HALF_WIDTH * 2 + 0.4]} />
          </mesh>
        </group>
      ))}

      {/* the repair crane: a ring rail on three legs, a cradle on cables */}
      <group position={[geo.ringCenter.x, RAIL_Y, geo.ringCenter.z]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[RING, 0.05, 10, 72]} />
          <meshStandardMaterial ref={ring} color="#79c7c7" emissive={HEAT} emissiveIntensity={0.15} toneMapped={false} />
        </mesh>
        {[0, 1, 2].map((k) => {
          const a = (k / 3) * Math.PI * 2 + Math.PI / 6;
          return (
            <mesh key={k} position={[Math.cos(a) * (RING + 0.35), -RAIL_Y / 2, Math.sin(a) * (RING + 0.35)]}>
              <boxGeometry args={[0.1, RAIL_Y, 0.1]} />
              <meshStandardMaterial color="#404a4c" />
            </mesh>
          );
        })}
      </group>
      <group ref={cradle}>
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[1.9, 0.08, 1.0]} />
          <meshStandardMaterial color="#8b9a9c" metalness={0.4} roughness={0.5} />
        </mesh>
      </group>
      <group ref={cables}>
        {[-0.8, 0.8].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.03, 1, 0.03]} />
            <meshStandardMaterial color="#b8c6c8" />
          </mesh>
        ))}
      </group>
      <pointLight ref={torch} color="#2bff5e" intensity={0} distance={4} />

      {/* the boat */}
      <group ref={boat}>
        <mesh geometry={hull}>
          <meshStandardMaterial color={PAPER} metalness={0.3} roughness={0.55} />
        </mesh>
        <mesh position={[-0.35, 0.8, 0]}>
          <boxGeometry args={[0.6, 0.5, 0.55]} />
          <meshStandardMaterial color={PAPER} metalness={0.3} roughness={0.55} />
        </mesh>
      </group>

      {/* quality lab tiles on the bank */}
      <group position={q.at.clone().addScaledVector(q.n, HALF_WIDTH + 0.6)} rotation={[0, q.yaw, 0]}>
        {trials.map((passed, i) => (
          <mesh key={i} ref={(m) => { tiles.current[i] = m; }} scale={0.0001}
            position={[(i % 12) * 0.2 - 1.1, 0.05, Math.floor(i / 12) * 0.2]}>
            <boxGeometry args={[0.15, 0.06, 0.15]} />
            <meshStandardMaterial color={passed ? TEAL : FAIL} />
          </mesh>
        ))}
      </group>
    </>
  );
}

// the stream's surface: a ribbon along the curve, uv.x running downstream in metres
function ribbon(): THREE.BufferGeometry {
  const samples = 240;
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  let run = 0;
  let last = CURVE.getPoint(0);
  for (let k = 0; k <= samples; k++) {
    const t = k / samples;
    const p = CURVE.getPoint(t);
    run += p.distanceTo(last);
    last = p;
    const n = side(CURVE.getTangent(t));
    for (const sign of [-1, 1]) {
      positions.push(p.x + n.x * HALF_WIDTH * sign, WATER_Y, p.z + n.z * HALF_WIDTH * sign);
      uvs.push(run, sign < 0 ? 0 : 1);
    }
    if (k > 0) {
      const a = (k - 1) * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// streaks drift downstream in staggered lanes, brighter near the banks: the water visibly flows
function waterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform float time; varying vec2 vUv;
      float hash(float n){ return fract(sin(n * 91.7) * 43758.5453); }
      void main(){
        float lane = floor(vUv.y * 7.0);
        float flow = fract(vUv.x * 0.45 - time * 0.32 + hash(lane));
        float streak = smoothstep(0.0, 0.05, flow) * smoothstep(0.22, 0.05, flow);
        float bank = smoothstep(0.36, 0.5, abs(vUv.y - 0.5));
        float ripple = 0.5 + 0.5 * sin(vUv.x * 2.6 - time * 1.6 + vUv.y * 9.0);
        vec3 deep = vec3(0.015, 0.05, 0.06);
        vec3 teal = vec3(0.47, 0.78, 0.78);
        vec3 c = deep + teal * (streak * 0.22 * (0.55 + 0.45 * ripple) + bank * 0.28 + ripple * 0.025);
        gl_FragColor = vec4(c, 0.9);
      }`,
  });
}

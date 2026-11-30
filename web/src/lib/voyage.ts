// The landing page's one timeline. Scroll position maps to a time T; everything on screen
// (the boat, the repair mechanism, the glow, the panel) is a pure function of T, so scrolling
// back simply runs it in reverse, and buttons only ever move T by scrolling the page.

export const STATIONS = 7;
export const REPAIR = 5; // the repair loop station
export const QUALITY = 4;

type Kind = "dwell" | "travel" | "engage" | "lift" | "loop" | "lower" | "release";
interface Segment { kind: Kind; len: number; from: number; to: number; start: number }

export interface Pose {
  s: number; // position along the stream, in stations (0..6)
  lift: number; // 0 floating, 1 fully lifted by the repair crane
  loop: number; // 0..1 around the repair ring
  cradle: number; // 0 parked at the rail, 1 down at the boat
  heat: number; // 0..1 repair glow
  stage: number; // the stage the panel describes
}

// smootherstep: zero velocity and acceleration at both ends, so every leg eases in and out
export const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

function build(): Segment[] {
  const out: Omit<Segment, "start">[] = [];
  for (let i = 0; i < STATIONS; i++) {
    if (i === REPAIR) {
      out.push({ kind: "engage", len: 0.35, from: i, to: i }, { kind: "lift", len: 0.55, from: i, to: i },
        { kind: "loop", len: 1.3, from: i, to: i }, { kind: "lower", len: 0.55, from: i, to: i },
        { kind: "release", len: 0.35, from: i, to: i });
    } else {
      out.push({ kind: "dwell", len: i === STATIONS - 1 ? 0.8 : 0.5, from: i, to: i });
    }
    if (i < STATIONS - 1) out.push({ kind: "travel", len: i + 1 === REPAIR ? 1.0 : 0.85, from: i, to: i + 1 });
  }
  let start = 0;
  return out.map((s) => { const seg = { ...s, start }; start += s.len; return seg; });
}

export const SEGMENTS = build();
export const TOTAL = SEGMENTS.reduce((sum, s) => sum + s.len, 0);

export function poseAt(T: number): Pose {
  const t = Math.min(TOTAL, Math.max(0, T));
  const seg = SEGMENTS.find((s) => t <= s.start + s.len) ?? SEGMENTS[SEGMENTS.length - 1];
  const k = ease((t - seg.start) / seg.len);
  const pose: Pose = { s: seg.from, lift: 0, loop: 0, cradle: 0, heat: 0, stage: seg.from };
  switch (seg.kind) {
    case "travel":
      pose.s = seg.from + (seg.to - seg.from) * k;
      pose.stage = (t - seg.start) / seg.len < 0.5 ? seg.from : seg.to;
      break;
    case "engage": pose.cradle = k; break;
    case "lift": pose.cradle = 1; pose.lift = k; break;
    case "loop":
      pose.cradle = 1; pose.lift = 1; pose.loop = k;
      pose.heat = Math.sin(Math.PI * Math.min(1, (t - seg.start) / seg.len));
      break;
    case "lower": pose.cradle = 1; pose.lift = 1 - k; break;
    case "release": pose.cradle = 1 - k; break;
  }
  return pose;
}

// where each stage's button takes you: the middle of its dwell, or mid-repair for the repair loop
export const ANCHORS = Array.from({ length: STATIONS }, (_, i) => {
  const seg = SEGMENTS.find((s) => s.from === i && (s.kind === "dwell" || (i === REPAIR && s.kind === "loop")))!;
  return seg.start + seg.len / 2;
});

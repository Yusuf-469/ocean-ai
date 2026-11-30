// Self-check for the landing timeline: no jumps anywhere, reversible, anchors on the right stage.
// Run: npm run check (bundles src/lib/voyage.ts with Vite's esbuild, then asserts).
import { build } from "esbuild";
import assert from "node:assert/strict";

const out = await build({ entryPoints: ["src/lib/voyage.ts"], bundle: true, format: "esm", write: false });
const v = await import("data:text/javascript;base64," + Buffer.from(out.outputFiles[0].text).toString("base64"));

const step = v.TOTAL / 20000;
let prev = v.poseAt(0);
let maxJump = 0;
for (let T = step; T <= v.TOTAL; T += step) {
  const p = v.poseAt(T);
  for (const key of ["s", "lift", "cradle", "heat"]) maxJump = Math.max(maxJump, Math.abs(p[key] - prev[key]));
  const turn = Math.abs(p.loop - prev.loop); // loop is a fraction of a full turn: 1 and 0 are the same place
  maxJump = Math.max(maxJump, Math.min(turn, 1 - turn));
  // the boat is never lifted without the cradle under it
  assert.ok(p.lift === 0 || p.cradle === 1, `lifted without cradle at T=${T}`);
  prev = p;
}
assert.ok(maxJump < 0.01, `largest change between neighbouring frames is ${maxJump}, expected a smooth curve`);

assert.deepEqual(v.poseAt(0), { s: 0, lift: 0, loop: 0, cradle: 0, heat: 0, stage: 0 });
assert.equal(v.poseAt(v.TOTAL).s, v.STATIONS - 1);
v.ANCHORS.forEach((T, i) => assert.equal(v.poseAt(T).stage, i, `anchor ${i} lands on stage ${v.poseAt(T).stage}`));
assert.ok(v.poseAt(v.ANCHORS[v.REPAIR]).lift === 1, "the repair anchor shows the boat lifted");
assert.deepEqual(v.poseAt(3.21), v.poseAt(3.21), "pure: same T, same pose");
console.log(`voyage ok: ${v.SEGMENTS.length} segments, total ${v.TOTAL.toFixed(2)}, max step ${maxJump.toFixed(5)}`);

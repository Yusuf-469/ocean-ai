import { BarChart3, FastForward, FileCheck2 } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { Inspector } from "../components/Inspector";
import { LiveLog } from "../components/LiveLog";
import { StageRail } from "../components/StageRail";
import { api, Stage, STAGES } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { runTitle } from "../lib/morph";
import { useForgeLine3D } from "../lib/useForgeLine3D";
import { useRunEvents } from "../lib/useRunEvents";
import { ANCHORS, REPAIR, SEGMENTS, TOTAL } from "../lib/voyage";

// three.js is only downloaded where the 3D line is actually shown
const Voyage = lazy(() => import("../components/Voyage").then((m) => ({ default: m.Voyage })));
const noop = () => {};
const CRANE_FROM = SEGMENTS.find((s) => s.from === REPAIR && s.kind === "engage")!.start;
const LOOP = SEGMENTS.find((s) => s.from === REPAIR && s.kind === "loop")!;
const CRANE_RATE = 0.3; // timeline units per second while the repair loop runs: a slow, steady lift and circuit

export function Workspace() {
  const { id = "" } = useParams();
  const run = useAsync(() => api.run(id), [id]);
  const live = useRunEvents(id);
  const [selected, setSelected] = useState<Stage | null>(null);
  const shown = selected ?? live.current ?? "intake"; // follow the active stage until someone picks one
  const running = Object.values(live.stages).includes("running") && !live.completed && !live.failure;
  const show3D = useForgeLine3D();
  // the landing page's voyage, driven by the run instead of the scroll: the boat sails to the stage
  // that is running, the crane lifts it while the repair loop runs, and it docks at the end
  const voyage = useRef(0);
  const at = STAGES.findIndex((s) => s.id === live.current);
  useEffect(() => {
    if (live.completed || at !== REPAIR) { voyage.current = live.completed ? TOTAL : at < 0 ? 0 : ANCHORS[at]; return; }
    // repairing: lift the boat and carry it round the ring at a steady pace, holding at the end of the circuit
    voyage.current = Math.max(voyage.current, CRANE_FROM);
    let frame = 0, last = performance.now();
    const tick = (now: number) => {
      voyage.current = Math.min(LOOP.start + LOOP.len, voyage.current + ((now - last) / 1000) * CRANE_RATE);
      last = now; frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [at, live.completed]);
  const trials = useMemo(() => live.tiles.map((t) => !!t.passed), [live.tiles]);
  const arrivedWith = (useLocation().state as { name?: string } | null)?.name; // from the Yard row, so the morph lands on the name

  return (
    <div className="flex h-[calc(100vh-56px)] flex-col">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-seam px-4 py-3 lg:px-6">
        <div className="min-w-0 flex-1">
          <h1 className="w-fit max-w-full truncate font-display text-[28px] font-semibold leading-8" style={{ viewTransitionName: runTitle(id) }}>{run.data?.name ?? arrivedWith ?? id}</h1>
          <p className="truncate text-[13px] text-paper-dim">{run.data?.brief}</p>
        </div>
        {live.replaying ? (
          <p className="text-[13px] text-heat" aria-live="polite">Replaying the recorded run</p>
        ) : <ConnectionNote connection={live.connection} running={running} />}
        {(live.completed || live.replaying) && (
          <div className="flex flex-wrap gap-2">
            {live.replaying && (
              <button type="button" onClick={live.skip} className="inline-flex min-h-[44px] items-center gap-2 rounded-chip border border-seam px-3 text-[14px] hover:border-paper">
                <FastForward size={16} aria-hidden /> Skip to result
              </button>
            )}
            <Link to={`/runs/${id}/quality`} className="inline-flex min-h-[44px] items-center gap-2 rounded-chip border border-seam px-3 text-[14px] hover:border-paper"><BarChart3 size={16} aria-hidden /> Quality lab</Link>
            <Link to={`/runs/${id}/release`} className="inline-flex min-h-[44px] items-center gap-2 rounded-chip bg-paper px-3 text-[14px] font-medium text-hull"><FileCheck2 size={16} aria-hidden /> Release certificate</Link>
          </div>
        )}
      </div>

      {live.failure && (
        <p role="alert" className="border-b border-oxide/40 bg-oxide/10 px-6 py-2 text-[14px] text-oxide">
          {live.failure.stage} failed: {live.failure.error} {live.failure.hint}
        </p>
      )}

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[230px_1fr_400px]">
        <div className="border-b border-seam p-2 lg:border-b-0 lg:border-r">
          <StageRail stages={live.stages} selected={shown} onSelect={setSelected} tiles={live.tiles} />
        </div>
        <div className="blueprint-grid spotlight flex min-h-[320px] flex-col" onPointerMove={spotlight} onPointerLeave={spotlight}>
          {show3D && (
            <div className="relative h-[300px] shrink-0 border-b border-seam">
              <Suspense fallback={null}>
<Voyage key={id} time={voyage} trials={trials} onStage={noop} compact />
              </Suspense>
              {live.stages.repair_loop === "running" && live.latestIteration > 0 && (
                <p className="absolute left-3 top-2 text-[12px] uppercase tracking-[0.2em] text-heat">Repair iteration {live.latestIteration}</p>
              )}
            </div>
          )}
          <LiveLog events={live.events} live={running} />
        </div>
        <div className="flex min-h-0 flex-col border-t border-seam bg-bulkhead lg:border-l lg:border-t-0">
          <Inspector runId={id} stage={shown} state={live.stages[shown]} questions={live.questions} tiles={live.tiles} />
        </div>
      </div>

      {live.waitingForAnswers && run.data?.mode === "interactive" && <QuestionsDialog runId={id} questions={live.questions} />}
      {live.checkpoint && <ApproveDialog runId={id} />}
    </div>
  );
}

// The grid brightens around the pointer (CSS mask; the effect itself is off for touch and reduced motion).
function spotlight(e: React.PointerEvent<HTMLDivElement>) {
  const box = e.currentTarget.getBoundingClientRect();
  const away = e.type === "pointerleave";
  e.currentTarget.style.setProperty("--mx", away ? "-999px" : `${e.clientX - box.left}px`);
  e.currentTarget.style.setProperty("--my", away ? "-999px" : `${e.clientY - box.top}px`);
}

function ConnectionNote({ connection, running }: { connection: string; running: boolean }) {
  if (connection === "lost" && running) return <p className="text-[13px] text-oxide">Lost the connection to the server. Reload to reconnect.</p>;
  if (running) return <p className="text-[13px] text-heat">Running now</p>;
  return null;
}

function QuestionsDialog({ runId, questions }: { runId: string; questions: { id: string; text: string; why: string }[] }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  if (sent) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="q-title" className="fixed inset-0 z-40 flex items-center justify-center bg-hull/80 p-4">
      <form className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-dialog border border-seam bg-bulkhead p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          try { await api.answer(runId, answers); setSent(true); } catch (err) { setError(String(err)); }
        }}>
        <h2 id="q-title" className="font-display text-[28px] font-semibold leading-8">
          ForgeAI has {questions.length} question{questions.length === 1 ? "" : "s"} before it builds the agent
        </h2>
        <p className="mb-4 text-paper-dim">Skip any you don't know; ForgeAI will decide from the documents and say so in the report.</p>
        {questions.map((q, i) => (
          <label key={q.id} className="mb-4 block">
            <span className="block">{q.text}</span>
            <span className="block text-[13px] text-paper-dim">{q.why}</span>
            <input autoFocus={i === 0} value={answers[q.id] ?? ""} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
              className="mt-1 w-full rounded-chip border border-seam bg-hull px-3 py-2 focus:border-paper focus:outline-none" />
          </label>
        ))}
        {error && <p className="mb-2 text-oxide">{error}</p>}
        <button type="submit" className="min-h-[44px] rounded-chip bg-paper px-5 font-medium text-hull">Continue</button>
      </form>
    </div>
  );
}

function ApproveDialog({ runId }: { runId: string }) {
  const [done, setDone] = useState(false);
  if (done) return null;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="a-title" className="fixed inset-x-0 bottom-0 z-40 border-t border-seam bg-bulkhead p-4 lg:left-auto lg:right-6 lg:bottom-6 lg:max-w-[420px] lg:rounded-dialog lg:border">
      <h2 id="a-title" className="font-semibold">Approve the requirements?</h2>
      <p className="mb-3 text-[14px] text-paper-dim">Check the data readiness panel. The agent is built from these requirements once you approve.</p>
      <button type="button" onClick={async () => { await api.approve(runId); setDone(true); }}
        className="min-h-[44px] rounded-chip bg-paper px-4 font-medium text-hull">Approve and build</button>
    </div>
  );
}

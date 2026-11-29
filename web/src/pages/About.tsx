import { useMotionValueEvent, useScroll } from "framer-motion";
import { CheckCircle2, CircleDashed, XCircle } from "lucide-react";
import { lazy, ReactNode, Suspense, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, CaseResult, Stage, STAGES, StageState } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useForgeLine3D } from "../lib/useForgeLine3D";

const ForgeLine = lazy(() => import("../components/ForgeLine").then((m) => ({ default: m.ForgeLine })));

// The story is told with the committed demo runs: HR for readiness and trials, procurement
// for intake questions, tools and repair, because that is where each actually happened.
const STORY = "hr";
const REPAIRED = "procurement";

interface Readiness { topics: { topic: string; coverage: "supported" | "partial" | "unsupported"; note: string }[] }
interface Assumption { question: string; answer: string }
interface ToolDecision { tool: string; accepted: boolean; reason: string }
interface Scorecard {
  final: { holdout: { passed: number; total: number; ci95: [number, number] } };
  iterations: { iteration: number; patch: string | null; dev: string; holdout: string; accepted: boolean }[];
  stopped_because: string;
}

function loadStory() {
  return Promise.all([
    api.run(REPAIRED),
    api.artifact<{ assumptions: Assumption[] }>(REPAIRED, "requirements.json"),
    api.artifact<Readiness>(STORY, "data_readiness.json"),
    api.artifact<CaseResult[]>(STORY, "results_iter0.json"),
    api.artifact<ToolDecision[]>(REPAIRED, "tool_decisions.json"),
    api.artifact<Scorecard>(REPAIRED, "scorecard.json"),
  ]).then(([run, requirements, readiness, trials, tools, card]) => ({
    brief: run.brief,
    questions: requirements.assumptions,
    readiness, trials, tools, card,
  }));
}

// scroll progress -> where the hull is on the line, chapter by chapter
const STOPS: [number, number][] = [[0, -0.6], [1 / 6, 0], [2 / 6, 1], [3 / 6, 2], [4 / 6, 3.5], [5 / 6, 5], [1, 6]];
function focusAt(p: number): number {
  for (let i = 1; i < STOPS.length; i++) {
    const [p0, f0] = STOPS[i - 1];
    const [p1, f1] = STOPS[i];
    if (p <= p1) return f0 + ((f1 - f0) * (p - p0)) / (p1 - p0);
  }
  return 6;
}

export function About() {
  const story = useAsync(loadStory, []);
  const show3D = useForgeLine3D();
  const container = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: container, offset: ["start start", "end end"] });
  const [progress, setProgress] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", setProgress);

  const focus = focusAt(progress);
  const stages = useMemo(() => Object.fromEntries(STAGES.map((s, i) => [
    s.id, (i < focus - 0.5 ? "passed" : i <= focus + 0.5 && focus >= -0.5 ? "running" : "pending") as StageState,
  ])) as Record<Stage, StageState>, [focus]);
  const trials = story.data?.trials ?? [];
  const shown = Math.round(trials.length * Math.min(1, Math.max(0, (progress - 0.58) / 0.17)));
  const tiles = trials.slice(0, shown).map((r) => ({ key: r.case_id, passed: r.passed }));

  return (
    <div ref={container} className="relative">
      {show3D && (
        <div className="sticky top-14 h-[calc(100vh-56px)]">
          <Suspense fallback={null}><ForgeLine stages={stages} focus={focus} tiles={tiles} /></Suspense>
        </div>
      )}
      <div className={show3D ? "relative z-10 -mt-[calc(100vh-56px)]" : ""}>
        {story.error && <p role="alert" className="p-8 text-oxide">Couldn't load the demo runs: {story.error}</p>}
        <Chapter title="ForgeAI" display>
          <p>Give it a brief and a folder of documents. It builds the agent, tests it, repairs it and tells you the truth about it.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/new" className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Start a forge run</Link>
            <Link to={`/runs/${STORY}`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Watch a demo run</Link>
          </div>
        </Chapter>
        <Chapter title="Intake" lead="First it asks what it needs to know, at most five questions." source={REPAIRED}>
          {story.data && <>
            <blockquote className="border-l-2 border-seam pl-3 text-[14px] text-paper-dim">{story.data.brief}</blockquote>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14px]">
              {story.data.questions.slice(0, 3).map((q) => (
                <li key={q.question}>{q.question}<span className="block text-paper-dim">Decided from the documents: {q.answer}</span></li>
              ))}
            </ol>
          </>}
        </Chapter>
        <Chapter title="Data readiness" lead="It checks what your documents can actually answer before building anything." source={STORY}>
          <ul className="space-y-1 text-[14px]">
            {story.data?.readiness.topics.map((t) => <li key={t.topic} className="flex items-start gap-2"><Coverage of={t.coverage} /><span className={t.coverage === "unsupported" ? "line-through decoration-oxide" : ""}>{t.topic}</span></li>)}
          </ul>
        </Chapter>
        <Chapter title="Blueprint" lead="It writes the agent: prompt, retrieval, and only the tools the brief needs." source={REPAIRED}>
          <ul className="space-y-2 text-[14px]">
            {story.data?.tools.map((t) => (
              <li key={t.tool}>
                <span className={t.accepted ? "text-verified" : "text-paper-dim"}>{t.accepted ? "Attached" : "Not attached"}</span>{" "}
                <span className="font-mono text-[13px]">{t.tool}</span>
                <span className="block text-paper-dim">{t.reason}</span>
              </li>
            ))}
          </ul>
        </Chapter>
        <Chapter title="Trials" lead="It generates tests from your documents and grades the agent against them." source={STORY}>
          <div className="flex flex-wrap gap-[3px]" role="img" aria-label={`${trials.filter((r) => r.passed).length} of ${trials.length} tests passed before any repair`}>
            {trials.map((r) => <span key={r.case_id} title={`${r.case_id}: ${r.passed ? "passed" : "failed"}`} className={`h-3 w-3 rounded-[2px] ${r.passed ? "bg-verified" : "bg-oxide"}`} />)}
          </div>
          <p className="tabular mt-2 text-[14px]">{trials.filter((r) => r.passed).length} of {trials.length} tests passed before any repair</p>
        </Chapter>
        <Chapter title="Repair and release" lead="It fixes what failed, keeps only changes that help, and ships with an honest report." source={REPAIRED}>
          {story.data && <>
            <table className="tabular w-full text-left text-[14px]">
              <thead className="text-paper-dim"><tr><th className="font-normal">Iteration</th><th className="font-normal">Dev</th><th className="font-normal">Holdout</th><th className="font-normal">Result</th></tr></thead>
              <tbody>{story.data.card.iterations.map((it) => (
                <tr key={it.iteration} className="border-t border-seam">
                  <td className="py-1">{it.iteration}</td><td>{it.dev.split(" ")[0]}</td><td>{it.holdout.split(" ")[0]}</td>
                  <td>{it.iteration === 0 ? "Baseline" : it.accepted ? "Kept" : "Rolled back"}</td>
                </tr>))}
              </tbody>
            </table>
            <p className="mt-3 text-[14px]">Holdout {story.data.card.final.holdout.passed} of {story.data.card.final.holdout.total}, 95% interval {Math.round(story.data.card.final.holdout.ci95[0] * 100)}–{Math.round(story.data.card.final.holdout.ci95[1] * 100)}%.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/new" className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Start a forge run</Link>
              <Link to={`/runs/${REPAIRED}/release`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Read the certificate</Link>
            </div>
          </>}
        </Chapter>
      </div>
    </div>
  );
}

function Chapter({ title, lead, source, display, children }: { title: string; lead?: string; source?: string; display?: boolean; children: ReactNode }) {
  // full-height chapters only when the 3D line is behind them to scroll along; otherwise a compact stack
  const tall = useForgeLine3D();
  return (
    <section className={`flex items-center px-4 lg:px-12 ${tall ? "min-h-[calc(100vh-56px)] py-16" : "py-6"}`}>
      <div className="w-full max-w-[460px] rounded-panel border border-seam bg-hull/90 p-6">
        <h2 className={display ? "font-display text-[56px] font-semibold leading-[60px]" : "font-display text-[28px] font-semibold leading-8"}>{title}</h2>
        {lead && <p className="mb-4 mt-1">{lead}</p>}
        {children}
        {source && <p className="mt-4 text-[13px] text-paper-dim">From the {source} demo run.</p>}
      </div>
    </section>
  );
}

function Coverage({ of }: { of: "supported" | "partial" | "unsupported" }) {
  if (of === "supported") return <span className="flex shrink-0 items-center gap-1 text-verified"><CheckCircle2 size={14} aria-hidden /> Covered</span>;
  if (of === "partial") return <span className="flex shrink-0 items-center gap-1 text-paper-dim"><CircleDashed size={14} aria-hidden /> Partly</span>;
  return <span className="flex shrink-0 items-center gap-1 text-oxide"><XCircle size={14} aria-hidden /> Not covered</span>;
}

import gsap from "gsap";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, CircleDashed, Pause, Play, XCircle } from "lucide-react";
import { lazy, ReactNode, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Magnetic } from "../components/Magnetic";
import { api, CaseResult, CHAT_URL, Stage, STAGES, StageState } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useForgeLine3D } from "../lib/useForgeLine3D";

const ForgeLine = lazy(() => import("../components/ForgeLine").then((m) => ({ default: m.ForgeLine })));

// Every example on this page is read from the committed demo runs: HR for readiness and trials,
// procurement for intake, tools and repair, because that is where each actually happened.
const STORY = "hr";
const REPAIRED = "procurement";
const VIEW = { height: 6.2, distance: 10.5 };
const EASE = [0.2, 0.8, 0.2, 1] as const;

interface Readiness { topics: { topic: string; coverage: "supported" | "partial" | "unsupported"; note: string }[] }
interface Assumption { question: string; answer: string }
interface ToolDecision { tool: string; accepted: boolean; reason: string }
interface Scorecard {
  final: { holdout: { passed: number; total: number; ci95: [number, number] }; dev: { passed: number; total: number } };
  iterations: { iteration: number; patch: string | null; dev: string; holdout: string; accepted: boolean }[];
  cases: { total: number; dropped_during_generation: number };
}

function loadStory() {
  return Promise.all([
    api.run(REPAIRED),
    api.artifact<{ assumptions: Assumption[] }>(REPAIRED, "requirements.json"),
    api.artifact<Readiness>(STORY, "data_readiness.json"),
    api.artifact<CaseResult[]>(STORY, "results_iter0.json"),
    api.artifact<ToolDecision[]>(REPAIRED, "tool_decisions.json"),
    api.artifact<Scorecard>(REPAIRED, "scorecard.json"),
    api.artifact<Scorecard>(STORY, "scorecard.json"),
  ]).then(([run, requirements, readiness, trials, tools, card, storyCard]) => ({
    brief: run.brief, questions: requirements.assumptions, readiness, trials, tools, card, storyCard,
  }));
}
type Story = Awaited<ReturnType<typeof loadStory>>;

const STEPS: { title: string; lead: string; source: string }[] = [
  { title: "Intake", lead: "It reads the brief and asks what it needs to know, at most five questions. In auto mode it answers them from the documents and records each answer as an assumption.", source: REPAIRED },
  { title: "Data readiness", lead: "Before building anything, it checks which requested topics the documents can actually answer, and flags the ones they can't.", source: STORY },
  { title: "Blueprint", lead: "It writes the agent: system prompt, retrieval settings, and only the tools a requirement needs. A rule check can veto the model's choice.", source: REPAIRED },
  { title: "Test forge", lead: "It writes tests from the documents, checks every expected fact exists in its source, and sets a holdout aside that repairs never see.", source: STORY },
  { title: "Quality lab", lead: "It runs every test through the agent. A separate judge model grades each answer against its expected facts and sources.", source: STORY },
  { title: "Repair loop", lead: "It diagnoses the failures and tries one fix at a time. A fix is kept only if it measurably helps; otherwise it is rolled back.", source: REPAIRED },
  { title: "Ship", lead: "It ships the agent with a certificate: the holdout score with its 95% interval, and every remaining failure with its cause.", source: REPAIRED },
];

const CHECKS = [
  "Quotes behind every coverage claim are matched against their source text.",
  "Every expected fact in a test is checked to exist in its source document.",
  "A holdout set is never used to choose fixes, so the reported score can't be tuned.",
  "The judge is a separate, larger model, re-run on a sample to measure how consistent it is.",
  "Citations are checked against what was actually retrieved; invented ones are stripped.",
  "A 100% score triggers a warning that the tests may be too easy, not a celebration.",
];

export function About() {
  const story = useAsync(loadStory, []);
  const cinematic = useForgeLine3D(); // WebGL; otherwise the same page without the 3D line
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [build, setBuild] = useState(0);
  const hero = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // the slipway draws itself in from the grid while the title assembles
    const intro = { value: 0 };
    const tween = gsap.to(intro, { value: 1, duration: 1.8, ease: "power2.inOut", delay: 0.15, onUpdate: () => setBuild(intro.value) });
    const ctx = gsap.context(() => {
      gsap.from("[data-letter]", { yPercent: 115, rotateX: -75, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.06, delay: 0.35 });
    }, hero);
    return () => { tween.kill(); ctx.revert(); };
  }, []);

  // without the 3D line, the tour still steps through the stages on a timer
  useEffect(() => {
    if (cinematic || !playing) return;
    const timer = window.setInterval(() => setStep((s) => (s + 1) % STEPS.length), 4600);
    return () => window.clearInterval(timer);
  }, [cinematic, playing]);

  const pick = (i: number) => { setPlaying(false); setStep(i); };
  const stages = useMemo(() => Object.fromEntries(STAGES.map((s, i) => [
    s.id, (i === step ? "running" : "passed") as StageState,
  ])) as Record<Stage, StageState>, [step]);
  const trials = story.data?.trials ?? [];
  const tiles = useMemo(() => (step >= 4 ? trials.map((r) => ({ key: r.case_id, passed: r.passed })) : []), [step, trials]);

  return (
    <div>
      <section ref={hero} className="relative lg:h-[calc(100vh-56px)] lg:min-h-[620px]">
        {cinematic && (
          <div className="relative h-[46vh] min-h-[280px] lg:absolute lg:inset-0 lg:h-auto">
            <Suspense fallback={null}>
              <ForgeLine stages={stages} focus={step} tiles={tiles} build={build} view={VIEW} ambient tour={playing}
                onStation={setStep} onSelect={(s) => pick(STAGES.findIndex((x) => x.id === s))} labels={false} />
            </Suspense>
            <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-hull via-hull/40 to-transparent lg:block" />
          </div>
        )}
        <div className="pointer-events-none relative z-10 flex flex-col gap-6 px-4 py-6 lg:absolute lg:inset-0 lg:justify-between lg:px-12 lg:py-10">
          <div className="pointer-events-auto max-w-[520px]">
            <h1 aria-label="ForgeAI" className="whitespace-nowrap font-display text-[clamp(48px,7vw,84px)] font-extrabold leading-[0.95] [perspective:600px]">
              {"ForgeAI".split("").map((ch, i) => (
                <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom">
                  <span data-letter className="inline-block origin-bottom">{ch}</span>
                </span>
              ))}
            </h1>
            <p className="mt-3 max-w-[46ch]">Give it a brief and a folder of documents. It builds the agent, tests it, repairs it and tells you the truth about it.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnetic><Link to={`/runs/${REPAIRED}`} className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Watch a demo run</Link></Magnetic>
              <Link to="/new" className="inline-flex min-h-[44px] items-center rounded-chip border border-seam bg-hull/60 px-4 hover:border-paper">Start a forge run</Link>
              {CHAT_URL && <a href={CHAT_URL} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam bg-hull/60 px-4 hover:border-paper">Live chat</a>}
            </div>
          </div>
          <StepBar step={step} playing={playing} onPick={pick} onPlay={() => setPlaying((p) => !p)} />
        </div>
        <div className="relative z-10 px-4 pb-8 lg:pointer-events-none lg:absolute lg:inset-y-0 lg:right-12 lg:flex lg:w-[420px] lg:items-center lg:px-0 lg:pb-0">
          <div className="lg:pointer-events-auto lg:w-full">
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.45, ease: EASE }}>
                <Panel step={step} story={story.data} />
              </motion.div>
            </AnimatePresence>
            {story.error && <p role="alert" className="mt-3 text-oxide">Couldn't load the demo runs: {story.error}</p>}
          </div>
        </div>
      </section>

      <section className="px-4 py-16 lg:px-12">
        <motion.h2 initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-10%" }}
          transition={{ duration: 0.6, ease: EASE }} className="font-display text-[28px] font-semibold leading-8">
          What it checks about itself
        </motion.h2>
        <ul className="mt-6 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CHECKS.map((text, i) => (
            <motion.li key={text} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.6, delay: i * 0.07, ease: EASE }}
              className="rounded-panel border border-seam bg-bulkhead/85 p-4 text-[14px] backdrop-blur">
              <span className="mr-2 font-display text-verified">0{i + 1}</span>{text}
            </motion.li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to={`/runs/${REPAIRED}/release`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Read a release certificate</Link>
          <Link to="/yard" className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">See both demo runs</Link>
        </div>
      </section>
    </div>
  );
}

function StepBar({ step, playing, onPick, onPlay }: { step: number; playing: boolean; onPick: (i: number) => void; onPlay: () => void }) {
  return (
    <nav aria-label="Forge stages" className="pointer-events-auto flex items-stretch gap-2">
      <button type="button" onClick={onPlay} aria-label={playing ? "Pause the tour" : "Play the tour"}
        className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-chip border border-seam bg-hull/70 hover:border-paper">
        {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
      </button>
      <ol className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {STEPS.map((s, i) => (
          <li key={s.title} className="shrink-0 lg:flex-1">
            <button type="button" onClick={() => onPick(i)} aria-current={i === step ? "step" : undefined}
              className={`relative flex min-h-[44px] w-full items-center gap-2 overflow-hidden rounded-chip border px-3 text-left text-[13px] transition-colors duration-300 ${
                i === step ? "border-heat/70 bg-hull/80 text-paper" : "border-seam bg-hull/60 text-paper-dim hover:text-paper"}`}>
              <span className={`font-display ${i === step ? "text-heat" : ""}`}>{i + 1}</span>
              <span className="whitespace-nowrap">{s.title}</span>
              {i === step && <motion.span layoutId="step-glow" aria-hidden transition={{ duration: 0.5, ease: EASE }}
                className="absolute inset-x-0 bottom-0 h-[2px] bg-heat shadow-[0_0_8px_rgb(var(--heat))]" />}
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function Panel({ step, story }: { step: number; story?: Story }) {
  const s = STEPS[step];
  return (
    <article className="rounded-panel border border-seam bg-hull/85 p-5 backdrop-blur-md" aria-live="polite">
      <p className="text-[12px] uppercase tracking-[0.2em] text-paper-dim">Step {step + 1} of {STEPS.length}</p>
      <h2 className="mt-1 font-display text-[26px] font-semibold leading-8">{s.title}</h2>
      <p className="mt-2 text-[14px]">{s.lead}</p>
      {story && <div className="mt-4 text-[14px]">{example(step, story)}</div>}
      <p className="mt-4 text-[12px] text-paper-dim">Example from the {s.source} demo run.</p>
    </article>
  );
}

function example(step: number, story: Story): ReactNode {
  switch (step) {
    case 0:
      return (
        <ol className="list-decimal space-y-2 pl-5">
          {story.questions.slice(0, 2).map((q) => (
            <li key={q.question}>{q.question}<span className="block text-paper-dim">Decided from the documents: {q.answer}</span></li>
          ))}
        </ol>
      );
    case 1:
      return (
        <ul className="space-y-1">
          {story.readiness.topics.slice(0, 6).map((t) => (
            <li key={t.topic} className="flex items-start gap-2">
              <Coverage of={t.coverage} /><span className={t.coverage === "unsupported" ? "line-through decoration-oxide" : ""}>{t.topic}</span>
            </li>
          ))}
        </ul>
      );
    case 2:
      return (
        <ul className="space-y-2">
          {story.tools.map((t) => (
            <li key={t.tool}>
              <span className={t.accepted ? "text-verified" : "text-paper-dim"}>{t.accepted ? "Attached" : "Not attached"}</span>{" "}
              <span className="font-mono text-[13px]">{t.tool}</span>
            </li>
          ))}
        </ul>
      );
    case 3: {
      const dev = story.trials.filter((r) => r.split === "dev").length;
      return <p className="tabular">{story.storyCard.cases.total} tests: {dev} for development and {story.storyCard.cases.total - dev} held out. {story.storyCard.cases.dropped_during_generation} drafts were dropped during generation.</p>;
    }
    case 4: {
      const passed = story.trials.filter((r) => r.passed).length;
      return (
        <>
          <div className="flex flex-wrap gap-[3px]" role="img" aria-label={`${passed} of ${story.trials.length} tests passed before any repair`}>
            {story.trials.map((r, i) => (
              <motion.span key={r.case_id} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.025, duration: 0.3, ease: EASE }}
                className={`h-3 w-3 rounded-[2px] ${r.passed ? "bg-verified" : "bg-oxide"}`} />
            ))}
          </div>
          <p className="tabular mt-2">{passed} of {story.trials.length} passed before any repair.</p>
        </>
      );
    }
    case 5:
      return (
        <table className="tabular w-full text-left">
          <thead className="text-paper-dim"><tr><th className="font-normal">Round</th><th className="font-normal">Dev</th><th className="font-normal">Holdout</th><th className="font-normal">Result</th></tr></thead>
          <tbody>{story.card.iterations.map((it) => (
            <tr key={it.iteration} className="border-t border-seam">
              <td className="py-1">{it.iteration}</td><td>{it.dev.split(" ")[0]}</td><td>{it.holdout.split(" ")[0]}</td>
              <td>{it.iteration === 0 ? "Baseline" : it.accepted ? "Kept" : "Rolled back"}</td>
            </tr>))}
          </tbody>
        </table>
      );
    default: {
      const h = story.card.final.holdout;
      return (
        <>
          <p className="tabular">Holdout {h.passed} of {h.total}, 95% interval {Math.round(h.ci95[0] * 100)} to {Math.round(h.ci95[1] * 100)}%.</p>
          <Link to={`/runs/${REPAIRED}/release`} className="mt-3 inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Read the certificate</Link>
        </>
      );
    }
  }
}

function Coverage({ of }: { of: "supported" | "partial" | "unsupported" }) {
  if (of === "supported") return <span className="flex shrink-0 items-center gap-1 text-verified"><CheckCircle2 size={14} aria-hidden /> Covered</span>;
  if (of === "partial") return <span className="flex shrink-0 items-center gap-1 text-paper-dim"><CircleDashed size={14} aria-hidden /> Partly</span>;
  return <span className="flex shrink-0 items-center gap-1 text-oxide"><XCircle size={14} aria-hidden /> Not covered</span>;
}

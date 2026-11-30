import gsap from "gsap";
import Lenis from "lenis";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, XCircle } from "lucide-react";
import { lazy, ReactNode, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Magnetic } from "../components/Magnetic";
import { api, CaseResult, CHAT_URL } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useForgeLine3D } from "../lib/useForgeLine3D";
import { ANCHORS, ease, poseAt, TOTAL } from "../lib/voyage";

const Voyage = lazy(() => import("../components/Voyage").then((m) => ({ default: m.Voyage })));
const HEADER = 56; // the sticky site header the scene sits under
const SCROLL_PER_UNIT = 0.6; // viewport heights of scrolling per unit of timeline

// Every example on this page is read from the committed demo runs: HR for readiness and trials,
// procurement for intake, tools and repair, because that is where each actually happened.
const STORY = "hr";
const REPAIRED = "procurement";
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
  const cinematic = useForgeLine3D(); // WebGL; otherwise the same scroll story without the 3D scene
  const [step, setStep] = useState(0);
  const time = useRef(0); // the one timeline position; only scrolling writes it
  const track = useRef<HTMLElement>(null); // the tall section whose scroll is the timeline
  const heroText = useRef<HTMLDivElement>(null);
  const lenis = useRef<Lenis | null>(null);
  const followScroll = useRef(!cinematic); // without the scene, the panel follows the scroll directly
  followScroll.current = !cinematic;

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from("[data-letter]", { yPercent: 115, rotateX: -75, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.06, delay: 0.35 });
    }, heroText);
    return () => ctx.revert();
  }, []);

  // scroll -> timeline. One Lenis and one frame loop for the page; both are torn down when it unmounts.
  useEffect(() => {
    window.scrollTo(0, 0); // arriving from another page always starts the story at the beginning
    const smooth = new Lenis({ lerp: 0.1 }); // smooths the wheel; touch scrolling stays native
    lenis.current = smooth;
    let frame = 0;
    let shownStage = -1;
    const tick = (now: number) => {
      smooth.raf(now);
      const el = track.current;
      if (el) {
        const range = el.offsetHeight - (window.innerHeight - HEADER);
        const progress = range > 0 ? Math.min(1, Math.max(0, (HEADER - el.getBoundingClientRect().top) / range)) : 0;
        time.current = progress * TOTAL;
        const hero = heroText.current;
        if (hero) {
          const shown = 1 - Math.min(1, time.current / 0.45);
          hero.style.opacity = shown.toFixed(3);
          hero.style.transform = `translate3d(0, ${((1 - shown) * -28).toFixed(1)}px, 0)`;
          hero.style.visibility = shown < 0.01 ? "hidden" : "visible";
        }
        if (followScroll.current) {
          const stage = poseAt(time.current).stage;
          if (stage !== shownStage) { shownStage = stage; setStep(stage); }
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(frame); smooth.destroy(); lenis.current = null; };
  }, []);

  // buttons move the same timeline by scrolling to it: scroll and buttons can never disagree
  const goTo = useCallback((stage: number) => {
    const el = track.current;
    if (!el) return;
    const target = Math.min(ANCHORS.length - 1, Math.max(0, stage));
    const range = el.offsetHeight - (window.innerHeight - HEADER);
    const top = el.getBoundingClientRect().top + window.scrollY - HEADER + (ANCHORS[target] / TOTAL) * range;
    const distance = Math.abs(top - window.scrollY) / window.innerHeight;
    if (lenis.current) lenis.current.scrollTo(top, { duration: Math.min(2.6, 1 + distance * 0.22), easing: ease });
    else window.scrollTo({ top, behavior: "smooth" });
  }, []);

  const trials = useMemo(() => (story.data?.trials ?? []).map((r) => r.passed), [story.data]);
  return (
    <div>
      <section ref={track} className="relative" aria-label="How a forge run works"
        style={{ height: `calc(${(TOTAL * SCROLL_PER_UNIT * 100 + 100).toFixed(1)}vh - ${HEADER}px)` }}>
        <div className="sticky overflow-hidden" style={{ top: HEADER, height: `calc(100vh - ${HEADER}px)` }}>
          {cinematic && (
            <div className="absolute inset-0">
              <Suspense fallback={null}><Voyage time={time} trials={trials} onStage={setStep} /></Suspense>
            </div>
          )}
          <div aria-hidden className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-hull/90 via-hull/30 to-transparent lg:block" />

          <div ref={heroText} className="absolute left-4 right-4 top-6 z-10 max-w-[520px] lg:left-12 lg:top-10">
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
            <p className="mt-6 text-[12px] uppercase tracking-[0.25em] text-paper-dim">Scroll to follow a run</p>
          </div>

          <div className="absolute inset-x-4 bottom-[76px] z-10 max-h-[40%] overflow-y-auto lg:inset-x-auto lg:bottom-auto lg:right-12 lg:top-1/2 lg:max-h-[70%] lg:w-[420px] lg:-translate-y-1/2">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: EASE }}>
                <Panel step={step} story={story.data} />
              </motion.div>
            </AnimatePresence>
            {story.error && <p role="alert" className="mt-3 text-oxide">Couldn't load the demo runs: {story.error}</p>}
          </div>

          <div className="absolute inset-x-4 bottom-4 z-10 lg:inset-x-12 lg:bottom-8">
            <StepBar step={step} onPick={goTo} />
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

function StepBar({ step, onPick }: { step: number; onPick: (i: number) => void }) {
  const arrow = "flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-chip border border-seam bg-hull/80 hover:border-paper disabled:opacity-40 disabled:hover:border-seam";
  return (
    <nav aria-label="Forge stages" className="flex items-stretch gap-2">
      <button type="button" onClick={() => onPick(step - 1)} disabled={step === 0} aria-label="Previous stage" className={arrow}>
        <ChevronLeft size={18} aria-hidden />
      </button>
      <ol className="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        {STEPS.map((s, i) => (
          <li key={s.title} className="shrink-0 lg:flex-1">
            <button type="button" onClick={() => onPick(i)} aria-current={i === step ? "step" : undefined}
              className={`relative flex min-h-[44px] w-full items-center gap-2 overflow-hidden rounded-chip border px-3 text-left text-[13px] transition-colors duration-300 ${
                i === step ? "border-heat/70 bg-hull/85 text-paper" : "border-seam bg-hull/70 text-paper-dim hover:text-paper"}`}>
              <span className={`font-display ${i === step ? "text-heat" : ""}`}>{i + 1}</span>
              <span className="whitespace-nowrap">{s.title}</span>
              {i === step && <motion.span layoutId="step-glow" aria-hidden transition={{ duration: 0.5, ease: EASE }}
                className="absolute inset-x-0 bottom-0 h-[2px] bg-heat shadow-[0_0_8px_rgb(var(--heat))]" />}
            </button>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => onPick(step + 1)} disabled={step === STEPS.length - 1} aria-label="Next stage" className={arrow}>
        <ChevronRight size={18} aria-hidden />
      </button>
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

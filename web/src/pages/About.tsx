import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { CheckCircle2, CircleDashed, XCircle } from "lucide-react";
import { lazy, MutableRefObject, ReactNode, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Magnetic } from "../components/Magnetic";
import { api, CaseResult, Stage, STAGES, StageState } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { useForgeLine3D } from "../lib/useForgeLine3D";

gsap.registerPlugin(ScrollTrigger);
const ForgeLine = lazy(() => import("../components/ForgeLine").then((m) => ({ default: m.ForgeLine })));

// The story is told with the committed demo runs: HR for readiness and trials, procurement
// for intake questions, tools and repair, because that is where each actually happened.
const STORY = "hr";
const REPAIRED = "procurement";
const CHAPTERS = ["ForgeAI", "Intake", "Data readiness", "Blueprint", "Trials", "Repair and release"];
const HEADER = 56;

interface Readiness { topics: { topic: string; coverage: "supported" | "partial" | "unsupported"; note: string }[] }
interface Assumption { question: string; answer: string }
interface ToolDecision { tool: string; accepted: boolean; reason: string }
interface Scorecard {
  final: { holdout: { passed: number; total: number; ci95: [number, number] } };
  iterations: { iteration: number; patch: string | null; dev: string; holdout: string; accepted: boolean }[];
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
    brief: run.brief, questions: requirements.assumptions, readiness, trials, tools, card,
  }));
}

// scroll progress -> where the hull is: each chapter holds at its station for most of its
// scroll length (HOLD), then travels to the next one, so the text and the line stay in step
const CHAPTER_STATION = [-0.6, 0, 1, 2, 4, 5];
const HOLD = 0.65;
const STOPS: [number, number][] = [
  ...CHAPTER_STATION.flatMap((s, c): [number, number][] => [[c / 6, s], [(c + HOLD) / 6, s]]),
  [1, 6],
];
function focusAt(p: number): number {
  for (let i = 1; i < STOPS.length; i++) {
    const [p0, f0] = STOPS[i - 1];
    const [p1, f1] = STOPS[i];
    if (p <= p1) return f0 + ((f1 - f0) * (p - p0)) / (p1 - p0);
  }
  return 6;
}

type Sink = MutableRefObject<((p: number) => void) | null>;

export function About() {
  const story = useAsync(loadStory, []);
  const cinematic = useForgeLine3D(); // WebGL, >= 900px and motion allowed; otherwise a calm stacked page
  const root = useRef<HTMLDivElement>(null);
  const sink: Sink = useRef(null); // the backdrop's progress setter: scrolling re-renders it, never the chapters
  const lenis = useRef<Lenis | null>(null);

  useLayoutEffect(() => {
    if (!cinematic || !story.data || !root.current) return;
    const smooth = new Lenis({ lerp: 0.09 });
    lenis.current = smooth;
    smooth.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => smooth.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      gsap.from("[data-letter]", { yPercent: 115, rotateX: -75, opacity: 0, duration: 1, ease: "power4.out", stagger: 0.06, delay: 0.35 });
      gsap.utils.toArray<HTMLElement>("[data-chapter]").forEach((section, i) => {
        // hold each chapter on screen while the camera travels to the next station
        ScrollTrigger.create({ trigger: section, start: `top top+=${HEADER}`, end: "+=45%", pin: true });
        const card = section.querySelector("[data-card]");
        gsap.fromTo(card, { y: 36 }, { y: -36, ease: "none", scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: true } });
        if (i === 0) return; // the hero has its own letter-by-letter entrance
        gsap.from(section.querySelectorAll("[data-reveal]"), {
          clipPath: "inset(0 0 100% 0)", yPercent: 40, duration: 0.8, ease: "power3.out", stagger: 0.08,
          scrollTrigger: { trigger: section, start: "top 70%", toggleActions: "play none none reverse" },
        });
      });
      // after the pins: ScrollTrigger measures in creation order, and the pins add scroll length
      ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (s) => sink.current?.(s.progress) });
    }, root);
    ScrollTrigger.refresh();
    return () => { ctx.revert(); gsap.ticker.remove(tick); smooth.destroy(); lenis.current = null; };
  }, [cinematic, story.data]);

  const jump = (index: number) => {
    const target = root.current?.querySelectorAll<HTMLElement>("[data-chapter]")[index];
    if (target) lenis.current?.scrollTo(target, { offset: -HEADER });
  };

  const trials = story.data?.trials ?? [];
  return (
    <div ref={root} className="relative">
      {cinematic && <Backdrop sink={sink} trials={trials} onJump={jump} />}
      <div className={cinematic ? "relative z-10 -mt-[calc(100vh-56px)]" : ""}>
        {story.error && <p role="alert" className="p-8 text-oxide">Couldn't load the demo runs: {story.error}</p>}
        <Chapter tall={cinematic}>
          <h1 aria-label="ForgeAI" className="whitespace-nowrap font-display text-[clamp(48px,7vw,84px)] font-extrabold leading-[0.95] [perspective:600px]">
            {"ForgeAI".split("").map((ch, i) => (
              <span key={i} aria-hidden className="inline-block overflow-hidden align-bottom">
                <span data-letter className="inline-block origin-bottom">{ch}</span>
              </span>
            ))}
          </h1>
          <p className="mt-3">Give it a brief and a folder of documents. It builds the agent, tests it, repairs it and tells you the truth about it.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Magnetic><Link to="/new" className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Start a forge run</Link></Magnetic>
            <Link to={`/runs/${STORY}`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Watch a demo run</Link>
          </div>
        </Chapter>
        <Chapter tall={cinematic} title="Intake" lead="First it asks what it needs to know, at most five questions." source={REPAIRED}>
          {story.data && <>
            <blockquote data-reveal className="border-l-2 border-seam pl-3 text-[14px] text-paper-dim">{story.data.brief}</blockquote>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-[14px]">
              {story.data.questions.slice(0, 3).map((q) => (
                <li data-reveal key={q.question}>{q.question}<span className="block text-paper-dim">Decided from the documents: {q.answer}</span></li>
              ))}
            </ol>
          </>}
        </Chapter>
        <Chapter tall={cinematic} title="Data readiness" lead="It checks what your documents can actually answer before building anything." source={STORY}>
          <ul className="space-y-1 text-[14px]">
            {story.data?.readiness.topics.map((t) => (
              <li data-reveal key={t.topic} className="flex items-start gap-2">
                <Coverage of={t.coverage} /><span className={t.coverage === "unsupported" ? "line-through decoration-oxide" : ""}>{t.topic}</span>
              </li>))}
          </ul>
        </Chapter>
        <Chapter tall={cinematic} title="Blueprint" lead="It writes the agent: prompt, retrieval, and only the tools the brief needs." source={REPAIRED}>
          <ul className="space-y-2 text-[14px]">
            {story.data?.tools.map((t) => (
              <li data-reveal key={t.tool}>
                <span className={t.accepted ? "text-verified" : "text-paper-dim"}>{t.accepted ? "Attached" : "Not attached"}</span>{" "}
                <span className="font-mono text-[13px]">{t.tool}</span>
                <span className="block text-paper-dim">{t.reason}</span>
              </li>))}
          </ul>
        </Chapter>
        <Chapter tall={cinematic} title="Trials" lead="It generates tests from your documents and grades the agent against them." source={STORY}>
          <div data-reveal className="flex flex-wrap gap-[3px]" role="img" aria-label={`${trials.filter((r) => r.passed).length} of ${trials.length} tests passed before any repair`}>
            {trials.map((r) => <span key={r.case_id} title={`${r.case_id}: ${r.passed ? "passed" : "failed"}`} className={`h-3 w-3 rounded-[2px] ${r.passed ? "bg-verified" : "bg-oxide"}`} />)}
          </div>
          <p data-reveal className="tabular mt-2 text-[14px]">{trials.filter((r) => r.passed).length} of {trials.length} tests passed before any repair</p>
        </Chapter>
        <Chapter tall={cinematic} title="Repair and release" lead="It fixes what failed, keeps only changes that help, and ships with an honest report." source={REPAIRED}>
          {story.data && <>
            <table data-reveal className="tabular w-full text-left text-[14px]">
              <thead className="text-paper-dim"><tr><th className="font-normal">Iteration</th><th className="font-normal">Dev</th><th className="font-normal">Holdout</th><th className="font-normal">Result</th></tr></thead>
              <tbody>{story.data.card.iterations.map((it) => (
                <tr key={it.iteration} className="border-t border-seam">
                  <td className="py-1">{it.iteration}</td><td>{it.dev.split(" ")[0]}</td><td>{it.holdout.split(" ")[0]}</td>
                  <td>{it.iteration === 0 ? "Baseline" : it.accepted ? "Kept" : "Rolled back"}</td>
                </tr>))}
              </tbody>
            </table>
            <p data-reveal className="mt-3 text-[14px]">Holdout {story.data.card.final.holdout.passed} of {story.data.card.final.holdout.total}, 95% interval {Math.round(story.data.card.final.holdout.ci95[0] * 100)}–{Math.round(story.data.card.final.holdout.ci95[1] * 100)}%.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnetic><Link to="/new" className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Start a forge run</Link></Magnetic>
              <Link to={`/runs/${REPAIRED}/release`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4 hover:border-paper">Read the certificate</Link>
            </div>
          </>}
        </Chapter>
      </div>
    </div>
  );
}

// The pinned 3D line and the chapter progress line. Owns the scroll progress so only it re-renders on scroll.
function Backdrop({ sink, trials, onJump }: { sink: Sink; trials: CaseResult[]; onJump: (i: number) => void }) {
  const [progress, setProgress] = useState(0);
  const [build, setBuild] = useState(0);
  useEffect(() => {
    sink.current = setProgress;
    // the slipway draws itself in from the blueprint grid while the title assembles
    const intro = { value: 0 };
    const tween = gsap.to(intro, { value: 1, duration: 1.8, ease: "power2.inOut", delay: 0.15, onUpdate: () => setBuild(intro.value) });
    return () => { sink.current = null; tween.kill(); };
  }, [sink]);

  const focus = focusAt(progress);
  const stages = useMemo(() => Object.fromEntries(STAGES.map((s, i) => [
    s.id, (i < focus - 0.5 ? "passed" : i <= focus + 0.5 && focus >= -0.5 ? "running" : "pending") as StageState,
  ])) as Record<Stage, StageState>, [focus]);
  const trialsStart = 4 / 6; // the trials chapter: tiles fill in while the hull holds at the quality lab
  const shown = Math.round(trials.length * Math.min(1, Math.max(0, (progress - trialsStart) / (HOLD / 6))));
  const tiles = useMemo(() => trials.slice(0, shown).map((r) => ({ key: r.case_id, passed: r.passed })), [trials, shown]);
  const arrival = Math.min(1, progress * 6); // first chapter: high and far, then down onto the line
  const view = { height: 9 - 3.5 * arrival, distance: 15 - 6 * arrival };
  const current = Math.min(CHAPTERS.length - 1, Math.floor(progress * CHAPTERS.length));

  return (
    <>
      <div className="sticky top-14 h-[calc(100vh-56px)]">
        <Suspense fallback={null}><ForgeLine stages={stages} focus={focus} tiles={tiles} build={build} view={view} ambient /></Suspense>
      </div>
      <nav aria-label="Chapters" className="fixed right-3 top-1/2 z-20 -translate-y-1/2">
        <div className="relative flex flex-col items-center">
          <span aria-hidden className="absolute inset-y-[22px] left-1/2 w-px -translate-x-1/2 bg-seam" />
          <span aria-hidden className="absolute left-1/2 top-[22px] w-px -translate-x-1/2 origin-top bg-paper"
            style={{ height: "calc(100% - 44px)", transform: `translateX(-50%) scaleY(${progress})` }} />
          {CHAPTERS.map((name, i) => (
            <button key={name} type="button" onClick={() => onJump(i)} title={name} aria-label={`Go to ${name}`}
              aria-current={i === current ? "step" : undefined}
              className="group relative flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-paper">
              <span className={`h-2 w-2 rounded-full transition-transform duration-[120ms] group-hover:scale-150 ${i <= current ? "bg-paper" : "bg-seam"}`} />
            </button>
          ))}
        </div>
      </nav>
    </>
  );
}

function Chapter({ tall, title, lead, source, children }: { tall: boolean; title?: string; lead?: string; source?: string; children: ReactNode }) {
  return (
    <section data-chapter className={`flex items-center px-4 lg:px-12 ${tall ? "min-h-[calc(100vh-56px)] py-10" : "py-6"}`}>
      <div data-card className="w-full max-w-[460px] rounded-panel border border-seam bg-hull/90 p-6">
        {title && <h2 data-reveal className="font-display text-[28px] font-semibold leading-8">{title}</h2>}
        {lead && <p data-reveal className="mb-4 mt-1">{lead}</p>}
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

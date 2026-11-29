import { motion, useReducedMotion } from "framer-motion";
import { Download, Rocket } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Markdown } from "../components/Markdown";
import { Odometer } from "../components/Odometer";
import { api, CaseResult } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { Scramble } from "../components/Scramble";

// The honesty screen. Outstanding failures and conditions of use are always
// visible, never collapsed behind a toggle.
export function Release() {
  const { id = "" } = useParams();
  const reduce = useReducedMotion();
  const [showReport, setShowReport] = useState(false);
  const data = useAsync(async () => {
    const [card, agent, req, results, report] = await Promise.all([
      api.artifact<any>(id, "scorecard.json"),
      api.artifact<any>(id, "agent.json"),
      api.artifact<any>(id, "requirements.json"),
      api.artifact<CaseResult[]>(id, "results_final.json"),
      api.artifact<string>(id, "report.md"),
    ]);
    return { card, agent, req, results, report };
  }, [id]);

  if (data.loading) return <p className="p-8 text-paper-dim">Loading the certificate…</p>;
  if (!data.data) return <p className="p-8 text-paper-dim">The certificate is issued when the run ships. ({data.error})</p>;
  const { card, agent, req, results, report } = data.data;
  const h = card.final.holdout, d = card.final.dev;
  const failures = results.filter((r) => !r.passed);
  const perfect = h.total > 0 && h.passed === h.total;
  const issued = new Date(card.iterations.length ? Date.now() : Date.now()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 lg:px-6">
      <Link to={`/runs/${id}`} className="text-[13px] text-paper-dim hover:text-paper">← Back to the workspace</Link>
      <article className="relative mt-3 rounded-panel border border-seam bg-bulkhead p-6 sm:p-10">
        <Seal runId={id} reduce={!!reduce} />
        <header className="border-b-[3px] border-double border-seam pb-4 pr-24">
          <p className="text-[13px] text-paper-dim">ForgeAI release certificate</p>
          <h1 className="font-display text-[40px] font-semibold leading-[44px]"><Scramble text={agent.name} /></h1>
          <p className="text-paper-dim">Definition v{agent.version} · issued {issued} · run {id}</p>
        </header>

        <section className="grid gap-6 border-b border-seam py-6 sm:grid-cols-2">
          <div>
            <p className="text-[13px] text-paper-dim">Holdout result (never used for fixes)</p>
            <p className="font-display text-[48px] font-semibold leading-none"><Odometer value={`${h.total ? Math.round((100 * h.passed) / h.total) : 0}%`} /></p>
            <p className="tabular text-paper-dim">{h.passed} of {h.total} · 95% interval {Math.round(100 * h.ci95[0])}–{Math.round(100 * h.ci95[1])}%</p>
          </div>
          <dl className="grid grid-cols-[120px_1fr] gap-y-1 self-end text-[14px]">
            <dt className="text-paper-dim">Dev</dt><dd className="tabular">{d.passed}/{d.total}</dd>
            <dt className="text-paper-dim">Stopped because</dt><dd>{card.stopped_because}</dd>
            <dt className="text-paper-dim">Iterations</dt><dd className="tabular">{card.iterations.length - 1}</dd>
          </dl>
          {perfect && <p className="sm:col-span-2 rounded-chip border border-heat/50 p-3 text-heat">Every test passed. The test set may be too easy; review the cases before trusting this.</p>}
        </section>

        <section className="border-b border-seam py-6">
          <h2 className="mb-2 font-display text-[22px] font-semibold">Outstanding failures ({failures.length})</h2>
          {failures.length === 0 ? <p className="text-paper-dim">None in this test set.</p> : (
            <ul className="space-y-1.5 text-[14px]">
              {failures.map((f) => (
                <li key={f.case_id} className="grid grid-cols-[56px_80px_1fr] gap-3 sm:grid-cols-[56px_80px_130px_1fr]">
                  <span className="font-mono text-[13px]">{f.case_id}</span>
                  <span className="text-paper-dim">{f.split}</span>
                  <span className="hidden text-oxide sm:block">{f.category?.replace("_", " ")}</span>
                  <span>{f.reason}: <span className="text-paper-dim">{f.question}</span></span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="border-b border-seam py-6">
          <h2 className="mb-2 font-display text-[22px] font-semibold">Conditions of use</h2>
          <ul className="list-disc space-y-1 pl-5 text-[14px]">
            {req.unsupported_requests.map((t: string) => <li key={t}>Does not answer {t.toLowerCase()} (not in the documents)</li>)}
            {req.must_refuse.map((t: string) => <li key={t}>Declines: {t}</li>)}
            <li>Answers only from: {agent.knowledge.sources.join(", ")}</li>
            <li>Tools: {agent.tools.map((t: any) => t.name).join(", ") || "none"}</li>
          </ul>
        </section>

        <section className="py-6">
          <h2 className="mb-2 font-display text-[22px] font-semibold">Evidence</h2>
          <ul className="space-y-1 font-mono text-[12px] text-paper-dim">
            <li>model {agent.model.provider}/{agent.model.name} · judge {results.find((r) => r.judge?.model)?.judge.model ?? "n/a"}</li>
            {Object.entries(agent.provenance as Record<string, string>).map(([k, v]) => <li key={k}>{k} prompt {v}</li>)}
            <li>{card.usage.llm_calls} model calls · {card.usage.tokens_in + card.usage.tokens_out} tokens · {card.usage.seconds}s</li>
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <a href={api.downloadUrl(id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-chip border border-seam px-4 hover:border-paper"><Download size={16} aria-hidden /> Download artifacts</a>
          <Link to={`/chat/${id}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-chip bg-paper px-4 font-medium text-hull"><Rocket size={16} aria-hidden /> Launch agent</Link>
          <button type="button" onClick={() => setShowReport(!showReport)} className="min-h-[44px] px-2 text-paper-dim underline-offset-4 hover:underline">
            {showReport ? "Hide" : "Read"} the full report
          </button>
        </div>
      </article>
      {showReport && <div className="mt-6 rounded-panel border border-seam bg-bulkhead p-6"><Markdown text={report} /></div>}
    </div>
  );
}

function Seal({ runId, reduce }: { runId: string; reduce: boolean }) {
  return (
    <motion.svg viewBox="0 0 100 100" className="absolute right-6 top-6 h-20 w-20 text-paper-dim sm:right-10 sm:top-10" aria-hidden
      initial={reduce ? false : { scale: 1.15, rotate: -8, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ delay: 0.85, duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>  {/* after the 700ms odometer */}
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="0.75" strokeDasharray="2 3" />
      <defs><path id="ring" d="M50,50 m-32,0 a32,32 0 1,1 64,0 a32,32 0 1,1 -64,0" /></defs>
      <text className="fill-current text-[8px] tracking-[2px]"><textPath href="#ring">ISSUED · FORGEAI · {runId.slice(0, 15)}</textPath></text>
      <text x="50" y="55" textAnchor="middle" className="fill-current font-display text-[16px] font-semibold">Issued</text>
    </motion.svg>
  );
}

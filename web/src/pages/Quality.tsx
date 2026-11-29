import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Bars, IterationRow, ScoreChart } from "../components/Charts";
import { PassFail } from "../components/Status";
import { api, CaseResult, EvalCase } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { Scramble } from "../components/Scramble";

export function Quality() {
  const { id = "" } = useParams();
  const data = useAsync(async () => {
    const [card, results, cases] = await Promise.all([
      api.artifact<any>(id, "scorecard.json"),
      api.artifact<CaseResult[]>(id, "results_final.json"),
      api.artifact<EvalCase[]>(id, "evalset.json"),
    ]);
    return { card, results, cases };
  }, [id]);
  const [split, setSplit] = useState("all");
  const [result, setResult] = useState("all");
  const [open, setOpen] = useState<string | null>(null);

  if (data.loading) return <p className="p-8 text-paper-dim">Loading the quality lab…</p>;
  if (data.error || !data.data) return <p className="p-8 text-paper-dim">Tests run after the test forge finishes. ({data.error})</p>;
  const { card, results, cases } = data.data;
  const byId = Object.fromEntries(cases.map((c) => [c.id, c]));
  const shown = results.filter((r) => (split === "all" || r.split === split) && (result === "all" || String(r.passed) === result));
  const kinds = Object.entries(card.by_kind as Record<string, [number, number]>)
    .map(([label, [value, total]]) => ({ label: label.replace("_", " "), value, total }))
    .sort((a, b) => a.value / a.total - b.value / b.total);
  const categories = Object.entries(card.failures_by_category as Record<string, number>)
    .map(([label, value]) => ({ label: label.replace("_", " "), value })).sort((a, b) => b.value - a.value);

  return (
    <div className="mx-auto max-w-[1200px] space-y-8 px-4 py-8 lg:px-6">
      <div>
        <Link to={`/runs/${id}`} className="text-[13px] text-paper-dim hover:text-paper">← Back to the workspace</Link>
        <h1 className="font-display text-[40px] font-semibold leading-[44px]"><Scramble text="Quality lab" /></h1>
        <p className="text-paper-dim">{card.agent} · definition v{card.definition_version} · stopped because {card.stopped_because}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <ScoreChart rows={card.iterations as IterationRow[]} />
        <div className="space-y-4">
          <Bars title={categories.length ? `Most remaining failures are ${categories[0].label}` : "No remaining failures"} rows={categories} />
          <Bars title="Pass rate by case kind" rows={kinds} />
        </div>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-[28px] font-semibold leading-8">Tests ({shown.length})</h2>
          <div className="flex gap-3 text-[14px]">
            <Filter label="Split" value={split} onChange={setSplit} options={["all", "dev", "holdout"]} />
            <Filter label="Result" value={result} onChange={setResult} options={["all", "true", "false"]} names={{ true: "passed", false: "failed" }} />
          </div>
        </div>
        <ul className="divide-y divide-seam rounded-panel border border-seam bg-bulkhead">
          {shown.map((r) => (
            <li key={r.case_id}>
              <button type="button" aria-expanded={open === r.case_id} onClick={() => setOpen(open === r.case_id ? null : r.case_id)}
                className="grid w-full grid-cols-[56px_1fr_auto] items-center gap-3 px-4 py-3 text-left hover:bg-hull/40 md:grid-cols-[56px_110px_70px_1fr_150px_90px_20px]">
                <span className="font-mono text-[13px]">{r.case_id}</span>
                <span className="hidden text-[13px] text-paper-dim md:block">{r.kind.replace("_", " ")}</span>
                <span className="hidden text-[13px] text-paper-dim md:block">{r.split}</span>
                <span className="truncate">{r.question}</span>
                <span className="hidden text-[13px] text-paper-dim md:block">{r.category?.replace("_", " ") ?? ""}</span>
                <PassFail passed={r.passed} />
                <ChevronDown size={16} aria-hidden className={`hidden transition-transform md:block ${open === r.case_id ? "rotate-180" : ""}`} />
              </button>
              {open === r.case_id && <CaseDetail result={r} expected={byId[r.case_id]} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function Filter({ label, value, onChange, options, names = {} }: { label: string; value: string; onChange: (v: string) => void; options: string[]; names?: Record<string, string> }) {
  return (
    <label className="flex items-center gap-2">
      <span className="text-paper-dim">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="min-h-[36px] rounded-chip border border-seam bg-bulkhead px-2">
        {options.map((o) => <option key={o} value={o}>{names[o] ?? o}</option>)}
      </select>
    </label>
  );
}

function CaseDetail({ result, expected }: { result: CaseResult; expected?: EvalCase }) {
  return (
    <div className="grid gap-6 border-t border-seam bg-hull/40 px-4 py-4 text-[14px] lg:grid-cols-2">
      <div className="space-y-3">
        <p><span className="text-paper-dim">Verdict: </span>{result.reason}</p>
        <div>
          <p className="text-paper-dim">Agent answer {result.answer.refused && "(declined)"}</p>
          <p className="whitespace-pre-wrap">{result.answer.answer}</p>
        </div>
        {expected && expected.key_facts.length > 0 && (
          <div>
            <p className="text-paper-dim">Key facts (verified to exist in the source)</p>
            <ul>{expected.key_facts.map((f, i) => (
              <li key={i} className={result.fact_hits[i] ? "text-verified" : "text-oxide"}>{result.fact_hits[i] ? "Found: " : "Missing: "}{f}</li>
            ))}</ul>
          </div>
        )}
        {result.judge?.claims?.length > 0 && (
          <div>
            <p className="text-paper-dim">Judge's claim check ({result.judge.model})</p>
            <ul>{result.judge.claims.map((c: any, i: number) => (
              <li key={i} className={c.supported ? "" : "text-oxide"}>{c.supported ? "Supported: " : "Unsupported: "}{c.claim}</li>
            ))}</ul>
          </div>
        )}
        {result.flags.length > 0 && <p className="font-mono text-[12px] text-heat">{result.flags.join(" · ")}</p>}
      </div>
      <div>
        <p className="mb-1 text-paper-dim">Retrieved excerpts {expected?.expected_docs.length ? `(expected: ${expected.expected_docs.join(", ")})` : ""}</p>
        <ul className="space-y-2">
          {result.retrieved.map((h) => (
            <li key={h.chunk_id} className={`rounded-chip border p-2 ${expected?.expected_docs.includes(h.doc) ? "border-verified/50" : "border-seam"}`}>
              <p className="flex justify-between font-mono text-[12px] text-paper-dim">
                <span>{h.chunk_id}{result.answer.citations.includes(h.chunk_id) ? " · cited" : ""}</span>
                <span className="tabular">cos {h.dense.toFixed(2)}</span>
              </p>
              <p className="line-clamp-3 text-[13px]">{h.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

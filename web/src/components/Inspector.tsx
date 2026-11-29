import { CheckCircle2, ChevronRight, XCircle } from "lucide-react";
import { ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { api, ForgeEvent, Stage, StageState } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { IterationTable } from "./Charts";

interface InspectorProps {
  runId: string;
  stage: Stage;
  state: StageState;
  questions: { id: string; text: string; why: string }[];
  tiles: ForgeEvent[];
}

// Each stage shows the artifact it wrote. Nothing here is computed in the browser
// beyond formatting; if the file isn't there yet, the panel says so.
export function Inspector({ runId, stage, state, questions, tiles }: InspectorProps) {
  const [tab, setTab] = useState<"output" | "trace">("output");
  return (
    <aside className="flex min-h-0 flex-col" aria-label="Inspector">
      <div role="tablist" className="flex gap-4 border-b border-seam px-4">
        {(["output", "trace"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)}
            className={`min-h-[44px] border-b-2 text-[14px] capitalize ${tab === t ? (state === "running" ? "border-heat text-paper" : "border-paper text-paper") : "border-transparent text-paper-dim"}`}>
            {t}
          </button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        {tab === "trace" ? <Trace runId={runId} stage={stage} state={state} /> : (
          state === "pending" ? <p className="text-paper-dim">This stage hasn't started yet.</p> : <Output {...{ runId, stage, state, questions, tiles }} />
        )}
      </div>
    </aside>
  );
}

function Output({ runId, stage, state, questions, tiles }: InspectorProps) {
  switch (stage) {
    case "intake": return <Intake runId={runId} state={state} questions={questions} />;
    case "requirements": return <Readiness runId={runId} state={state} />;
    case "blueprint": return <Blueprint runId={runId} state={state} />;
    case "test_forge": return <TestForge runId={runId} state={state} />;
    case "quality_lab": return <QualityLive runId={runId} tiles={tiles} />;
    case "repair_loop": return <Repair runId={runId} state={state} />;
    case "ship": return <Ship runId={runId} state={state} />;
  }
}

function useArtifact<T>(runId: string, name: string, state: StageState) {
  return useAsync<T>(() => api.artifact<T>(runId, name), [runId, name, state]);
}

function Pending({ error, loading }: { error?: string; loading: boolean }) {
  if (loading) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-4 animate-pulse rounded-chip bg-seam" />)}</div>;
  return <p className="text-paper-dim">{error?.includes("not been written") ? "Written when this stage finishes." : error}</p>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mb-6"><h3 className="mb-2 font-semibold">{title}</h3>{children}</section>;
}

function Intake({ runId, state, questions }: { runId: string; state: StageState; questions: InspectorProps["questions"] }) {
  const req = useArtifact<any>(runId, "requirements.json", state);
  return (
    <>
      <Section title={`Questions asked (${questions.length})`}>
        {questions.length === 0 && <p className="text-paper-dim">The brief was clear enough; no questions.</p>}
        <ol className="space-y-3">
          {questions.map((q) => {
            const answer = req.data?.assumptions?.find((a: any) => a.question === q.text);
            return (
              <li key={q.id} className="rounded-panel border border-seam p-3">
                <p>{q.text}</p>
                <p className="text-[13px] text-paper-dim">{q.why}</p>
                {answer && (
                  <p className="mt-2 text-[14px]">
                    <span className="text-paper-dim">{answer.answered_by === "user" ? "You answered: " : "Decided from the documents: "}</span>
                    {answer.answer}
                    <span className="block text-[13px] text-paper-dim">{answer.basis}</span>
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      </Section>
      {req.data && (
        <Section title="Requirements">
          <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1 text-[14px]">
            {[["Agent", req.data.agent_name], ["Purpose", req.data.purpose], ["Audience", req.data.audience], ["Tone", req.data.tone],
              ["Must refuse", req.data.must_refuse.join("; ") || "-"]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-paper-dim">{k}</dt><dd>{v}</dd></div>
            ))}
          </dl>
        </Section>
      )}
    </>
  );
}

const COVERAGE: Record<string, string> = { supported: "text-verified", partial: "text-heat", unsupported: "text-oxide" };

function Readiness({ runId, state }: { runId: string; state: StageState }) {
  const r = useArtifact<any>(runId, "data_readiness.json", state);
  if (!r.data) return <Pending {...r} />;
  return (
    <>
      <Section title="Topics the brief asks for">
        <ul className="space-y-2">
          {r.data.topics.map((t: any) => (
            <li key={t.topic} className="rounded-panel border border-seam p-3">
              <p className="flex items-center justify-between gap-3">
                <span className={t.coverage === "unsupported" ? "line-through decoration-oxide/70" : ""}>{t.topic}</span>
                <span className={`text-[13px] capitalize ${COVERAGE[t.coverage]}`}>{t.coverage}</span>
              </p>
              {t.evidence[0] ? (
                <blockquote className="mt-1 border-l-2 border-seam pl-2 text-[13px] text-paper-dim">
                  "{t.evidence[0].quote}" <span className="font-mono">{t.evidence[0].chunk_id}</span>
                </blockquote>
              ) : <p className="mt-1 text-[13px] text-paper-dim">{t.note}</p>}
            </li>
          ))}
        </ul>
      </Section>
      {r.data.gaps.length > 0 && (
        <p className="rounded-panel border border-oxide/40 bg-oxide/10 p-3 text-[14px]">
          {r.data.gaps.join(", ")} {r.data.gaps.length === 1 ? "isn't" : "aren't"} covered by any document, so the agent will decline these questions.
        </p>
      )}
      <Section title="Documents">
        <ul className="text-[14px]">
          {r.data.documents.map((d: any) => (
            <li key={d.name} className="flex justify-between gap-3 border-b border-seam py-1.5">
              <span className="truncate">{d.name}</span>
              <span className={d.status === "ok" ? "text-verified" : "text-heat"}>{d.status === "ok" ? "Readable" : d.status}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

function Blueprint({ runId, state }: { runId: string; state: StageState }) {
  const def = useArtifact<any>(runId, "agent_v0.json", state);
  const tools = useArtifact<any[]>(runId, "tool_decisions.json", state);
  if (!def.data) return <Pending {...def} />;
  const r = def.data.knowledge.retrieval, c = def.data.knowledge.chunking;
  return (
    <>
      <Section title="Tools">
        <ul className="space-y-2 text-[14px]">
          {tools.data?.map((t) => (
            <li key={t.tool} className="flex gap-2">
              {t.accepted ? <CheckCircle2 size={16} className="mt-1 shrink-0 text-verified" aria-hidden /> : <XCircle size={16} className="mt-1 shrink-0 text-oxide" aria-hidden />}
              <span><span className="font-mono">{t.tool}</span> <span className="text-paper-dim">{t.accepted ? "attached" : "rejected"}: {t.reason}</span></span>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Retrieval (set by rules, not by the model)">
        <p className="font-mono text-[13px] text-paper-dim">
          chunks {c.size}/{c.overlap} · top_k {r.top_k} · bm25 {r.bm25_weight} · min_score {r.min_score} · per-doc cap {r.per_doc_cap}
        </p>
      </Section>
      <Section title="System prompt sections">
        {Object.entries(def.data.prompt_sections).map(([name, text]) => (
          <details key={name} className="mb-2 rounded-panel border border-seam">
            <summary className="flex min-h-[40px] cursor-pointer items-center gap-2 px-3 capitalize">
              <ChevronRight size={14} aria-hidden /> {name.replace("_", " ")}
            </summary>
            <pre className="whitespace-pre-wrap px-3 pb-3 font-mono text-[12px] leading-5 text-paper-dim">{String(text)}</pre>
          </details>
        ))}
      </Section>
    </>
  );
}

function TestForge({ runId, state }: { runId: string; state: StageState }) {
  const cases = useArtifact<any[]>(runId, "evalset.json", state);
  const dropped = useArtifact<any[]>(runId, "evalset_dropped.json", state);
  if (!cases.data) return <Pending {...cases} />;
  const kinds: Record<string, number> = {};
  cases.data.forEach((c) => { kinds[c.kind] = (kinds[c.kind] ?? 0) + 1; });
  const holdout = cases.data.filter((c) => c.split === "holdout").length;
  return (
    <>
      <Section title={`${cases.data.length} tests: ${cases.data.length - holdout} dev, ${holdout} holdout`}>
        <ul className="flex flex-wrap gap-2 text-[13px]">
          {Object.entries(kinds).map(([k, n]) => <li key={k} className="rounded-chip border border-seam px-2 py-1">{k.replace("_", " ")} {n}</li>)}
        </ul>
        <p className="mt-2 text-[13px] text-paper-dim">Holdout tests are never shown to the repair loop.</p>
      </Section>
      <Section title={`Dropped by validation (${dropped.data?.length ?? 0})`}>
        <ul className="space-y-1.5 text-[13px]">
          {dropped.data?.slice(0, 30).map((d, i) => (
            <li key={i}><span className="text-paper-dim">{d.kind}:</span> {d.reason}</li>
          ))}
        </ul>
      </Section>
    </>
  );
}

function QualityLive({ runId, tiles }: { runId: string; tiles: ForgeEvent[] }) {
  const passed = tiles.filter((t) => t.passed).length;
  return (
    <>
      <p className="tabular mb-3">{passed} of {tiles.length} tests passed so far</p>
      <ul className="space-y-1 text-[14px]">
        {tiles.map((t) => (
          <li key={t.case_id} className="flex items-center justify-between border-b border-seam py-1">
            <span className="font-mono text-[13px]">{t.case_id} <span className="text-paper-dim">{t.kind}</span></span>
            <span className={t.passed ? "text-verified" : "text-oxide"}>{t.passed ? "Passed" : `Failed · ${t.category ?? ""}`}</span>
          </li>
        ))}
      </ul>
      <Link to={`/runs/${runId}/quality`} className="mt-4 inline-block underline underline-offset-4">Open the quality lab</Link>
    </>
  );
}

function Repair({ runId, state }: { runId: string; state: StageState }) {
  const logs = useArtifact<any[]>(runId, "iteration_log.json", state);
  if (!logs.data) return <Pending {...logs} />;
  if (logs.data.length === 0) return <p className="text-paper-dim">No repair iterations were needed or possible.</p>;
  return (
    <ol className="space-y-4">
      {logs.data.map((l) => (
        <li key={l.iteration} className="rounded-panel border border-seam p-3 text-[14px]">
          <p className="flex justify-between font-medium">
            Iteration {l.iteration}
            <span className={l.accepted ? "text-verified" : "text-oxide"}>{l.accepted ? "Accepted" : "Rolled back"}</span>
          </p>
          <p className="mt-1 text-paper-dim">{l.patch?.rationale}</p>
          {l.selection && <p className="mt-1 text-[13px] text-paper-dim">Chosen by rule: {l.selection}</p>}
          <div className="mt-2 rounded-chip bg-hull p-2 font-mono text-[12px] leading-5">
            <p className="text-paper-dim">{l.patch?.field}</p>
            <p className="text-oxide">- {String(l.patch?.old).slice(0, 300)}</p>
            <p className="text-verified">+ {String(l.patch?.new).slice(0, 300)}</p>
          </div>
          <p className="tabular mt-2">Dev {l.dev_before} → {l.dev_after}</p>
          <p className="text-[13px] text-paper-dim">{l.decision}</p>
        </li>
      ))}
    </ol>
  );
}

function Ship({ runId, state }: { runId: string; state: StageState }) {
  const card = useArtifact<any>(runId, "scorecard.json", state);
  if (!card.data) return <Pending {...card} />;
  const h = card.data.final.holdout;
  return (
    <>
      <p className="font-display text-[28px] font-semibold">Holdout {h.passed}/{h.total}</p>
      <p className="text-paper-dim">Stopped because {card.data.stopped_because}.</p>
      <IterationTable rows={card.data.iterations} />
      <div className="mt-4 flex flex-wrap gap-3">
        <Link to={`/runs/${runId}/release`} className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-4 font-medium text-hull">Release certificate</Link>
        <Link to={`/chat/${runId}`} className="inline-flex min-h-[44px] items-center rounded-chip border border-seam px-4">Launch agent</Link>
      </div>
    </>
  );
}

function Trace({ runId, stage, state }: { runId: string; stage: Stage; state: StageState }) {
  const traces = useArtifact<any[]>(runId, "traces.jsonl", state);
  if (!traces.data) return <Pending {...traces} />;
  const rows = traces.data.filter((t) => t.stage === stage);
  const live = rows.filter((t) => !t.cached);
  return (
    <>
      <p className="tabular mb-3 text-[13px] text-paper-dim">
        {rows.length} model calls in this stage ({rows.length - live.length} from cache), {live.reduce((s, t) => s + t.tokens_in + t.tokens_out, 0)} tokens
      </p>
      <table className="w-full text-left font-mono text-[12px] leading-5">
        <thead className="text-paper-dim"><tr><th className="font-normal">role</th><th className="font-normal">prompt</th><th className="font-normal">tok</th><th className="font-normal">ms</th></tr></thead>
        <tbody>
          {rows.slice(-200).map((t, i) => (
            <tr key={i} className="border-t border-seam">
              <td className="pr-2">{t.role}</td>
              <td className="max-w-[140px] truncate pr-2" title={t.prompt_id}>{t.prompt_id}</td>
              <td className="tabular pr-2">{t.tokens_in + t.tokens_out}</td>
              <td className="tabular">{t.cached ? "cache" : t.latency_ms}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

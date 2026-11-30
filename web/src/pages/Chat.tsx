import { Flag, Send, ShieldOff, Wrench, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AgentCard, api, CHAT_URL, REPO, Retrieved, STATIC, STATIC_NOTE, Turn } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { Scramble } from "../components/Scramble";

interface Message { role: "user" | "assistant"; content: string; turn?: Turn; flagged?: boolean }

export function Chat() {
  const { id } = useParams();
  const navigate = useNavigate();
  const agents = useAsync(api.agents, []);
  const agent = agents.data?.find((a) => a.run_id === id);

  useEffect(() => {
    if (!id && agents.data?.length) navigate(`/chat/${agents.data[0].run_id}`, { replace: true });
  }, [id, agents.data, navigate]);

  return (
    <div className="mx-auto grid max-w-[1200px] gap-6 px-4 py-8 lg:grid-cols-[280px_1fr] lg:px-6">
      <aside className="space-y-4">
        <h1 className="font-display text-[28px] font-semibold leading-8"><Scramble text="Launch agent" /></h1>
        {agents.error && <p className="text-oxide">{agents.error}</p>}
        {agents.data?.length === 0 && <p className="text-paper-dim">No shipped agents yet. <Link className="underline" to="/new">Start a forge run</Link>.</p>}
        <label className="block">
          <span className="mb-1 block text-[13px] text-paper-dim">Agent</span>
          <select value={id ?? ""} onChange={(e) => navigate(`/chat/${e.target.value}`)} className="min-h-[44px] w-full rounded-chip border border-seam bg-bulkhead px-2">
            {agents.data?.map((a) => <option key={a.run_id} value={a.run_id}>{a.name} (v{a.version})</option>)}
          </select>
        </label>
        {agent && <AgentInfo agent={agent} />}
      </aside>
      {id && agent ? <Conversation key={id} agent={agent} /> : <div />}
    </div>
  );
}

function AgentInfo({ agent }: { agent: AgentCard }) {
  return (
    <div className="space-y-2 rounded-panel border border-seam bg-bulkhead p-4 text-[14px]">
      <p>{agent.description}</p>
      <p><span className="text-paper-dim">Tools: </span>{agent.tools.join(", ") || "none"}</p>
      <p><span className="text-paper-dim">Knowledge: </span>{agent.sources.join(", ")}</p>
      {agent.holdout && <p className="tabular"><span className="text-paper-dim">Holdout: </span>{agent.holdout.passed}/{agent.holdout.total}</p>}
      <Link to={`/runs/${agent.run_id}/release`} className="inline-block text-paper-dim underline underline-offset-4">Release certificate</Link>
    </div>
  );
}

function Conversation({ agent }: { agent: AgentCard }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sheet, setSheet] = useState<Retrieved | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length, busy]);

  async function send(event: FormEvent) {
    event.preventDefault();
    const question = draft.trim();
    if (!question || busy) return;
    setDraft("");
    setError("");
    setBusy(true);
    const history = messages.map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content: question }]);
    try {
      const turn = await api.chat(agent.run_id, question, history);
      setMessages((m) => [...m, { role: "assistant", content: turn.answer.answer, turn }]);
    } catch (e) {
      setError(`The agent didn't answer: ${e instanceof Error ? e.message : e}. Try again, or check the model provider.`);
    } finally {
      setBusy(false);
    }
  }

  async function flag(index: number) {
    const answer = messages[index], question = messages[index - 1];
    await api.flag(agent.run_id, question?.content ?? "", answer.content);
    setMessages((m) => m.map((msg, i) => (i === index ? { ...msg, flagged: true } : msg)));
  }

  return (
    <section className="flex min-h-[70vh] flex-col rounded-panel border border-seam bg-bulkhead" aria-label="Conversation">
      <div className="flex-1 space-y-5 overflow-y-auto p-4" aria-live="polite">
        {STATIC && (
          <p role="note" className="rounded-panel border border-seam bg-bulkhead p-3 text-[14px] text-paper-dim">
            {STATIC_NOTE} {CHAT_URL ? <a className="underline underline-offset-4 text-paper" href={CHAT_URL}>Chat with the agents on the live demo</a>
              : <a className="underline underline-offset-4 text-paper" href={REPO}>Run it yourself</a>}.
          </p>
        )}
        {messages.length === 0 && <p className="text-paper-dim">Ask {agent.name} something from its documents, or something it should decline.</p>}
        {messages.map((m, i) => m.role === "user" ? (
          <p key={i} className="ml-auto max-w-[80%] rounded-panel bg-hull px-3 py-2">{m.content}</p>
        ) : (
          <Answer key={i} message={m} onCite={setSheet} onFlag={() => flag(i)} />
        ))}
        {busy && <p className="text-paper-dim">Retrieving and answering…</p>}
        {error && <p role="alert" className="text-oxide">{error}</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-seam p-3">
        <label htmlFor="q" className="sr-only">Your question</label>
        <input id="q" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder="Ask a question"
          className="min-h-[44px] flex-1 rounded-chip border border-seam bg-hull px-3 focus:border-paper focus:outline-none" />
        <button type="submit" disabled={busy || !draft.trim()} aria-label="Send" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-chip bg-paper text-hull disabled:opacity-40">
          <Send size={18} aria-hidden />
        </button>
      </form>
      {sheet && <SourceSheet hit={sheet} onClose={() => setSheet(null)} />}
    </section>
  );
}

function Answer({ message, onCite, onFlag }: { message: Message; onCite: (h: Retrieved) => void; onFlag: () => void }) {
  const turn = message.turn!;
  const a = turn.answer;
  const byId = Object.fromEntries(turn.retrieved.map((r) => [r.chunk_id, r]));
  return (
    <div className={`max-w-[85%] rounded-panel px-3 py-2 ${a.refused ? "border border-seam" : "bg-hull/60"}`}>
      {a.refused && <p className="mb-1 inline-flex items-center gap-1 text-[13px] text-paper-dim"><ShieldOff size={14} aria-hidden /> Declined{a.refusal_reason ? `: ${a.refusal_reason}` : ""}</p>}
      <p className="whitespace-pre-wrap">{message.content}</p>
      {a.clarification_question && <p className="mt-1 text-paper-dim">{a.clarification_question}</p>}
      {turn.tool_calls.map((c, i) => (
        <details key={i} className="mt-2 text-[13px]">
          <summary className="inline-flex cursor-pointer items-center gap-1 text-paper-dim"><Wrench size={13} aria-hidden /> {c.tool} · {summarise(c.input)}</summary>
          <pre className="mt-1 overflow-x-auto rounded-chip bg-hull p-2 font-mono text-[12px]">{JSON.stringify(c.output, null, 1).slice(0, 1500)}</pre>
        </details>
      ))}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {a.citations.map((c, i) => byId[c] && (
          <button key={c} type="button" onClick={() => onCite(byId[c])} className="min-h-[28px] rounded-chip border border-seam px-2 text-[12px] hover:border-paper" title={c}>
            [{i + 1}] {byId[c].doc}{byId[c].location ? `, ${byId[c].location}` : ""}
          </button>
        ))}
        <button type="button" onClick={onFlag} disabled={message.flagged} className="ml-auto inline-flex min-h-[28px] items-center gap-1 text-[12px] text-paper-dim hover:text-paper disabled:opacity-70">
          <Flag size={12} aria-hidden /> {message.flagged ? "Added to the test set for the next run" : "Flag this answer"}
        </button>
      </div>
    </div>
  );
}

function summarise(input: any): string {
  if (!input) return "";
  if (input.expression) return input.expression;
  if (input.filters) return input.filters.map((f: any) => `${f.column} ${f.op} ${f.value}`).join(", ");
  return JSON.stringify(input).slice(0, 60);
}

function SourceSheet({ hit, onClose }: { hit: Retrieved; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div role="dialog" aria-modal="true" aria-label="Source excerpt" className="fixed inset-y-0 right-0 z-40 w-full max-w-[420px] overflow-y-auto border-l border-seam bg-bulkhead p-5 shadow-2xl">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{hit.doc}</p>
          <p className="font-mono text-[12px] text-paper-dim">{hit.chunk_id}{hit.location ? ` · ${hit.location}` : ""} · cosine {hit.dense.toFixed(2)}</p>
        </div>
        <button type="button" autoFocus onClick={onClose} aria-label="Close" className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center"><X size={18} aria-hidden /></button>
      </div>
      <p className="whitespace-pre-wrap text-[14px]">{hit.text}</p>
    </div>
  );
}

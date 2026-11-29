import { AlertTriangle, CheckCircle2, FileText, Upload } from "lucide-react";
import { FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, CHAT_URL, REPO, STATIC, STATIC_NOTE } from "../lib/api";
import { useAsync } from "../lib/useAsync";
import { Scramble } from "../components/Scramble";

interface DocRecord { name: string; kind: string; status: string; detail: string; pages: number; rows: number; chars: number }

export function NewRun() {
  const navigate = useNavigate();
  const demos = useAsync(api.demos, []);
  const fileInput = useRef<HTMLInputElement>(null);
  const [brief, setBrief] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [demo, setDemo] = useState("");
  const [inventory, setInventory] = useState<DocRecord[]>([]);
  const [mode, setMode] = useState<"auto" | "interactive">("auto");
  const [review, setReview] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const chosen = Array.from(list);
    setFiles(chosen);
    setDemo("");
    setError("");
    const form = new FormData();
    chosen.forEach((f) => form.append("files", f));
    try {
      setInventory(await api.inventory(form));
    } catch (e) {
      setInventory([]);
      setError(e instanceof Error ? e.message : String(e));
    }
  }

  function loadDemo(id: string) {
    const d = demos.data?.find((x) => x.id === id);
    if (!d) return;
    setDemo(id);
    setBrief(d.brief);
    setFiles([]);
    setInventory(d.files.map((name) => ({ name, kind: name.split(".").pop() ?? "", status: "ok", detail: "", pages: 0, rows: 0, chars: 0 })));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("brief", brief);
    form.append("mode", mode);
    form.append("review", String(review));
    form.append("access_code", code);
    if (demo) form.append("demo", demo);
    files.forEach((f) => form.append("files", f));
    try {
      const { run_id } = await api.start(form);
      navigate(`/runs/${run_id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  }

  const ready = brief.trim().length >= 20 && (files.length > 0 || demo);

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-[1100px] gap-8 px-4 py-10 lg:grid-cols-2 lg:px-6">
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-[40px] font-semibold leading-[44px]"><Scramble text="Start a forge run" /></h1>
          {STATIC && (
            <p role="note" className="rounded-panel border border-seam bg-bulkhead p-3 text-[14px] text-paper-dim">
              {STATIC_NOTE} {CHAT_URL ? <a className="underline underline-offset-4 text-paper" href={CHAT_URL}>Chat with the agents on the live demo</a>
                : <a className="underline underline-offset-4 text-paper" href={REPO}>Run it yourself</a>}.
            </p>
          )}
          <p className="mt-2 text-paper-dim">One paragraph about the assistant you need, and the documents it should know.</p>
        </div>

        {demos.data && demos.data.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {demos.data.map((d) => (
              <button key={d.id} type="button" onClick={() => loadDemo(d.id)}
                className={`min-h-[44px] rounded-chip border px-3 text-[14px] transition-colors duration-[120ms] ${demo === d.id ? "border-paper text-paper" : "border-seam text-paper-dim hover:text-paper"}`}>
                Load demo: {d.id === "hr" ? "HR policy" : d.id === "procurement" ? "Ship spares" : d.id}
              </button>
            ))}
          </div>
        )}

        <label className="block">
          <span className="mb-2 block font-medium">Brief</span>
          <textarea value={brief} onChange={(e) => setBrief(e.target.value)} rows={8} required minLength={20} maxLength={4000}
            placeholder="I need an assistant that answers…"
            className="w-full rounded-chip border border-seam bg-bulkhead p-3 text-paper placeholder:text-paper-dim/70 focus:border-paper focus:outline-none" />
        </label>

        <fieldset>
          <legend className="mb-2 font-medium">Clarifying questions</legend>
          <div className="space-y-2">
            {([["auto", "Decide from the documents", "ForgeAI answers its own questions and lists every assumption in the report."],
              ["interactive", "Ask me", "The run pauses so you can answer up to five questions. Skip any you don't know."]] as const).map(([value, title, hint]) => (
              <label key={value} className={`flex cursor-pointer gap-3 rounded-panel border p-3 ${mode === value ? "border-paper" : "border-seam"}`}>
                <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="mt-1 accent-current" />
                <span><span className="block">{title}</span><span className="text-[13px] text-paper-dim">{hint}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex items-center gap-3">
          <input type="checkbox" checked={review} onChange={(e) => setReview(e.target.checked)} className="h-4 w-4 accent-current" />
          <span>Let me approve the requirements before the agent is built</span>
        </label>

        <label className="block">
          <span className="mb-1 block text-[13px] text-paper-dim">Access code (only needed on the hosted demo)</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} type="password" autoComplete="off"
            className="w-full max-w-[280px] rounded-chip border border-seam bg-bulkhead px-3 py-2 focus:border-paper focus:outline-none" />
        </label>

        {error && <p role="alert" className="rounded-panel border border-oxide/40 bg-oxide/10 p-3 text-oxide">{error}</p>}
        <button type="submit" disabled={!ready || busy}
          className="inline-flex min-h-[44px] items-center rounded-chip bg-paper px-5 font-medium text-hull disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? "Starting…" : "Start forge run"}
        </button>
      </div>

      <div>
        <span className="mb-2 block font-medium">Documents</span>
        <button type="button" onClick={() => fileInput.current?.click()}
          onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
          className="flex w-full flex-col items-center gap-2 rounded-panel border border-dashed border-seam bg-bulkhead/50 px-4 py-10 text-paper-dim transition-colors duration-[120ms] hover:border-paper hover:text-paper">
          <Upload size={22} aria-hidden />
          Drop files or click to add
          <span className="text-[13px]">PDF, DOCX, TXT, MD, CSV, JSON · up to 12 files, 15 MB each</span>
        </button>
        <input ref={fileInput} type="file" multiple hidden accept=".pdf,.docx,.txt,.md,.csv,.tsv,.json" onChange={(e) => addFiles(e.target.files)} />

        {inventory.length > 0 && (
          <ul className="mt-4 divide-y divide-seam rounded-panel border border-seam bg-bulkhead">
            {inventory.map((d) => (
              <li key={d.name} className="flex items-center gap-3 px-3 py-2.5 text-[14px]">
                <FileText size={16} aria-hidden className="shrink-0 text-paper-dim" />
                <span className="min-w-0 flex-1 truncate">{d.name}</span>
                <span className="tabular text-[13px] text-paper-dim">{d.rows ? `${d.rows} rows` : d.pages ? `${d.pages} pages` : d.kind}</span>
                {d.status === "ok" ? (
                  <span className="inline-flex items-center gap-1 text-[13px] text-verified"><CheckCircle2 size={14} aria-hidden /> Readable</span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[13px] text-heat" title={d.detail}>
                    <AlertTriangle size={14} aria-hidden /> {d.status === "empty" ? "No text found; it will be skipped" : `${d.status}: ${d.detail}`}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </form>
  );
}

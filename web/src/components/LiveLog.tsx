import { ArrowDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ForgeEvent } from "../lib/api";

const SHOWN = new Set(["stage.started", "stage.log", "stage.decision", "stage.failed", "iteration.completed", "run.completed"]);

function line(e: ForgeEvent): { text: string; kind: "plain" | "decision" | "error" | "head" | "warn" } {
  switch (e.type) {
    case "stage.started": return { text: `${e.stage} started`, kind: "head" };
    case "stage.decision": return { text: `${e.decision}: ${e.reason}`, kind: "decision" };
    case "stage.failed": return { text: `${e.error}${e.hint ? ` (${e.hint})` : ""}`, kind: "error" };
    case "iteration.completed":
      return { text: `iteration ${e.iteration}: ${e.patch_summary} -> dev ${e.dev}, holdout ${e.holdout}. ${e.decision ?? ""}`, kind: "decision" };
    case "run.completed": return { text: `run complete: ${e.stopped_because}`, kind: "head" };
    default: return { text: e.message, kind: e.level === "warn" || e.level === "error" ? "warn" : "plain" };
  }
}

const TONE = {
  plain: "text-paper",
  head: "text-paper-dim",
  decision: "bg-blueprint/30 text-paper",
  warn: "text-heat",
  error: "bg-oxide/15 text-oxide",
};

export function LiveLog({ events, live }: { events: ForgeEvent[]; live: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [follow, setFollow] = useState(true);
  const rows = events.filter((e) => SHOWN.has(e.type));

  useEffect(() => {
    if (follow && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [rows.length, follow]);

  return (
    <section aria-label="Live log" className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={box}
        onScroll={(ev) => {
          const el = ev.currentTarget;
          setFollow(el.scrollHeight - el.scrollTop - el.clientHeight < 24);
        }}
        className="min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[13px] leading-5"
        aria-live={live ? "polite" : "off"}
      >
        {rows.length === 0 && <p className="text-paper-dim">Waiting for the first event.</p>}
        {rows.map((e, i) => {
          const { text, kind } = line(e);
          return (
            <div key={i} className={`flex gap-3 rounded-[2px] px-1 ${TONE[kind]}`}>
              <span className="shrink-0 text-paper-dim">{e.ts.slice(11, 19)}</span>
              <span className="hidden w-24 shrink-0 text-paper-dim sm:inline">{e.stage ?? ""}</span>
              <span className="whitespace-pre-wrap break-words">{text}</span>
            </div>
          );
        })}
        {live && <span className="ml-1 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-heat" aria-hidden />}
      </div>
      {!follow && (
        <button type="button" onClick={() => setFollow(true)}
          className="absolute bottom-3 right-4 inline-flex min-h-[36px] items-center gap-1 rounded-chip border border-seam bg-bulkhead px-3 text-[13px]">
          <ArrowDown size={14} aria-hidden /> Jump to latest
        </button>
      )}
    </section>
  );
}

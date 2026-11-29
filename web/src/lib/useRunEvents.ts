import { useEffect, useMemo, useState } from "react";
import { ForgeEvent, Stage, STAGES, STATIC, StageState } from "./api";

// Replays a run's events.jsonl over SSE and keeps following it while the run is live.
// A finished run and a live run that has finished produce identical state.
export function useRunEvents(runId: string) {
  const [events, setEvents] = useState<ForgeEvent[]>([]);
  const [connection, setConnection] = useState<"connecting" | "open" | "ended" | "lost">("connecting");

  useEffect(() => {
    setEvents([]);
    setConnection("connecting");
    if (STATIC) { // recorded run: read the whole log once, same end state as a finished SSE replay
      let cancelled = false;
      fetch(`/data/runs/${runId}/events.jsonl`)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`))))
        .then((text) => {
          if (cancelled) return;
          setEvents(text.split("\n").filter(Boolean).map((line) => JSON.parse(line)));
          setConnection("ended");
        })
        .catch(() => !cancelled && setConnection("lost"));
      return () => { cancelled = true; };
    }
    const source = new EventSource(`/api/runs/${runId}/events`);
    const buffer: ForgeEvent[] = [];
    let flush = 0;
    source.onopen = () => setConnection("open");
    source.onmessage = (message) => {
      buffer.push(JSON.parse(message.data));
      // batch bursts (a replay sends hundreds of lines at once) into one render
      if (!flush) flush = window.setTimeout(() => { setEvents((prev) => [...prev, ...buffer.splice(0)]); flush = 0; }, 60);
    };
    source.addEventListener("end", () => { setConnection("ended"); source.close(); });
    source.onerror = () => { setConnection((c) => (c === "ended" ? c : "lost")); source.close(); };
    return () => { source.close(); window.clearTimeout(flush); };
  }, [runId]);

  return { events, connection, ...useMemo(() => derive(events), [events]) };
}

export function derive(events: ForgeEvent[]) {
  const stages = Object.fromEntries(STAGES.map((s) => [s.id, "pending"])) as Record<Stage, StageState>;
  let current: Stage | null = null;
  let questions: { id: string; text: string; why: string }[] = [];
  let checkpoint = false;
  let completed: ForgeEvent | null = null;
  let failure: ForgeEvent | null = null;
  const cases: Record<string, ForgeEvent> = {};
  let iterations: ForgeEvent[] = [];
  let latestIteration = 0;
  let finished = false; // grading after a completed run is a fresh attempt (a re-run from the quality lab)

  for (const e of events) {
    switch (e.type) {
      case "stage.started":
        stages[e.stage!] = "running"; current = e.stage!;
        if (failure?.stage === e.stage) failure = null; // a resumed attempt replaces the failed one
        break;
      case "stage.completed": stages[e.stage!] = "passed"; break;
      case "stage.failed": stages[e.stage!] = "failed"; failure = e; break;
      case "intake.questions": questions = e.questions; break;
      case "checkpoint.requirements": checkpoint = true; break;
      case "eval.case_result":
        if (finished) { // drop the earlier attempt's tests and rounds
          for (const key of Object.keys(cases)) delete cases[key];
          iterations = []; latestIteration = 0; completed = null; finished = false;
        }
        if (e.iteration > latestIteration) { latestIteration = e.iteration; }
        cases[`${e.iteration}:${e.case_id}`] = e;
        break;
      case "iteration.completed": iterations.push(e); break;
      case "run.completed": completed = e; finished = true; break;
    }
  }
  if (stages.requirements !== "running") checkpoint = false;
  const waitingForAnswers = stages.intake === "running" && questions.length > 0 && !events.some((e) => e.type === "stage.log" && e.stage === "intake" && /decided|requirements/.test(e.message ?? "") );
  // live: the round being graded now; finished: the last round that was kept, so a rolled-back fix doesn't show
  const kept = Math.max(0, ...iterations.filter((it) => it.accepted).map((it) => it.iteration as number));
  const shownRound = completed ? kept : latestIteration;
  const tiles = Object.values(cases).filter((c) => c.iteration === shownRound);
  return { stages, current, questions, waitingForAnswers, checkpoint, completed, failure, tiles, iterations, latestIteration };
}

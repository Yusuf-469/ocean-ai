import { useEffect, useMemo, useRef, useState } from "react";
import { ForgeEvent, Stage, STAGES, STATIC, StageState } from "./api";

// Milliseconds each kind of event holds the screen when a recorded run is replayed: long enough to
// watch the boat reach a station, short enough that 40 graded tests tick by in a few seconds.
const PACE: Record<string, number> = { "stage.started": 1100, "stage.completed": 450, "eval.case_result": 70, "iteration.completed": 1000, "run.completed": 600 };
const BURST_MS = 3000; // a log that arrives and ends this fast was already finished: replay it instead of dumping it

// The part of a recorded log worth replaying: the last attempt that graded tests, from its intake to
// its run.completed. Earlier attempts are retries, later ones only re-render the report.
export function replayWindow(all: ForgeEvent[]): [number, number] {
  let lastCase = -1;
  all.forEach((e, i) => { if (e.type === "eval.case_result") lastCase = i; });
  if (lastCase < 0) return [0, all.length];
  let start = 0;
  for (let i = lastCase; i >= 0; i--) if (all[i].type === "stage.started" && all[i].stage === "intake") { start = i; break; }
  const done = all.findIndex((e, i) => i > lastCase && e.type === "run.completed");
  return [start, done < 0 ? all.length : done + 1];
}

// Replays a run's events.jsonl over SSE and keeps following it while the run is live.
// A run that had already finished is replayed at a watchable pace, ending in exactly the state the
// full log gives, and `skip` jumps straight to that end.
export function useRunEvents(runId: string) {
  const [events, setEvents] = useState<ForgeEvent[]>([]);
  const [connection, setConnection] = useState<"connecting" | "open" | "ended" | "lost">("connecting");
  const [replaying, setReplaying] = useState(false);
  const skip = useRef<() => void>(() => {});

  useEffect(() => {
    setEvents([]);
    setConnection("connecting");
    setReplaying(false);
    let timer = 0;
    let cancelled = false;
    const replay = (all: ForgeEvent[]) => {
      const [from, to] = replayWindow(all);
      let i = from;
      const finish = () => { window.clearTimeout(timer); setEvents(all); setReplaying(false); };
      const step = () => {
        if (cancelled) return;
        if (i >= to) return finish();
        const e = all[i++];
        setEvents(all.slice(from, i));
        timer = window.setTimeout(step, PACE[e.type] ?? 220);
      };
      skip.current = finish;
      setReplaying(true);
      step();
    };

    if (STATIC) { // recorded run: read the whole log once, then replay it
      fetch(`/data/runs/${runId}/events.jsonl`)
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`${r.status}`))))
        .then((text) => {
          if (cancelled) return;
          setConnection("ended");
          replay(text.split("\n").filter(Boolean).map((line) => JSON.parse(line)));
        })
        .catch(() => !cancelled && setConnection("lost"));
      return () => { cancelled = true; window.clearTimeout(timer); };
    }
    const source = new EventSource(`/api/runs/${runId}/events`);
    const buffer: ForgeEvent[] = [];
    const received: ForgeEvent[] = [];
    let held = true; // hold the opening burst until we know whether the run is still going
    let flush = 0;
    const release = window.setTimeout(() => { held = false; setEvents([...received]); }, BURST_MS); // still going: live, follow it
    source.onopen = () => setConnection("open");
    source.onmessage = (message) => {
      const e = JSON.parse(message.data);
      received.push(e);
      if (held) return;
      buffer.push(e);
      // batch bursts into one render
      if (!flush) flush = window.setTimeout(() => { setEvents((prev) => [...prev, ...buffer.splice(0)]); flush = 0; }, 60);
    };
    source.addEventListener("end", () => {
      setConnection("ended"); source.close();
      if (held) { held = false; window.clearTimeout(release); replay(received); } // finished before we arrived: replay it
    });
    source.onerror = () => { setConnection((c) => (c === "ended" ? c : "lost")); source.close(); };
    return () => { cancelled = true; source.close(); window.clearTimeout(flush); window.clearTimeout(timer); window.clearTimeout(release); };
  }, [runId]);

  return { events, connection, replaying, skip: () => skip.current(), ...useMemo(() => derive(events), [events]) };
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

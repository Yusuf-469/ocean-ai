import { ArrowRight, Plus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { Odometer } from "../components/Odometer";
import { Status } from "../components/Status";
import { api, pct, RunSummary } from "../lib/api";
import { morphTo, runTitle } from "../lib/morph";
import { useAsync } from "../lib/useAsync";
import { Scramble } from "../components/Scramble";

const STATUS = {
  shipped: { state: "passed", word: "Shipped" },
  failed: { state: "failed", word: "Failed" },
  running: { state: "running", word: "Running" },
  stopped: { state: "pending", word: "Stopped" },
} as const;

export function Yard() {
  const runs = useAsync(api.runs, []);

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 lg:px-6">
      <section className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h1 className="font-display text-[40px] font-semibold leading-[44px]"><Scramble text="The yard" /></h1>
          <p className="mt-2 max-w-[60ch] text-paper-dim">
            Give ForgeAI a brief and a folder of documents. It builds the agent, writes its tests, repairs what fails
            and ships it with a report that says exactly what still doesn't work.
          </p>
        </div>
        <Link to="/new" className="inline-flex min-h-[44px] items-center gap-2 justify-self-start rounded-chip bg-paper px-4 font-medium text-hull transition-transform duration-[120ms] hover:-translate-y-px">
          <Plus size={18} aria-hidden /> Start a forge run
        </Link>
      </section>

      <h2 className="mb-3 font-display text-[28px] font-semibold leading-8">Runs</h2>
      {runs.loading && !runs.data && <RowSkeleton />}
      {runs.error && <p className="rounded-panel border border-oxide/40 bg-oxide/10 p-4 text-oxide">Couldn't load runs: {runs.error}. Is the API running on port 8000?</p>}
      {runs.data?.length === 0 && (
        <p className="rounded-panel border border-seam bg-bulkhead p-6 text-paper-dim">
          No runs yet. Start one with a brief and a folder of documents.
        </p>
      )}
      {runs.data && runs.data.length > 0 && (
        <ul className="divide-y divide-seam overflow-hidden rounded-panel border border-seam bg-bulkhead">
          {runs.data.map((run) => <RunRow key={run.run_id} run={run} />)}
        </ul>
      )}
    </div>
  );
}

function RunRow({ run }: { run: RunSummary }) {
  const look = STATUS[run.status];
  const score = pct(run.holdout);
  const running = Object.entries(run.stages).find(([, s]) => s === "running")?.[0];
  const navigate = useNavigate();
  const to = `/runs/${run.run_id}`;
  return (
    <li>
      <Link to={to} state={{ name: run.name }} onClick={(e) => morphTo(e, navigate, to, { name: run.name })} className="group grid gap-x-6 gap-y-1 px-4 py-4 transition-colors duration-[120ms] hover:bg-hull/40 sm:grid-cols-[1fr_120px_150px_24px] sm:items-center">
        <div className="min-w-0">
          <p className="w-fit max-w-full truncate font-medium" style={{ viewTransitionName: runTitle(run.run_id) }}>{run.name}</p>
          <p className="truncate text-[13px] text-paper-dim">{run.brief || run.run_id}</p>
        </div>
        <Status state={look.state} label={look.word} />
        <p className="tabular text-[13px] text-paper-dim">
          {score !== null ? (
            <><span className="text-paper">Holdout <Odometer value={`${score}%`} /></span> · {run.iterations} iter</>
          ) : running ? `In ${running.replace("_", " ")}` : run.started?.slice(0, 16).replace("T", " ")}
        </p>
        <ArrowRight size={16} aria-hidden className="hidden text-paper-dim transition-transform duration-[120ms] group-hover:translate-x-0.5 sm:block" />
      </Link>
    </li>
  );
}

function RowSkeleton() {
  return (
    <ul className="divide-y divide-seam rounded-panel border border-seam bg-bulkhead" aria-label="Loading runs">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-6 px-4 py-4">
          <span className="h-4 w-1/3 animate-pulse rounded-chip bg-seam" />
          <span className="h-4 w-20 animate-pulse rounded-chip bg-seam" />
        </li>
      ))}
    </ul>
  );
}

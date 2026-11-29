import { useState } from "react";
import { parseScore } from "../lib/api";

export interface IterationRow { iteration: number; dev: string; holdout: string; accepted: boolean; patch: string | null }

const rate = (text: string) => {
  const s = parseScore(text);
  return s.total ? (100 * s.passed) / s.total : 0;
};

// Score by iteration: holdout is the honest number, so it gets the solid line.
export function ScoreChart({ rows }: { rows: IterationRow[] }) {
  const [asTable, setAsTable] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const kept = rows.filter((r) => r.accepted);
  const first = kept[0], last = kept[kept.length - 1];
  const title = first && last
    ? `Holdout went from ${Math.round(rate(first.holdout))}% to ${Math.round(rate(last.holdout))}% over ${kept.length - 1} accepted iteration(s)`
    : "No scores yet";

  const W = 520, H = 220, L = 40, R = 90, T = 16, B = 32;
  const x = (i: number) => L + (kept.length > 1 ? (i * (W - L - R)) / (kept.length - 1) : (W - L - R) / 2);
  const y = (v: number) => T + ((100 - v) * (H - T - B)) / 100;
  const path = (key: "dev" | "holdout") => kept.map((r, i) => `${i ? "L" : "M"}${x(i)},${y(rate(r[key]))}`).join(" ");

  return (
    <figure className="rounded-panel border border-seam bg-bulkhead p-4">
      <div className="mb-2 flex items-start justify-between gap-4">
        <figcaption className="font-medium">{title}</figcaption>
        <button type="button" className="shrink-0 text-[13px] text-paper-dim underline-offset-4 hover:underline" onClick={() => setAsTable(!asTable)}>
          {asTable ? "View as chart" : "View as table"}
        </button>
      </div>
      {asTable ? (
        <IterationTable rows={rows} />
      ) : (
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={title}>
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgb(var(--seam))" />
              <text x={L - 8} y={y(v) + 4} textAnchor="end" className="fill-paper-dim text-[11px]">{v}%</text>
            </g>
          ))}
          {kept.map((r, i) => (
            <text key={i} x={x(i)} y={H - 10} textAnchor="middle" className="fill-paper-dim text-[11px]">iter {r.iteration}</text>
          ))}
          <path d={path("dev")} fill="none" stroke="rgb(var(--idle))" strokeWidth={2} strokeDasharray="5 4" />
          <path d={path("holdout")} fill="none" stroke="rgb(var(--chart-holdout))" strokeWidth={2} />
          {kept.map((r, i) => (
            <g key={i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <circle cx={x(i)} cy={y(rate(r.holdout))} r={hover === i ? 6 : 4.5} fill="rgb(var(--chart-holdout))" stroke="rgb(var(--bulkhead))" strokeWidth={2} />
              <circle cx={x(i)} cy={y(rate(r.dev))} r={3.5} fill="rgb(var(--idle))" />
              <rect x={x(i) - 16} y={T} width={32} height={H - T - B} fill="transparent" />
            </g>
          ))}
          {last && (
            <>
              <text x={x(kept.length - 1) + 10} y={y(rate(last.holdout)) + 4} className="fill-paper text-[12px]">Holdout {Math.round(rate(last.holdout))}%</text>
              <text x={x(kept.length - 1) + 10} y={y(rate(last.dev)) + 16} className="fill-paper-dim text-[12px]">Dev {Math.round(rate(last.dev))}%</text>
            </>
          )}
          {hover !== null && kept[hover] && (
            <g transform={`translate(${Math.min(x(hover) + 10, W - 190)}, ${T + 4})`}>
              <rect width={180} height={46} rx={4} fill="rgb(var(--hull))" stroke="rgb(var(--seam))" />
              <text x={10} y={19} className="fill-paper text-[12px]">Holdout {kept[hover].holdout.split(" ")[0]}</text>
              <text x={10} y={36} className="fill-paper-dim text-[12px]">Dev {kept[hover].dev.split(" ")[0]}</text>
            </g>
          )}
        </svg>
      )}
    </figure>
  );
}

export function IterationTable({ rows }: { rows: IterationRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[13px] leading-5">
        <thead className="text-paper-dim">
          <tr><th className="py-1 pr-3 font-medium">Iteration</th><th className="pr-3 font-medium">Patch</th><th className="pr-3 font-medium">Dev</th><th className="pr-3 font-medium">Holdout</th><th className="font-medium">Result</th></tr>
        </thead>
        <tbody className="tabular">
          {rows.map((r) => (
            <tr key={r.iteration} className="border-t border-seam align-top">
              <td className="py-1.5 pr-3">{r.iteration}</td>
              <td className="max-w-[280px] break-words pr-3 font-mono text-[12px]">{r.patch ?? "baseline"}</td>
              <td className="pr-3">{r.dev}</td>
              <td className="pr-3">{r.holdout}</td>
              <td>{r.iteration === 0 ? "baseline" : r.accepted ? "accepted" : "rolled back"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

interface BarRow { label: string; value: number; total?: number }

// One measure across items: one hue, sorted, labelled at the bar end.
export function Bars({ title, rows, unit = "" }: { title: string; rows: BarRow[]; unit?: string }) {
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...rows.map((r) => r.total ?? r.value));
  return (
    <figure className="rounded-panel border border-seam bg-bulkhead p-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <figcaption className="font-medium">{title}</figcaption>
        <button type="button" className="shrink-0 text-[13px] text-paper-dim underline-offset-4 hover:underline" onClick={() => setAsTable(!asTable)}>
          {asTable ? "View as chart" : "View as table"}
        </button>
      </div>
      {rows.length === 0 && <p className="text-[13px] text-paper-dim">Nothing to show.</p>}
      <ul className="space-y-[2px]">
        {rows.map((r) => (
          <li key={r.label} className="grid grid-cols-[120px_1fr] items-center gap-3 text-[13px] leading-5" title={`${r.label}: ${r.value}${r.total !== undefined ? ` of ${r.total}` : ""}${unit}`}>
            <span className="truncate text-paper-dim">{r.label}</span>
            {asTable ? (
              <span className="tabular">{r.value}{r.total !== undefined ? ` / ${r.total}` : ""}{unit}</span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="h-3 rounded-r-[4px] bg-holdout" style={{ width: `${Math.max(2, (100 * r.value) / max)}%` }} />
                <span className="tabular text-paper">{r.value}{r.total !== undefined ? `/${r.total}` : ""}{unit}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </figure>
  );
}

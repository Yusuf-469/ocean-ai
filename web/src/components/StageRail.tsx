import { motion } from "framer-motion";
import { useEffect, useRef } from "react";
import { ForgeEvent, Stage, STAGES, StageState } from "../lib/api";
import { Status } from "./Status";

interface StageRailProps {
  stages: Record<Stage, StageState>;
  selected: Stage;
  onSelect: (stage: Stage) => void;
  tiles: ForgeEvent[];
}

// The 2D forge line. It is the accessible control for the workspace and the
// mobile layout, and it only changes when real stage events arrive.
export function StageRail({ stages, selected, onSelect, tiles }: StageRailProps) {
  return (
    <nav aria-label="Forge stages">
      <ol className="flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible">
        {STAGES.map((stage, index) => {
          const state = stages[stage.id];
          const active = selected === stage.id;
          return (
            <li key={stage.id} className="shrink-0">
              <button
                type="button"
                onClick={() => onSelect(stage.id)}
                aria-current={active ? "step" : undefined}
                className={`group relative flex min-h-[44px] w-full items-center gap-3 rounded-panel px-3 py-2 text-left transition-colors duration-[120ms] ${
                  active ? "bg-bulkhead" : "hover:bg-bulkhead/60"
                }`}
              >
                {active && (
                  <motion.span layoutId="rail-marker" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-paper"
                    transition={{ type: "spring", stiffness: 260, damping: 28 }} />
                )}
                <span className="tabular w-4 text-[13px] text-paper-dim">{index + 1}</span>
                <span className={`flex-1 whitespace-nowrap ${state === "pending" ? "text-paper-dim" : "text-paper"}`}>
                  {stage.label}
                </span>
                <Status state={state} compact />
              </button>
              {stage.id === "quality_lab" && tiles.length > 0 && <CaseStrip tiles={tiles} />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

// One tile per scored case. This is the only progress bar in the app, and it is literal.
function CaseStrip({ tiles }: { tiles: ForgeEvent[] }) {
  const passed = tiles.filter((t) => t.passed).length;
  const seen = useRef(0); // tiles already on screen; only newcomers animate, in arrival order
  const before = seen.current;
  useEffect(() => { seen.current = tiles.length; });
  return (
    <div className="hidden px-3 pb-2 pl-10 lg:block">
      <div className="flex flex-wrap gap-[3px] [perspective:400px]" role="img" aria-label={`${passed} of ${tiles.length} tests passed so far`}>
        {tiles.map((t, i) => (
          <motion.span
            key={`${t.iteration}-${t.case_id}`}
            initial={{ rotateY: 90, opacity: 0 }}
            animate={{ rotateY: 0, opacity: 1 }}
            transition={{ duration: 0.24, delay: i >= before ? Math.min(i - before, 40) * 0.02 : 0 }}
            title={`${t.case_id}: ${t.passed ? "passed" : `failed (${t.category ?? "?"})`}`}
            className={`h-2.5 w-2.5 rounded-[2px] ${t.passed ? "bg-verified" : "bg-oxide"}`}
          />
        ))}
      </div>
      <p className="tabular mt-1 text-[13px] text-paper-dim">{passed}/{tiles.length} passed</p>
    </div>
  );
}

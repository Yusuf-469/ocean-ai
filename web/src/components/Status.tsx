import { CheckCircle2, CircleDashed, LoaderCircle, XCircle } from "lucide-react";
import { StageState } from "../lib/api";

// Status is never colour alone: icon + word, every time.
const LOOK: Record<StageState, { icon: typeof CheckCircle2; word: string; tone: string }> = {
  passed: { icon: CheckCircle2, word: "Passed", tone: "text-verified" },
  failed: { icon: XCircle, word: "Failed", tone: "text-oxide" },
  running: { icon: LoaderCircle, word: "Running", tone: "text-heat" },
  pending: { icon: CircleDashed, word: "Pending", tone: "text-idle" },
};

interface StatusProps {
  state: StageState;
  label?: string;
  compact?: boolean;
}

export function Status({ state, label, compact }: StatusProps) {
  const { icon: Icon, word, tone } = LOOK[state];
  return (
    <span className={`inline-flex items-center gap-1.5 ${tone}`}>
      <Icon size={16} aria-hidden className={state === "running" ? "animate-spin [animation-duration:2s]" : ""} />
      {compact ? <span className="sr-only">{word}</span> : <span className="text-[13px] leading-5">{label ?? word}</span>}
    </span>
  );
}

export function PassFail({ passed }: { passed: boolean }) {
  return <Status state={passed ? "passed" : "failed"} />;
}

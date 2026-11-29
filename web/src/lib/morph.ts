import type { MouseEvent } from "react";
import { flushSync } from "react-dom";
import type { NavigateFunction } from "react-router-dom";

// View-transition name for a run's title, shared by its Yard row and its workspace header.
export const runTitle = (runId: string) => `run-${runId.replace(/[^a-zA-Z0-9_-]/g, "-")}`;

// Navigate with a page morph where the browser supports it; otherwise (or with reduced motion,
// or a modified click that should open a new tab) leave the click to the plain link.
export function morphTo(event: MouseEvent, navigate: NavigateFunction, to: string, state?: unknown) {
  const plainClick = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  if (!plainClick || !document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();
  document.startViewTransition(() => flushSync(() => navigate(to, { state })));
}

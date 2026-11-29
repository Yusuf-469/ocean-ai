import { ReactNode, useRef } from "react";

const PULL = 6; // px, the most a button drifts toward the pointer (UI.md: at most 6px)
const CAN_PULL = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

// Wraps a primary button so it leans a few pixels toward the pointer; does nothing on touch
// or with reduced motion. Transform only, so it never moves layout.
export function Magnetic({ children }: { children: ReactNode }) {
  const box = useRef<HTMLSpanElement>(null);
  const move = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el || !window.matchMedia(CAN_PULL).matches) return;
    const r = el.getBoundingClientRect();
    const dx = ((e.clientX - r.left) / r.width - 0.5) * 2 * PULL;
    const dy = ((e.clientY - r.top) / r.height - 0.5) * 2 * PULL;
    el.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
  };
  const reset = () => box.current && (box.current.style.transform = "");
  return (
    <span ref={box} onPointerMove={move} onPointerLeave={reset}
      className="inline-block transition-transform duration-[220ms] ease-forge">
      {children}
    </span>
  );
}

import { useEffect, useState } from "react";
import { Scramble } from "./Scramble";

const MIN_MS = 1100; // long enough for the title to lock in, like the portfolio's boot screen
const SEEN = "forgeai-booted";

function seen(): boolean {
  try { return sessionStorage.getItem(SEEN) === "1"; } catch { return false; }
}

// Full-screen boot card shown once per visit while the fonts load, then faded away.
export function Boot() {
  const [phase, setPhase] = useState<"on" | "fading" | "off">(() => (seen() ? "off" : "on"));
  useEffect(() => {
    if (seen()) return;
    let fade = 0;
    let gone = 0;
    const started = performance.now();
    document.fonts.ready.then(() => {
      fade = window.setTimeout(() => {
        setPhase("fading");
        try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode: boot again next time */ }
        gone = window.setTimeout(() => setPhase("off"), 600);
      }, Math.max(0, MIN_MS - (performance.now() - started)));
    });
    // runs once: re-running on the phase change would cancel the timer that removes the screen
    return () => { window.clearTimeout(fade); window.clearTimeout(gone); };
  }, []);

  if (phase === "off") return null;
  return (
    <div aria-hidden className={`fixed inset-0 z-[70] grid place-items-center bg-hull transition-opacity duration-[600ms] ${phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"}`}>
      <div className="text-center">
        <p className="font-display text-[clamp(40px,7vw,72px)] font-extrabold leading-none"><Scramble text="ForgeAI" /></p>
        <p className="mt-4 text-[12px] uppercase tracking-[0.3em] text-paper-dim">
          Booting the forge line <span className="boot-caret">_</span>
        </p>
        <div className="boot-bar mx-auto mt-5 h-px w-48 overflow-hidden bg-seam"><i /></div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";
const FRAME_MS = 34;

// The portfolio's signal-lock text: each letter flickers through glyphs, then settles left to right.
// Screen readers get the real text; Doto is monospaced, so the flicker never shifts layout.
export function Scramble({ text }: { text: string }) {
  const [shown, setShown] = useState(text);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(text);
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      setShown(Array.from(text, (ch, i) =>
        ch === " " || frame > 6 + i * 1.4 ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]).join(""));
      if (frame > 6 + text.length * 1.4) window.clearInterval(timer);
    }, FRAME_MS);
    return () => window.clearInterval(timer);
  }, [text]);
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden>{shown}</span>
    </>
  );
}

import { useSyncExternalStore } from "react";

// 3D wherever WebGL is available and there is room for it (>= 900px); otherwise the 2D rail.
// Like the portfolio, the scroll-driven scenes don't depend on reduce-motion: they move only when the
// reader scrolls. Only the endless ambient loops (grain, tracking band, floor) stop for it, in index.css.
const QUERY = "(min-width: 900px)";
const hasWebGL = (() => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
})();

export function useForgeLine3D(): boolean {
  const roomy = useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(QUERY);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(QUERY).matches,
  );
  return hasWebGL && roomy;
}

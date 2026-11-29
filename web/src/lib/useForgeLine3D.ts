import { useSyncExternalStore } from "react";

// 3D only where it helps: WebGL available, room for it (>= 900px), and motion allowed. Otherwise the 2D rail.
const QUERY = "(min-width: 900px) and (prefers-reduced-motion: no-preference)";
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

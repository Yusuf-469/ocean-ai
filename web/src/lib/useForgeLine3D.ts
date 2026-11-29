// 3D everywhere, on every screen size and regardless of reduce-motion, like the portfolio.
// The 2D rail is only the fallback for a browser with no WebGL at all.
const hasWebGL = (() => {
  try {
    const canvas = document.createElement("canvas");
    return !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    return false;
  }
})();

export function useForgeLine3D(): boolean {
  return hasWebGL;
}

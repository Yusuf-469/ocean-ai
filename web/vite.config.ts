import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// `vite build --mode static`: the server-free build that reads public/data/ (see api/export_static.py)
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: { proxy: { "/api": "http://127.0.0.1:8000" } },
  define: mode === "static" ? { "import.meta.env.VITE_STATIC": JSON.stringify("1") } : {},
}));

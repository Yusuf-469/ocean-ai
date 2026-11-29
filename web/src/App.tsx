import { lazy, Suspense } from "react";
import { Link, Navigate, NavLink, Route, Routes } from "react-router-dom";
import { Boot } from "./components/Boot";
import { Chat } from "./pages/Chat";
import { NewRun } from "./pages/NewRun";
import { Quality } from "./pages/Quality";
import { Release } from "./pages/Release";
import { Workspace } from "./pages/Workspace";
import { Yard } from "./pages/Yard";

// the landing page pulls in GSAP and Lenis; nobody else needs them
const About = lazy(() => import("./pages/About").then((m) => ({ default: m.About })));

const NAV = [
  { to: "/yard", label: "Yard", end: true },
  { to: "/new", label: "New run", end: false },
  { to: "/chat", label: "Launch agent", end: false },
  { to: "/", label: "How it works", end: true },
];

export function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-50 focus:bg-bulkhead focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-seam bg-hull/80 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center gap-6 px-4 lg:px-6">
          <Link to="/" className="flex min-h-[44px] items-center gap-2 font-display text-[22px] font-extrabold tracking-wide">
            ForgeAI <span aria-hidden className="h-1.5 w-1.5 bg-heat shadow-[0_0_8px_rgb(var(--heat))]" />
          </Link>
          <nav aria-label="Main" className="flex min-w-0 gap-1 overflow-x-auto">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end}
                className={({ isActive }) =>
                  `cmd flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-3 text-[13px] transition-colors duration-[120ms] ${
                    isActive ? "text-paper" : "text-paper-dim hover:text-paper"}`}>
                {({ isActive }) => <span className={isActive ? "underline decoration-heat decoration-2 underline-offset-[6px]" : ""}>{item.label}</span>}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <div className="floor" aria-hidden />
      <main id="main" className="relative z-[1] flex-1">
        <Routes>
          <Route path="/" element={<Suspense fallback={null}><About /></Suspense>} />
          <Route path="/about" element={<Navigate to="/" replace />} />
          <Route path="/yard" element={<Yard />} />
          <Route path="/new" element={<NewRun />} />
          <Route path="/runs/:id" element={<Workspace />} />
          <Route path="/runs/:id/quality" element={<Quality />} />
          <Route path="/runs/:id/release" element={<Release />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/chat/:id" element={<Chat />} />
          <Route path="*" element={<p className="p-8 text-paper-dim">Nothing at this address. <Link className="underline" to="/yard">Back to the yard</Link>.</p>} />
        </Routes>
      </main>
      <Boot />
      <div className="crt" aria-hidden><div className="crt-grain" /><div className="crt-band" /></div>
    </div>
  );
}

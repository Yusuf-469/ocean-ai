// Typed access to the FastAPI layer. Every screen reads through here.

export type Stage = "intake" | "requirements" | "blueprint" | "test_forge" | "quality_lab" | "repair_loop" | "ship";
export const STAGES: { id: Stage; label: string }[] = [
  { id: "intake", label: "Intake" },
  { id: "requirements", label: "Data readiness" },
  { id: "blueprint", label: "Blueprint" },
  { id: "test_forge", label: "Test forge" },
  { id: "quality_lab", label: "Quality lab" },
  { id: "repair_loop", label: "Repair loop" },
  { id: "ship", label: "Ship" },
];

export type StageState = "pending" | "running" | "passed" | "failed";

export interface Score { passed: number; total: number; ci95?: [number, number] }

export interface RunSummary {
  run_id: string;
  name: string;
  status: "shipped" | "failed" | "running" | "stopped";
  stages: Record<Stage, StageState>;
  started: string | null;
  brief: string;
  mode: string | null;
  holdout: Score | null;
  iterations: number;
  live: boolean;
}

export type ForgeEvent = { type: string; ts: string; stage?: Stage; [key: string]: any };

export interface AgentAnswer {
  answer: string;
  citations: string[];
  refused: boolean;
  refusal_reason: string | null;
  clarification_question: string | null;
  tools_used: string[];
}

export interface Retrieved { chunk_id: string; doc: string; location: string; score: number; dense: number; text: string }
export interface ToolCall { tool: string; input: any; output: any }
export interface Turn { answer: AgentAnswer; retrieved: Retrieved[]; tool_calls: ToolCall[]; flags: string[] }

export interface CaseResult {
  case_id: string; kind: string; split: string; question: string; answer: AgentAnswer;
  retrieved: Retrieved[]; tool_calls: ToolCall[]; flags: string[]; checks: Record<string, any>;
  fact_hits: boolean[]; judge: any; passed: boolean; category: string | null; reason: string;
}

export interface EvalCase {
  id: string; kind: string; question: string; expected_docs: string[]; key_facts: string[];
  should_refuse: boolean; expected_tools: string[]; split: string; provenance: Record<string, any>;
}

export interface AgentCard {
  run_id: string; name: string; description: string; version: number; tools: string[]; sources: string[];
  holdout: Score | null;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`;
    try {
      const body = await response.json();
      if (body.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
    } catch { /* not JSON */ }
    throw new Error(detail);
  }
  const type = response.headers.get("content-type") ?? "";
  return (type.includes("json") ? response.json() : response.text()) as Promise<T>;
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  runs: () => request<RunSummary[]>("/api/runs"),
  run: (id: string) => request<RunSummary>(`/api/runs/${id}`),
  artifact: <T = any>(id: string, name: string) => request<T>(`/api/runs/${id}/artifacts/${name}`),
  artifacts: (id: string) => request<string[]>(`/api/runs/${id}/artifacts`),
  demos: () => request<{ id: string; brief: string; files: string[] }[]>("/api/demos"),
  inventory: (form: FormData) => request<any[]>("/api/inventory", { method: "POST", body: form }),
  start: (form: FormData) => request<{ run_id: string }>("/api/runs", { method: "POST", body: form }),
  answer: (id: string, answers: Record<string, string>) => request(`/api/runs/${id}/answers`, post({ answers })),
  approve: (id: string) => request(`/api/runs/${id}/approve`, post(null)),
  agents: () => request<AgentCard[]>("/api/agents"),
  chat: (id: string, question: string, history: { role: string; content: string }[]) =>
    request<Turn>(`/api/agents/${id}/chat`, post({ question, history })),
  flag: (id: string, question: string, answer: string) => request(`/api/agents/${id}/flag`, post({ question, answer })),
  downloadUrl: (id: string) => `/api/runs/${id}/download`,
};

export const pct = (s: Score | null | undefined) => (s && s.total ? Math.round((100 * s.passed) / s.total) : null);

export const parseScore = (text: string): Score => {
  const match = /(\d+)\/(\d+)/.exec(text ?? "");
  return match ? { passed: Number(match[1]), total: Number(match[2]) } : { passed: 0, total: 0 };
};

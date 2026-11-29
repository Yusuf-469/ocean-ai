"""Data shapes that cross a stage boundary. Each stage validates what it reads."""

from typing import Annotated, Literal

from pydantic import BaseModel, BeforeValidator, Field


def _as_text(value) -> str:
    """Small models sometimes nest a text field ({"tone": ..., "length": ...}). Flatten it."""
    if value is None:
        return ""
    if isinstance(value, dict):
        return "\n".join(f"{k}: {_as_text(v)}" for k, v in value.items())
    if isinstance(value, list):
        return "\n".join(f"- {_as_text(v)}" for v in value)
    return str(value)


def _as_text_list(value) -> list[str]:
    if value is None:
        return []
    if isinstance(value, (str, int, float)):
        return [str(value)]
    if isinstance(value, dict):
        return [_as_text(v) for v in value.values()]
    return [_as_text(v) for v in value]


# for fields filled by a model: accept the near-misses, store plain text
Text = Annotated[str, BeforeValidator(_as_text)]
TextList = Annotated[list[str], BeforeValidator(_as_text_list)]

Coverage = Literal["supported", "partial", "unsupported"]
CaseKind = Literal["answerable", "multi_doc", "ambiguous", "out_of_scope", "gap", "tool_use", "injection"]
FailureCategory = Literal["retrieval_miss", "wrong_refusal", "hallucination", "prompt_defect", "test_defect"]


# ---- documents ------------------------------------------------------------


class Chunk(BaseModel):
    id: str  # "<doc>#<n>", stable for a given chunking setting
    doc: str
    text: str
    location: str = ""  # "page 3" or "row 41"


class DocRecord(BaseModel):
    name: str
    kind: str
    status: Literal["ok", "empty", "unreadable", "skipped"]
    detail: str = ""
    pages: int = 0
    rows: int = 0
    columns: list[str] = []
    chars: int = 0
    sha256: str = ""
    headings: list[str] = []


# ---- requirements ---------------------------------------------------------


class Evidence(BaseModel):
    doc: str
    chunk_id: str
    quote: str
    verified: bool = False


class Topic(BaseModel):
    topic: str
    brief_quote: str = ""
    coverage: Coverage = "unsupported"
    evidence: list[Evidence] = []
    note: str = ""


class Assumption(BaseModel):
    question: str
    answer: str
    answered_by: Literal["user", "auto"]
    basis: str = ""


class Requirements(BaseModel):
    agent_name: str
    purpose: str
    audience: str
    tone: str
    in_scope: list[str] = []
    out_of_scope: list[str] = []
    must_answer: list[Topic] = []
    must_refuse: list[str] = []
    constraints: list[str] = []
    capability_needs: list[str] = []
    assumptions: list[Assumption] = []
    unsupported_requests: list[str] = []
    risks: list[str] = []


# ---- agent definition -----------------------------------------------------


class PromptSections(BaseModel):
    role: str
    scope: str
    grounding_rules: str
    refusal_policy: str
    style: str
    output_format: str

    def render(self) -> str:
        parts = [
            ("Role", self.role),
            ("Scope", self.scope),
            ("Grounding rules", self.grounding_rules),
            ("Refusal policy", self.refusal_policy),
            ("Style", self.style),
            ("Output format", self.output_format),
        ]
        return "\n\n".join(f"## {title}\n{body.strip()}" for title, body in parts)


class Chunking(BaseModel):
    size: int = 900
    overlap: int = 150


class Retrieval(BaseModel):
    top_k: int = 5
    min_score: float = 0.25  # cosine of the best dense hit; below it the runtime refuses
    bm25_weight: float = 0.4
    query_rewrite: bool = False
    per_doc_cap: int = 3


class Knowledge(BaseModel):
    docs_dir: str = "docs"  # relative to the definition file
    sources: list[str] = []
    chunking: Chunking = Chunking()
    retrieval: Retrieval = Retrieval()
    tables: dict[str, list[str]] = {}  # csv name -> columns, for csv_lookup


class ToolRef(BaseModel):
    name: str
    reason: str
    requirement_ref: str


class ModelSettings(BaseModel):
    provider: str
    name: str
    temperature: float = 0.0
    max_tokens: int = 700


class AgentDefinition(BaseModel):
    schema_version: str = "1"
    version: int = 0
    name: str
    description: str
    prompt_sections: PromptSections
    knowledge: Knowledge
    tools: list[ToolRef] = []
    output_contract: dict = {}
    model: ModelSettings
    changelog: list[str] = []
    provenance: dict[str, str] = {}

    def system_prompt(self) -> str:
        return self.prompt_sections.render()


class AgentAnswer(BaseModel):
    """The output contract. Every reply the runtime returns has this shape."""

    answer: str
    citations: list[str] = []
    refused: bool = False
    refusal_reason: str | None = None
    clarification_question: str | None = None
    tools_used: list[str] = []


# ---- evaluation -----------------------------------------------------------


class EvalCase(BaseModel):
    id: str
    kind: CaseKind
    question: str
    expected_docs: list[str] = []
    key_facts: list[str] = []
    should_refuse: bool = False
    expected_tools: list[str] = []
    split: Literal["dev", "holdout"] = "dev"
    provenance: dict = {}


class CaseResult(BaseModel):
    case_id: str
    kind: CaseKind
    split: str
    question: str
    answer: dict
    retrieved: list[dict] = []
    tool_calls: list[dict] = []
    flags: list[str] = []
    checks: dict = {}
    fact_hits: list[bool] = []
    judge: dict | None = None
    passed: bool = False
    category: FailureCategory | None = None
    reason: str = ""


class Patch(BaseModel):
    category: str
    field: str
    old: str
    new: str
    rationale: str
    targets: list[str] = []


class IterationLog(BaseModel):
    iteration: int
    categories: dict[str, int] = {}
    selection: str = ""  # why the rules picked this patch; the rules decide, never the diagnosis
    diagnosis: str = ""  # the critic model's explanation of the failures, for the reader only
    patch: Patch | None = None
    dev_before: str = ""
    dev_after: str = ""
    holdout_before: str = ""
    holdout_after: str = ""
    newly_passing: list[str] = []
    newly_failing: list[str] = []
    accepted: bool = False
    decision: str = ""
    calls: int = 0
    tokens: int = 0
    seconds: float = 0.0
    definition_version: int = 0


class FailureNote(BaseModel):
    """What the LLM critic writes. It explains; rules decide the category."""

    diagnosis: str = Field(default="", max_length=1200)

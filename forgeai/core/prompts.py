"""Prompt registry.

Every prompt the factory sends lives in forgeai/prompts/<id>.txt with a small
header (id, version, role). The registry hands back the filled-in text plus a
stamp like "evalgen_answerable@v2:1a2b3c4d", and that stamp is written into
every artifact and trace line the prompt produced. If someone edits a prompt,
old artifacts still say exactly which wording made them.
"""

import hashlib
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

PROMPT_DIR = Path(__file__).resolve().parent.parent / "prompts"


@dataclass(frozen=True)
class Prompt:
    id: str
    version: str
    role: str
    body: str

    @property
    def stamp(self) -> str:
        digest = hashlib.sha256(self.body.encode()).hexdigest()[:8]
        return f"{self.id}@v{self.version}:{digest}"

    def fill(self, **values: object) -> str:
        # {{name}} placeholders, so JSON examples with single braces stay untouched
        text = self.body
        for name, value in values.items():
            text = text.replace("{{" + name + "}}", str(value))
        if "{{" in text:
            missing = text[text.index("{{") : text.index("}}", text.index("{{")) + 2]
            raise KeyError(f"prompt {self.id} still has an unfilled placeholder {missing}")
        return text


@lru_cache(maxsize=None)
def get_prompt(prompt_id: str) -> Prompt:
    path = PROMPT_DIR / f"{prompt_id}.txt"
    raw = path.read_text(encoding="utf-8")
    header, _, body = raw.partition("\n---\n")
    meta = dict(line.split(":", 1) for line in header.strip().splitlines())
    meta = {key.strip(): value.strip() for key, value in meta.items()}
    if meta.get("id") != prompt_id:
        raise ValueError(f"{path.name}: header id '{meta.get('id')}' does not match the file name")
    return Prompt(id=prompt_id, version=meta.get("version", "1"), role=meta.get("role", ""), body=body.strip())


def all_prompts() -> list[Prompt]:
    return [get_prompt(path.stem) for path in sorted(PROMPT_DIR.glob("*.txt"))]

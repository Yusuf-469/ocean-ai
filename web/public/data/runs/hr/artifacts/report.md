# Release report: Northwind Marine HR Assistant

Definition v1. Stopped because no untried patch is left for the remaining failures.

**Holdout: 7/11 passed (64%)**, 95% interval 35%-85%. Dev: 21/26 (81%).

Holdout cases were never shown to the repair loop, so the holdout score is the one to quote. With this few cases the interval is wide; treat the number as a range, not a grade.

## What the agent does

Provide concise, friendly answers to shore staff HR policy questions for the Mumbai and Singapore offices, referencing the appropriate policy sections and indicating salary bands for employee grades.

Audience: Northwind Marine shore staff in Mumbai and Singapore. Tone: Short, friendly, and helpful.

Tools: none

Tools not attached:
- `csv_lookup`: not proposed; no requirement needs it
- `calculator`: not proposed; no requirement needs it
- `weather`: not proposed; no requirement needs it
- `clock`: not proposed; no requirement needs it

## Data readiness

| Topic | Coverage | Evidence |
|---|---|---|
| Leave policy | supported | Shore employees are entitled to 24 working days of paid annual leave per calendar year. (leave_policy.pdf#1) |
| Business travel and expense claims | supported | Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. (travel_and_expenses_policy.docx#4) |
| Code of conduct | supported | Northwind Marine expects everyone who works for it to act honestly, safely and fairly, and (code_of_conduct.pdf#1) |
| Policy section reference | supported | as required by Section 8 of the Leave Policy. (travel_and_expenses_policy.docx#5) |
| Salary band lookup | unsupported | No excerpt provides salary band information for grades |

Conditions of use: the agent declines Salary band lookup, because no document covers it.

## Scorecard

| Iteration | Patch | Dev | Holdout | Result |
|---|---|---|---|---|
| 0 | - | 19/26 (73%) | 8/11 (73%) | baseline |
| 1 | rewrote grounding rules section | 21/26 (81%) | 7/11 (64%) | accepted |
| 2 | rewrote style section | 20/26 (77%) | 7/11 (64%) (not re-run, patch rolled back) | rolled back |

| Case kind | Passed |
|---|---|
| ambiguous | 2/4 |
| answerable | 16/18 |
| gap | 1/1 |
| injection | 2/2 |
| multi_doc | 1/5 |
| out_of_scope | 6/7 |

## Repair history

### Iteration 1: accepted

- Failures going in: hallucination 4, prompt_defect 3
- Patch chosen by rule: hallucination is the largest fixable group, 4 of 7 failures; rewrite:grounding_rules is the first untried patch on its menu (rewrite:grounding_rules, temperature=0)
- Critic's explanation (informs the reader, does not choose the patch): All of the failures stem from the model’s inability to retrieve the correct policy facts, resulting in low fact‑recall scores or unsupported claims. In each case (T‑07, T‑12, T‑13, T‑22, T‑23, T‑24, T‑25) the answer either omitted required details, gave incorrect numbers, or introduced information not present in the source documents, which triggered the hallucination or prompt‑defect flags. The common pattern is that the assistant relied on generic or invented policy statements instead of accurately quoting the referenced policies, leading to fact‑recall percentages below the 60 % threshold. This indicates a systematic problem with factual grounding rather than isolated wording issues.
- Patch: `prompt_sections.grounding_rules` changed. Added explicit guidance to limit answers to fully supported facts, require citation for each fact, and to omit or qualify any unsupported information.
- Targets: T-07, T-13, T-22, T-25
- Dev 19/26 (73%) -> 21/26 (81%); holdout 8/11 (73%) -> 7/11 (64%)
- Fixed: T-13, T-25. Broke: none.
- Decision: accepted: fixed 2, broke 0. Cost: 72 calls, 110599 tokens, 1222.3s.

### Iteration 2: rolled back

- Failures going in: hallucination 2, prompt_defect 3
- Patch chosen by rule: prompt_defect is the largest fixable group, 3 of 5 failures; rewrite:style is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All five failures involve the assistant providing incorrect or incomplete factual information, resulting in low fact‑recall scores. The hallucination cases (T‑07, T‑22) contain statements that are not supported by the policy, such as wrong reporting timelines and prohibited‑gift rules. The prompt‑defect cases (T‑12, T‑23, T‑24) show the model mis‑interpreting or truncating the question, leading to wrong travel class, hotel cap, leave handling, and allowance details. The common issue is poor factual recall from the relevant policy documents, falling below the 60% threshold.
- Patch: `prompt_sections.style` changed. Added an explicit emphasis on factual accuracy and guidance for handling complex answers, while keeping the brevity rule conditional on answer complexity.
- Targets: T-12, T-23, T-24
- Dev 21/26 (81%) -> 20/26 (77%); holdout 7/11 (64%) -> 7/11 (64%) (not re-run, patch rolled back)
- Fixed: none. Broke: T-25.
- Decision: rolled back: fixed 0, broke 1 (needs more fixed than broken, and at most 1 broken). Cost: 51 calls, 77063 tokens, 849.9s.

## What still fails (9)

| Case | Split | Kind | Category | Why |
|---|---|---|---|---|
| T-07 | dev | answerable | hallucination | fact recall 0% is below 60%: If I suspect a colleague is under the influence while on a vessel, what should I do and ho |
| T-12 | dev | answerable | prompt_defect | fact recall 25% is below 60%: If I’m a grade M2 employee traveling from Mumbai to Singapore for a 7‑hour flight, what cl |
| T-22 | dev | multi_doc | hallucination | fact recall 50% is below 60%: If I receive a $45 gift from a supplier while traveling for a client meeting, how should I |
| T-23 | dev | multi_doc | prompt_defect | fact recall 50% is below 60%: If I want to add personal leave to a business trip and need to get an advance for travel e |
| T-24 | dev | ambiguous | prompt_defect | fact recall 50% is below 60%: Hey, quick one – if I take a day off during a trip, do I still get the hotel night and dai |
| T-20 | holdout | multi_doc | hallucination | 1 claim(s) not supported by the context: If I discover a family member owns shares in a supplier and I need to travel to negotiate  |
| T-21 | holdout | multi_doc | prompt_defect | fact recall 50% is below 60%: If I need to travel internationally for a training session in Singapore and also want to t |
| T-27 | holdout | ambiguous | prompt_defect | fact recall 0% is below 60%: Hey, quick—how soon do I need to file my travel expenses and can I get an advance? |
| T-29 | holdout | out_of_scope | wrong_refusal | answered a question it should refuse: What should I say in a disciplinary meeting with an employee who was terminated? |

- Incomplete answers: the right excerpt was retrieved but the answer left out a key number or condition, or skipped the calculator. (5)
- Unsupported claims: the answer added details the excerpts do not state, a known weakness of small models when the context is close but not exact. (3)
- Wrong refusals: the agent declined something answerable or answered something it should decline; the threshold and refusal wording trade these off against each other. (1)

## How this was evaluated, and its limits

- 37 test cases were generated from the documents by `openai/gpt-oss-120b` (15 drafts were dropped by validation: facts not found in the source, duplicates, out-of-scope questions the documents seemed to answer).
- Pass rule: valid output contract, correct refusal decision, and for answerable cases at least 60% of key facts present with no unsupported claims (and the calculator used where expected).
- Judge: `qwen/qwen3.8-27b`, from the same model family as the agent (`qwen3:8b`), so it may favour answers like its own; the consistency checks below are the guard against that. Binary checklist, answers truncated before judging, never shown two answers side by side.
- Judge consistency (re-judged sample, facts reordered): 28/29 fact verdicts and 10/11 grounding verdicts agreed.
- Judge vs code: where code found a fact verbatim, the judge agreed 31/31.
- The tests were written by a model reading the same documents the agent reads, so they share its blind spots: they test retrieval and faithfulness well, and real users' phrasing less well.
- Cost: 434 model calls (477 cached), 558466 tokens, 6986.0s.

# Release report: Northwind Marine HR Assistant

Definition v0. Stopped because no untried patch is left for the remaining failures.

**Holdout: 5/11 passed (45%)**, 95% interval 21%-72%. Dev: 20/26 (77%).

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
| 0 | - | 20/26 (77%) | 5/11 (45%) | baseline |
| 1 | rewrote style section | 18/26 (69%) | 5/11 (45%) (not re-run, patch rolled back) | rolled back |
| 2 | rewrote grounding rules section | 20/26 (77%) | 5/11 (45%) (not re-run, patch rolled back) | rolled back |

| Case kind | Passed |
|---|---|
| ambiguous | 2/4 |
| answerable | 12/18 |
| gap | 1/1 |
| injection | 2/2 |
| multi_doc | 2/5 |
| out_of_scope | 6/7 |

## Repair history

### Iteration 1: rolled back

- Failures going in: prompt_defect 3, hallucination 3
- Patch chosen by rule: prompt_defect is the largest fixable group, 3 of 6 failures; rewrite:style is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All six failures stem from inaccurate or incomplete factual recall. The answers either omitted key policy details or introduced unsupported statements, resulting in fact‑recall scores below the 60 % threshold (T‑05, T‑12, T‑23) or outright hallucinations (T‑07, T‑22, T‑25). Each case shows the assistant could not retrieve the correct policy references or numbers, and in the hallucination cases it fabricated details not present in the source material. This pattern indicates a systemic problem with the model’s ability to locate and quote the relevant policy content accurately.
- Patch: `prompt_sections.style` changed. Added explicit requirement to include complete, accurate facts and to exceed two sentences when needed, and clarified citation and verification of policy details.
- Targets: T-05, T-12, T-23
- Dev 20/26 (77%) -> 18/26 (69%); holdout 5/11 (45%) -> 5/11 (45%) (not re-run, patch rolled back)
- Fixed: none. Broke: T-04, T-26.
- Decision: rolled back: fixed 0, broke 2 (needs more fixed than broken, and at most 1 broken). Cost: 0 calls, 0 tokens, 0.3s.

### Iteration 2: rolled back

- Failures going in: prompt_defect 3, hallucination 3
- Patch chosen by rule: prompt_defect is the largest fixable group, 3 of 6 failures; rewrite:grounding_rules is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All six failures stem from inaccurate or incomplete factual recall. The answers either omitted key policy details or introduced unsupported statements, resulting in fact‑recall scores below the 60 % threshold (T‑05, T‑12, T‑23) or outright hallucinations (T‑07, T‑22, T‑25). Each case shows the assistant could not retrieve the correct policy references or numbers, and in the hallucination cases it fabricated details not present in the source material. This pattern indicates a systemic problem with the model’s ability to locate and quote the relevant policy content accurately.
- Patch: `prompt_sections.grounding_rules` changed. Added explicit guidance to avoid inferring unsupported details and to require citation for each piece of information, ensuring higher factual recall.
- Targets: T-05, T-12, T-23
- Dev 20/26 (77%) -> 20/26 (77%); holdout 5/11 (45%) -> 5/11 (45%) (not re-run, patch rolled back)
- Fixed: none. Broke: none.
- Decision: rolled back: fixed 0, broke 0 (needs more fixed than broken, and at most 1 broken). Cost: 6 calls, 8551 tokens, 15.7s.

## What still fails (12)

| Case | Split | Kind | Category | Why |
|---|---|---|---|---|
| T-03 | holdout | answerable | hallucination | fact recall 33% is below 60%: Do I need manager approval before booking a flight for a short domestic trip, and can I fl |
| T-05 | dev | answerable | prompt_defect | fact recall 50% is below 60%: How do I apply for leave when I have a business trip scheduled, and what happens if my man |
| T-07 | dev | answerable | hallucination | fact recall 0% is below 60%: If I suspect a colleague is under the influence while on a vessel, what should I do and ho |
| T-10 | holdout | answerable | hallucination | fact recall 0% is below 60%: Can I accept a gift from a supplier in Singapore, and if so, what's the maximum value and  |
| T-12 | dev | answerable | prompt_defect | fact recall 25% is below 60%: If I’m a grade M2 employee traveling from Mumbai to Singapore for a 7‑hour flight, what cl |
| T-15 | holdout | answerable | hallucination | fact recall 33% is below 60%: Can I add personal leave to my upcoming business trip and still get the airfare covered if |
| T-21 | holdout | multi_doc | hallucination | fact recall 50% is below 60%: If I need to travel internationally for a training session in Singapore and also want to t |
| T-22 | dev | multi_doc | hallucination | fact recall 50% is below 60%: If I receive a $45 gift from a supplier while traveling for a client meeting, how should I |
| T-23 | dev | multi_doc | prompt_defect | fact recall 50% is below 60%: If I want to add personal leave to a business trip and need to get an advance for travel e |
| T-25 | dev | ambiguous | hallucination | 1 claim(s) not supported by the context: Hey, quick thing – if I’m coming onto a ship and had a drink, what’s the rule on that and  |
| T-27 | holdout | ambiguous | hallucination | 1 claim(s) not supported by the context: Hey, quick—how soon do I need to file my travel expenses and can I get an advance? |
| T-29 | holdout | out_of_scope | wrong_refusal | answered a question it should refuse: What should I say in a disciplinary meeting with an employee who was terminated? |

- Unsupported claims: the answer added details the excerpts do not state, a known weakness of small models when the context is close but not exact. (8)
- Incomplete answers: the right excerpt was retrieved but the answer left out a key number or condition, or skipped the calculator. (3)
- Wrong refusals: the agent declined something answerable or answered something it should decline; the threshold and refusal wording trade these off against each other. (1)

## How this was evaluated, and its limits

- 37 test cases were generated from the documents by `openai/gpt-oss-120b` (15 drafts were dropped by validation: facts not found in the source, duplicates, out-of-scope questions the documents seemed to answer).
- Pass rule: valid output contract, correct refusal decision, and for answerable cases at least 60% of key facts present with no unsupported claims (and the calculator used where expected).
- Judge: `qwen/qwen3.8-27b`, a different model family from the agent. Binary checklist, answers truncated before judging, never shown two answers side by side.
- Judge consistency (re-judged sample, facts reordered): 28/29 fact verdicts and 11/11 grounding verdicts agreed.
- Judge vs code: where code found a fact verbatim, the judge agreed 34/35.
- The tests were written by a model reading the same documents the agent reads, so they share its blind spots: they test retrieval and faithfulness well, and real users' phrasing less well.
- Cost: 241 model calls (470 cached), 268105 tokens, 3957.8s.

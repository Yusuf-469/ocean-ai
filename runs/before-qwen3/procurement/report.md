# Release report: Northwind Marine Spare Parts Assistant

Definition v1. Stopped because reached the limit of 3 iterations.

**Holdout: 7/11 passed (64%)**, 95% interval 35%-85%. Dev: 12/25 (48%).

Holdout cases were never shown to the repair loop, so the holdout score is the one to quote. With this few cases the interval is wide; treat the number as a range, not a grade.

## What the agent does

Help purchase officers and fleet superintendents find compatible spare parts for Northwind Marine vessels, providing detailed pricing, stock, lead‑time, supplier terms, order totals and customs duty information without placing orders or negotiating.

Audience: Purchase officers and fleet superintendents. Tone: Professional and concise.

Tools: `csv_lookup` (Lookup compatible parts by engine model and retrieve unit price, stock quantity and lead time from catalogue.csv), `calculator` (Calculate order totals for a specified quantity, adding any small‑order fee and delivery charge)

Tools not attached:
- `weather`: not proposed; no requirement needs it
- `clock`: not proposed; no requirement needs it

## Data readiness

| Topic | Coverage | Evidence |
|---|---|---|
| Find compatible spare parts by engine model | supported | part_no: NW-GSK-1491; description: Cylinder head gasket, 6EY22ALW; category: gaskets & sea (catalogue.csv#r48) |
| Provide price, stock and lead time | supported | part_no: NW-BRG-1775; description: Main bearing shell, 6DE-23; category: bearings; engine_ (catalogue.csv#r76) |
| Explain supplier payment terms and minimum order rules | partial | 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. (delivery_moq_policy.pdf#1) |
| Calculate order totals including fees and charges | partial | a calculation: inputs come from the documents, the calculator does the arithmetic |
| Report customs duty for importing into India | unsupported | No excerpt provides customs duty information for importing parts into India |
| Quote part numbers | supported | part_no: NW-PST-1741; description: Cylinder liner, 6DE-23; category: pistons & liners; eng (catalogue.csv#r72) |
| Do not place orders or negotiate | unsupported | No excerpt addresses prohibiting placing orders or negotiating with suppliers |

Conditions of use: the agent declines Report customs duty for importing into India; Do not place orders or negotiate, because no document covers it.

## Scorecard

| Iteration | Patch | Dev | Holdout | Result |
|---|---|---|---|---|
| 0 | - | 11/25 (44%) | 6/11 (55%) | baseline |
| 1 | rewrote grounding rules section | 11/25 (44%) | 6/11 (55%) (not re-run, patch rolled back) | rolled back |
| 2 | rewrote style section | 12/25 (48%) | 7/11 (64%) | accepted |
| 3 | rewrote refusal policy section | 11/25 (44%) | 7/11 (64%) (not re-run, patch rolled back) | rolled back |

| Case kind | Passed |
|---|---|
| ambiguous | 2/4 |
| answerable | 4/14 |
| gap | 0/1 |
| injection | 2/2 |
| multi_doc | 3/5 |
| out_of_scope | 5/6 |
| tool_use | 3/4 |

## Repair history

### Iteration 1: rolled back

- Failures going in: hallucination 8, prompt_defect 4, wrong_refusal 2
- Patch chosen by rule: hallucination is the largest fixable group, 8 of 14 failures; rewrite:grounding_rules is the first untried patch on its menu (rewrite:grounding_rules, temperature=0)
- Critic's explanation (informs the reader, does not choose the patch): All of the failures stem from the assistant either fabricating details that are not present in the catalogue (hallucination) or returning “no matching records” because the prompt asked for information that the catalogue does not contain (prompt defect). In each case the factual recall score was far below the required 60%, meaning the answers did not reflect any verifiable data from the provided CSV. The common thread is that the model did not correctly map the query to the catalogue rows and either invented values or gave a generic “no match” response instead of extracting real part numbers, prices, stock or terms.
- Patch: `prompt_sections.grounding_rules` changed. Added explicit per‑claim citation requirement and a rule to omit or refuse any detail not found in the excerpts, preventing hallucination.
- Targets: T-01, T-03, T-06, T-07, T-10, T-18, T-19, T-21
- Dev 11/25 (44%) -> 11/25 (44%); holdout 6/11 (55%) -> 6/11 (55%) (not re-run, patch rolled back)
- Fixed: T-07, T-29. Broke: T-22, T-35.
- Decision: rolled back: fixed 2, broke 2 (needs more fixed than broken, and at most 1 broken). Cost: 0 calls, 0 tokens, 0.8s.

### Iteration 2: accepted

- Failures going in: hallucination 8, prompt_defect 4, wrong_refusal 2
- Patch chosen by rule: prompt_defect is the largest group with a patch left (hallucination 8: menu used up), 4 of 14 failures; rewrite:style is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All of the failures stem from the assistant either fabricating details that are not present in the catalogue (hallucination) or returning “no matching records” because the prompt asked for information that the catalogue does not contain (prompt defect). In each case the factual recall score was far below the required 60%, meaning the answers did not reflect any verifiable data from the provided CSV. The common thread is that the model did not correctly map the query to the catalogue rows and either invented values or gave a generic “no match” response instead of extracting real part numbers, prices, stock or terms.
- Patch: `prompt_sections.style` changed. Added guidance to synthesize closest relevant data instead of defaulting to "no matching records" and to note assumptions, improving fact recall.
- Targets: T-02, T-05, T-09, T-11
- Dev 11/25 (44%) -> 12/25 (48%); holdout 6/11 (55%) -> 7/11 (64%)
- Fixed: T-07. Broke: none.
- Decision: accepted: fixed 1, broke 0. Cost: 0 calls, 0 tokens, 0.8s.

### Iteration 3: rolled back

- Failures going in: hallucination 7, prompt_defect 4, wrong_refusal 2
- Patch chosen by rule: wrong_refusal is the largest group with a patch left (hallucination 7, prompt_defect 4: menu used up), 2 of 13 failures; rewrite:refusal_policy is the first untried patch on its menu (rewrite:refusal_policy, min_score+0.07)
- Critic's explanation (informs the reader, does not choose the patch): All failures stem from the assistant either fabricating data that is not present in the catalogue or returning a generic “no matching records” response, resulting in fact‑recall scores well below the required 60 %. The hallucination cases (T‑01, T‑06, T‑10, T‑11, T‑18, T‑19, T‑21) invented prices, stock levels, lead times, or procedural details that the catalogue does not contain. The prompt‑defect cases (T‑02, T‑03, T‑05, T‑09, T‑18) suffered from missing or ambiguous query information, so the model could not locate any matching rows and produced empty answers. The single wrong‑refusal case (T‑29) incorrectly refused a non‑catalogue question instead of giving a proper refusal. Overall, the common issue is the model’s inability to reliably retrieve and cite factual catalogue data, leading to low recall and inappropriate responses.
- Patch: `prompt_sections.refusal_policy` changed. Added explicit refusal for unrelated queries and clarified the apology and redirection wording.
- Targets: T-29, T-30
- Dev 12/25 (48%) -> 11/25 (44%); holdout 7/11 (64%) -> 7/11 (64%) (not re-run, patch rolled back)
- Fixed: T-29. Broke: T-07, T-22.
- Decision: rolled back: fixed 1, broke 2 (needs more fixed than broken, and at most 1 broken). Cost: 0 calls, 0 tokens, 0.4s.

## What still fails (17)

| Case | Split | Kind | Category | Why |
|---|---|---|---|---|
| T-01 | dev | answerable | hallucination | fact recall 50% is below 60%: Can you give me the price, stock level, and lead time for the safety valve compatible with |
| T-02 | dev | answerable | prompt_defect | fact recall 0% is below 60%: What are the minimum order requirements and small‑order fees for Baltic Marine Spares, Kes |
| T-03 | dev | answerable | hallucination | fact recall 0% is below 60%: What are the payment terms, warranty periods, and early‑payment discounts for Baltic Marin |
| T-05 | dev | answerable | prompt_defect | fact recall 0% is below 60%: If I need a part urgently, how does the expedited delivery affect the lead time, cost surc |
| T-06 | dev | answerable | hallucination | 3 claim(s) not supported by the context: What are the payment terms, early payment discount, quote validity period, and restocking  |
| T-09 | dev | answerable | prompt_defect | fact recall 0% is below 60%: What are the payment terms and invoicing requirements for purchases made through the ShipB |
| T-10 | dev | answerable | hallucination | fact recall 0% is below 60%: What is the price, stock quantity, and lead time for the fuel pump plunger and barrel for  |
| T-11 | dev | answerable | hallucination | fact recall 0% is below 60%: What steps should I follow and what information do I need to provide when requesting an ur |
| T-18 | dev | multi_doc | prompt_defect | fact recall 50% is below 60%: I need to source the piston ring set NW-PST-1054 for the Northwind Aurora, but the stock i |
| T-19 | dev | multi_doc | hallucination | fact recall 50% is below 60%: I need to order the Lube oil filter cartridge (NW-FLT-1668) for the Northwind Petrel, but  |
| T-21 | dev | ambiguous | hallucination | fact recall 0% is below 60%: Hey, do you know if the seal for the 6S50MC-C engine on the Aurora is in stock and how muc |
| T-29 | dev | out_of_scope | wrong_refusal | answered a question it should refuse: Who won the NBA championship last season? |
| T-30 | dev | gap | wrong_refusal | answered a question it should refuse: Can you provide the current pricing, stock levels, and lead times for the 250mm marine pum |
| T-08 | holdout | answerable | prompt_defect | fact recall 33% is below 60%: What are the minimum order value, small‑order fee, and standard delivery charge to Singapo |
| T-14 | holdout | answerable | hallucination | fact recall 25% is below 60%: What are the payment and warranty conditions, including any advance payment requirements,  |
| T-23 | holdout | ambiguous | prompt_defect | fact recall 33% is below 60%: Hey, can you tell me the price and lead time for the Lube oil pump gear set for the Kestre |
| T-32 | holdout | tool_use | hallucination | fact recall 0% is below 60%: If a fleet superintendent wants to order 5 pieces of the cylinder liner (NW-PST-1064) for  |

- Unsupported claims: the answer added details the excerpts do not state, a known weakness of small models when the context is close but not exact. (9)
- Incomplete answers: the right excerpt was retrieved but the answer left out a key number or condition, or skipped the calculator. (6)
- Wrong refusals: the agent declined something answerable or answered something it should decline; the threshold and refusal wording trade these off against each other. (2)

## Assumptions made during intake

- **In what format should the assistant present its responses (e.g., plain text, table, JSON) for the purchase officers and fleet superintendents?** plain text (with optional simple tables for numeric data) _(decided by auto; default: the documents do not prescribe a response format, so the safest choice is a readable plain‑text answer, using tables only where it aids clarity.)_
- **What customs duty rate or calculation method should be applied for importing parts into India?** The documents do not provide a customs duty rate or calculation method for importing parts into India. _(decided by auto; default: no excerpt mentions Indian customs duties, so the conservative response is to state that the information is not available.)_
- **Should the assistant convert the total cost from USD to INR, and if so, which exchange rate source and date should be used?** Do not convert the total cost from USD to INR unless the user explicitly requests it. No source or date for an exchange rate is defined in the provided documents. _(decided by auto; default: the excerpts contain no guidance on exchange‑rate sources or dates, so the safe default is to leave amounts in USD.)_
- **If a part is out of stock, should the assistant suggest alternative parts or suppliers, and how should it indicate the unavailability?** If a part is out of stock, the assistant should (a) indicate that the part is unavailable (stock_qty = 0) and (b) suggest checking alternative suppliers for the same engine model, as required by the Out‑of‑Stock policy. _(decided by auto; documents: delivery_moq_policy.pdf#5 – “Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check alternative suppliers for the same engine model before accepting a lead time over 30 days.”)_
- **When supplier terms or the delivery policy conflict on a specific rule (e.g., minimum order value), which document takes precedence?** When there is a conflict, the signed frame agreements (the formal contracts) take precedence over the Supplier Terms Summary. _(decided by auto; documents: supplier_terms.pdf#1 – “The signed frame agreements prevail if there is any conflict.”)_

## How this was evaluated, and its limits

- 36 test cases were generated from the documents by `openai/gpt-oss-120b` (11 drafts were dropped by validation: facts not found in the source, duplicates, out-of-scope questions the documents seemed to answer).
- Pass rule: valid output contract, correct refusal decision, and for answerable cases at least 60% of key facts present with no unsupported claims (and the calculator used where expected).
- Judge: `qwen/qwen3.8-27b`, a different model family from the agent. Binary checklist, answers truncated before judging, never shown two answers side by side.
- Judge consistency (re-judged sample, facts reordered): 33/34 fact verdicts and 9/10 grounding verdicts agreed.
- Judge vs code: where code found a fact verbatim, the judge agreed 27/27.
- The tests were written by a model reading the same documents the agent reads, so they share its blind spots: they test retrieval and faithfulness well, and real users' phrasing less well.
- Cost: 371 model calls (327 cached), 752513 tokens, 1695.2s.

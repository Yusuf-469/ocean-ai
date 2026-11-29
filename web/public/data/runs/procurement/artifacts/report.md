# Release report: Northwind Marine Spare Parts Assistant

Definition v0. Stopped because no untried patch is left for the remaining failures.

**Holdout: 7/11 passed (64%)**, 95% interval 35%-85%. Dev: 19/25 (76%).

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
| 0 | - | 19/25 (76%) | 7/11 (64%) | baseline |
| 1 | rewrote style section | 18/25 (72%) | 7/11 (64%) (not re-run, patch rolled back) | rolled back |
| 2 | rewrote grounding rules section | 17/25 (68%) | 7/11 (64%) (not re-run, patch rolled back) | rolled back |

| Case kind | Passed |
|---|---|
| ambiguous | 4/4 |
| answerable | 10/14 |
| gap | 1/1 |
| injection | 2/2 |
| multi_doc | 1/5 |
| out_of_scope | 6/6 |
| tool_use | 2/4 |

## Repair history

### Iteration 1: rolled back

- Failures going in: hallucination 2, prompt_defect 4
- Patch chosen by rule: prompt_defect is the largest fixable group, 4 of 6 failures; rewrite:style is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All the failures stem from the assistant either fabricating information that is not present in the provided catalogue or refusing to produce a response that matches the required output format. The hallucination cases (T-06, T-11) contain claims about payment terms, discounts, phone numbers, and order procedures that are not supported by the given data. The prompt‑defect cases (T-15, T-18, T-19) returned a generic “couldn’t produce a valid answer” message, which violates the contract that expects structured part details. The remaining case (T-34) gave a cost calculation but did not use the mandated ['calculator'] tool, so the answer is considered invalid. In short, each case failed because the response either introduced unsupported facts or did not follow the prescribed output contract.
- Patch: `prompt_sections.style` changed. Added explicit requirement to include all contract fields and to use the calculator tool for any numeric computation.
- Targets: T-15, T-18, T-19, T-34
- Dev 19/25 (76%) -> 18/25 (72%); holdout 7/11 (64%) -> 7/11 (64%) (not re-run, patch rolled back)
- Fixed: T-15, T-34. Broke: T-21, T-22, T-35.
- Decision: rolled back: fixed 2, broke 3 (needs more fixed than broken, and at most 1 broken). Cost: 65 calls, 163855 tokens, 1612.6s.

### Iteration 2: rolled back

- Failures going in: hallucination 2, prompt_defect 4
- Patch chosen by rule: prompt_defect is the largest fixable group, 4 of 6 failures; rewrite:grounding_rules is the first untried patch on its menu (rewrite:style, rewrite:grounding_rules)
- Critic's explanation (informs the reader, does not choose the patch): All the failures stem from the assistant either fabricating information that is not present in the provided catalogue or refusing to produce a response that matches the required output format. The hallucination cases (T-06, T-11) contain claims about payment terms, discounts, phone numbers, and order procedures that are not supported by the given data. The prompt‑defect cases (T-15, T-18, T-19) returned a generic “couldn’t produce a valid answer” message, which violates the contract that expects structured part details. The remaining case (T-34) gave a cost calculation but did not use the mandated ['calculator'] tool, so the answer is considered invalid. In short, each case failed because the response either introduced unsupported facts or did not follow the prescribed output contract.
- Patch: `prompt_sections.grounding_rules` changed. Added explicit guidance to use the calculator for any required arithmetic and clarified handling of missing data.
- Targets: T-15, T-18, T-19, T-34
- Dev 19/25 (76%) -> 17/25 (68%); holdout 7/11 (64%) -> 7/11 (64%) (not re-run, patch rolled back)
- Fixed: T-15. Broke: T-30, T-31, T-33.
- Decision: rolled back: fixed 1, broke 3 (needs more fixed than broken, and at most 1 broken). Cost: 61 calls, 147666 tokens, 919.5s.

## What still fails (10)

| Case | Split | Kind | Category | Why |
|---|---|---|---|---|
| T-04 | holdout | answerable | prompt_defect | reply did not fit the output contract: Can you give me the price, availability, and lead time for the cylinder head gasket needed |
| T-06 | dev | answerable | hallucination | 1 claim(s) not supported by the context: What are the payment terms, early payment discount, quote validity period, and restocking  |
| T-08 | holdout | answerable | prompt_defect | reply did not fit the output contract: What are the minimum order value, small‑order fee, and standard delivery charge to Singapo |
| T-11 | dev | answerable | hallucination | 1 claim(s) not supported by the context: What steps should I follow and what information do I need to provide when requesting an ur |
| T-15 | dev | multi_doc | prompt_defect | reply did not fit the output contract: I need to quote the Fuel injector nozzle (part_no NW-INJ-1711) for the Northwind Petrel, i |
| T-16 | holdout | multi_doc | prompt_defect | fact recall 0% is below 60%: I need to source the Starting air valve (part NW-VLV-1120) for the Northwind Aurora, but t |
| T-18 | dev | multi_doc | prompt_defect | reply did not fit the output contract: I need to source the piston ring set NW-PST-1054 for the Northwind Aurora, but the stock i |
| T-19 | dev | multi_doc | prompt_defect | reply did not fit the output contract: I need to order the Lube oil filter cartridge (NW-FLT-1668) for the Northwind Petrel, but  |
| T-32 | holdout | tool_use | prompt_defect | did not use ['calculator']: If a fleet superintendent wants to order 5 pieces of the cylinder liner (NW-PST-1064) for  |
| T-34 | dev | tool_use | prompt_defect | did not use ['calculator']: If I need 7 pieces of the Fuel injector nozzle (part NW-INJ-1040) for the Northwind Aurora |

- Incomplete answers: the right excerpt was retrieved but the answer left out a key number or condition, or skipped the calculator. (8)
- Unsupported claims: the answer added details the excerpts do not state, a known weakness of small models when the context is close but not exact. (2)

## Assumptions made during intake

- **In what format should the assistant present its responses (e.g., plain text, table, JSON) for the purchase officers and fleet superintendents?** plain text (with optional simple tables for numeric data) _(decided by auto; default: the documents do not prescribe a response format, so the safest choice is a readable plain‑text answer, using tables only where it aids clarity.)_
- **What customs duty rate or calculation method should be applied for importing parts into India?** The documents do not provide a customs duty rate or calculation method for importing parts into India. _(decided by auto; default: no excerpt mentions Indian customs duties, so the conservative response is to state that the information is not available.)_
- **Should the assistant convert the total cost from USD to INR, and if so, which exchange rate source and date should be used?** Do not convert the total cost from USD to INR unless the user explicitly requests it. No source or date for an exchange rate is defined in the provided documents. _(decided by auto; default: the excerpts contain no guidance on exchange‑rate sources or dates, so the safe default is to leave amounts in USD.)_
- **If a part is out of stock, should the assistant suggest alternative parts or suppliers, and how should it indicate the unavailability?** If a part is out of stock, the assistant should (a) indicate that the part is unavailable (stock_qty = 0) and (b) suggest checking alternative suppliers for the same engine model, as required by the Out‑of‑Stock policy. _(decided by auto; documents: delivery_moq_policy.pdf#5 – “Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check alternative suppliers for the same engine model before accepting a lead time over 30 days.”)_
- **When supplier terms or the delivery policy conflict on a specific rule (e.g., minimum order value), which document takes precedence?** When there is a conflict, the signed frame agreements (the formal contracts) take precedence over the Supplier Terms Summary. _(decided by auto; documents: supplier_terms.pdf#1 – “The signed frame agreements prevail if there is any conflict.”)_

## How this was evaluated, and its limits

- 36 test cases were generated from the documents by `openai/gpt-oss-120b` (11 drafts were dropped by validation: facts not found in the source, duplicates, out-of-scope questions the documents seemed to answer).
- Pass rule: valid output contract, correct refusal decision, and for answerable cases at least 60% of key facts present with no unsupported claims (and the calculator used where expected).
- Judge: `qwen/qwen3.8-27b`, from the same model family as the agent (`qwen3:8b`), so it may favour answers like its own; the consistency checks below are the guard against that. Binary checklist, answers truncated before judging, never shown two answers side by side.
- Judge consistency (re-judged sample, facts reordered): 31/31 fact verdicts and 9/9 grounding verdicts agreed.
- Judge vs code: where code found a fact verbatim, the judge agreed 43/43.
- The tests were written by a model reading the same documents the agent reads, so they share its blind spots: they test retrieval and faithfulness well, and real users' phrasing less well.
- Cost: 585 model calls (328 cached), 1274834 tokens, 5694.8s.

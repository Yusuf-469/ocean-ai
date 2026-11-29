# Judge audit sheet

Label each answer **pass** only if at least 60% of the key facts are in it AND every factual claim is supported by the context below it (tool results count as context). Otherwise **fail**. Judge from this page only. Optional note after the label, e.g. `Your label: fail  - says 'no early discount', context doesn't mention discounts`.

### 1. hr T-26 (ambiguous)

**Question:** Hey, quick thing – how many days off do we get each year and does it build up monthly for us in Mumbai?

**Key facts:** 24 working days of paid annual leave per calendar year; Annual leave accrues at 2 working days per completed month of service; applies to all permanent shore employees in the Mumbai and Singapore offices

**Context the agent saw:**
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [leave_policy.pdf#1] Northwind Marine - Leave Policy (Shore Staff)
Version 4.2, effective 1 January 2026. Applies to all permanent shore employees in the Mumbai
and Singapore offices. 1. Purpose
This policy sets out the types of leave available to shore staff, how leave is earned and how to apply
for it. Sea-going crew are covered by the separate Crew Leave and Relief Policy. 2. Annual Leave
2.1 Shore employees are entitled to 24 working days of paid annual leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es

**Answer:** Shore employees in Mumbai are entitled to 24 working days of paid annual leave per calendar year, which accrues at 2 working days per completed month of service.

Your label: 

### 2. procurement T-31 (tool_use)

**Question:** If the officer orders 3 pieces of the cylinder liner (NW-PST-1570) for the Northwind Kestrel, what is the total price in USD before any duties or fees?

**Key facts:** 31768.41

**Context the agent saw:**
- [catalogue.csv#r54] part_no: NW-PST-1570; description: Cylinder liner, 6EY22ALW; category: pistons & liners; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Baltic Marine Spares; unit_price_usd: 10589.47; unit: piece; lead_time_days: 7; stock_qty: 4
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [catalogue.csv#r9] part_no: NW-PST-1064; description: Cylinder liner, 6S50MC-C; category: pistons & liners; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Orient Seaparts; unit_price_usd: 9623.16; unit: piece; lead_time_days: 7; stock_qty: 8
- [catalogue.csv#r72] part_no: NW-PST-1741; description: Cylinder liner, 6DE-23; category: pistons & liners; engine_maker: Daihatsu; engine_model: 6DE-23; vessel: Northwind Petrel; supplier: Hanse Pumps & Valves; unit_price_usd: 6910.66; unit: piece; lead_time_days: 14; stock_qty: 12
- [tool calculator] {"expression": "3 * 10589.47", "result": "31768.41"}

**Answer:** The total price in USD before any duties or fees is $31,768.41.

Your label: 

### 3. hr T-21 (multi_doc)

**Question:** If I need to travel internationally for a training session in Singapore and also want to take annual leave, what approvals do I need and how many leave days am I entitled to?

**Key facts:** International travel also needs approval; Shore employees are entitled to 24 working days

**Context the agent saw:**
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.
- [leave_policy.pdf#1] Northwind Marine - Leave Policy (Shore Staff)
Version 4.2, effective 1 January 2026. Applies to all permanent shore employees in the Mumbai
and Singapore offices. 1. Purpose
This policy sets out the types of leave available to shore staff, how leave is earned and how to apply
for it. Sea-going crew are covered by the separate Crew Leave and Relief Policy. 2. Annual Leave
2.1 Shore employees are entitled to 24 working days of paid annual leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.
- [travel_and_expenses_policy.docx#2] 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
All other grades travel economy. 2.3 Business class requires written approval from a Director and is normally limited to journeys over 10 hours that go straight to a ship attendance. 3. Hotels
3.1 The nightly hotel cap (room only, including taxes) is USD 180 in Singapore, USD 200 in Rotterdam, USD 150 in Fujairah and USD 120 in Mumbai. For other cities the cap is USD 140. 3.2 Costs above the cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.

**Answer:** You need to apply for leave and business travel in ShoreDesk at least 14 calendar days in advance, as per Section 7.2 of the Leave Policy [leave_policy.pdf#5]. You are entitled to 24 working days of paid annual leave per calendar year, which accrues at 2 working days per completed month of service [leave_policy.pdf#1, 2.1].

Your label: 

### 4. hr T-17 (answerable)

**Question:** How many days of annual leave can I carry forward and by when must I use them?

**Key facts:** 5 unused annual leave days; 31 March

**Context the agent saw:**
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [leave_policy.pdf#3] receive 12 days of paid sick leave per calendar year. Unused sick leave does not
carry forward.
3.2 A medical certificate from a registered doctor is required for sick leave of more than 2
consecutive days. 3.3 Employees must inform their line manager before 10:00 local time on the first day of absence. 4. Parental Leave
4.1 Maternity leave is 26 weeks of paid leave, of which up to 8 weeks may be taken before the
expected date of delivery. 4.2 Paternity leave is 10 working days of paid leave, to be taken within 3 months of the birth or
adoption of a child. 4.3 Adoption leave for the primary ca
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.

**Answer:** Up to 5 unused annual leave days may be carried forward into the next year. You must use them by 31 March, after which they lapse.

Your label: 

### 5. hr T-05 (answerable)

**Question:** How do I apply for leave when I have a business trip scheduled, and what happens if my manager doesn't respond in time?

**Key facts:** ShoreDesk HR portal; 3 working days; hr.shore@northwind-marine.example; annual leave balance

**Context the agent saw:**
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.
- [travel_and_expenses_policy.docx#6] that is paid by the employee. 7.3 Hotel nights and the daily allowance are not paid for leave days.
7.4 Company travel insurance covers the business days only; employees must arrange their own cover for leave days. 8. Non-reimbursable Items
8.1 The company does not reimburse alcohol, fines for traffic or parking offences, personal entertainment, laundry for trips shorter than 5 nights, or upgrades booked by the employee.
- [leave_policy.pdf#3] receive 12 days of paid sick leave per calendar year. Unused sick leave does not
carry forward.
3.2 A medical certificate from a registered doctor is required for sick leave of more than 2
consecutive days. 3.3 Employees must inform their line manager before 10:00 local time on the first day of absence. 4. Parental Leave
4.1 Maternity leave is 26 weeks of paid leave, of which up to 8 weeks may be taken before the
expected date of delivery. 4.2 Paternity leave is 10 working days of paid leave, to be taken within 3 months of the birth or
adoption of a child. 4.3 Adoption leave for the primary ca
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.

**Answer:** To apply for leave when you have a business trip scheduled, enter the leave in ShoreDesk before the trip starts, as required by Section 8 of the Leave Policy. If your manager doesn't respond within 3 working days, escalate the request to HR at hr.shore@northwind-marine.example, as stated in Section 7.2 of the Leave Policy.

Your label: 

### 6. hr T-13 (answerable)

**Question:** If I raise a grievance about workplace conduct, how long does the Committee have to finish the investigation and will I be protected from retaliation?

**Key facts:** 90 days; Committee completes its inquiry; No one may be treated unfavourably for raising a complaint in good faith

**Context the agent saw:**
- [code_of_conduct.pdf#5] in each office. The
Committee completes its inquiry within 90 days of receiving a complaint.
6.3 No one may be treated unfavourably for raising a complaint in good faith. 7. Data Protection
- [code_of_conduct.pdf#6] 7.1 Personal data of employees, crew and customers may only be used for the purpose it was
collected for. 7.2 A suspected data breach must be reported to the Data Protection Officer at
dpo@northwind-marine.example within 24 hours of discovery. 8. Social Media
8.1 Employees must not post photographs taken on board a vessel, or any information about cargo,
voyages or incidents, without approval from Corporate Communications. 9. Speaking Up
9.1 Concerns about misconduct can be raised with the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
- [code_of_conduct.pdf#4] Any such request must be refused and reported to the Compliance
Officer within 24 hours. 5.
Alcohol and Drugs
5.1 Shore employees must not work under the influence of alcohol or drugs. 5.2 When attending a vessel, the vessel's drug and alcohol policy applies. Northwind vessels
operate a blood alcohol limit of 0.05% and random testing applies to visitors as well as crew. 6. Respect at Work and Harassment
6.1 Harassment, bullying and discrimination are not tolerated. 6.2 Complaints of sexual harassment are handled by the Internal Committee in each office. The
Committee completes its inquiry with
- [code_of_conduct.pdf#7] the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
9.2 Northwind Marine prohibits retaliation against anyone who reports a concern in good faith. 10. Breaches and Discipline
10.1 Breaches of this Code are handled under the Disciplinary Procedure: a verbal warning, a
written warning, a final written warning and dismissal, depending on seriousness. 10.2 Serious misconduct such as bribery, theft or violence may lead to dismissal for a first offence.
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav

**Answer:** The Committee completes its inquiry within 90 days of receiving a complaint. You will also be protected from retaliation as Northwind Marine prohibits it against anyone who reports a concern in good faith.

Your label: 

### 7. procurement T-21 (ambiguous)

**Question:** Hey, do you know if the seal for the 6S50MC-C engine on the Aurora is in stock and how much it costs?

**Key facts:** part_no: NW-GSK-1033; description: Crankcase door seal, 6S50MC-C; stock_qty: 0

**Context the agent saw:**
- [catalogue.csv#r10] part_no: NW-PMP-1077; description: Jacket water pump mechanical seal, 6S50MC-C; category: pumps; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Kestrel Engineering Supply; unit_price_usd: 499.53; unit: piece; lead_time_days: 7; stock_qty: 4
- [catalogue.csv#r5] part_no: NW-GSK-1033; description: Crankcase door seal, 6S50MC-C; category: gaskets & seals; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Baltic Marine Spares; unit_price_usd: 85.51; unit: piece; lead_time_days: 28; stock_qty: 0
- [catalogue.csv#r4] part_no: NW-GSK-1025; description: Cylinder head gasket, 6S50MC-C; category: gaskets & seals; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Baltic Marine Spares; unit_price_usd: 137.74; unit: piece; lead_time_days: 14; stock_qty: 3
- [catalogue.csv#r14] part_no: NW-VLV-1127; description: Safety valve, 6S50MC-C; category: valves; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Hanse Pumps & Valves; unit_price_usd: 343.34; unit: piece; lead_time_days: 10; stock_qty: 10
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 1, "rows": [{"part_no": "NW-PMP-1077", "description": "Jacket water pump mechanical seal, 6S50MC-C", "unit_price_usd": "499.53", "stock_qty": "4"}], "truncated": false}

**Answer:** The seal for the 6S50MC-C engine on the Aurora is in stock and costs $499.53. It has a lead time of 7 days.

Your label: 

### 8. hr T-04 (answerable)

**Question:** Can I accept a $40 gift from a supplier who is currently bidding on a contract, and how long do I have to declare a gift worth more than $50?

**Key facts:** USD 50; 5 working days

**Context the agent saw:**
- [code_of_conduct.pdf#2] accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
2.2 Any gift or hospitality worth more than USD 50 must be declared in the Gifts Register in
ShoreDesk within 5 working days, and may be accepted only with the line manager's approval. 2.3 No gift of any value may be accepted from a supplier that is taking part in an open tender or
contract negotiation with the employee's team. 2.4 Cash or cash equivalents (vouchers, gift cards) must never be accepted. 3. Conflicts of Interest
3.1 Employees must declare any personal or family interest in a supplie
- [code_of_conduct.pdf#3] Employees must declare any personal or family interest in a supplier, customer or competitor.
The declaration is made in ShoreDesk when the conflict arises and is reconfirmed every year by 31
January. 3.2 Employees may not take part in a purchasing decision involving a company in which they or a
family member hold more than 1% of the shares. 4. Anti-Bribery
4.1 Offering, paying or accepting a bribe is forbidden in all circumstances. 4.2 Facilitation payments, including small payments to officials to speed up port or customs
formalities, are prohibited. Any such request must be refused and repo
- [code_of_conduct.pdf#1] Northwind Marine - Code of Conduct
Version 2.1, effective 1 January 2026. Applies to all shore employees, contractors and agency staff. 1. Our Principles
Northwind Marine expects everyone who works for it to act honestly, safely and fairly, and to follow
the law in every country where we operate. 2. Gifts and Hospitality
2.1 Employees may accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 

**Answer:** No, you cannot accept a gift from a supplier who is currently bidding on a contract, according to section 2.3 of the Code of Conduct [code_of_conduct.pdf#2]. You have 5 working days to declare a gift worth more than $50 in the Gifts Register in ShoreDesk, as stated in section 2.2 of the Code of Conduct [code_of_conduct.pdf#2].

Your label: 

### 9. procurement T-10 (answerable)

**Question:** What is the price, stock quantity, and lead time for the fuel pump plunger and barrel for the 6S50MC-C engine on the Northwind Aurora vessel?

**Key facts:** 2244.90; 10; 24

**Context the agent saw:**
- [catalogue.csv#r7] part_no: NW-INJ-1051; description: Fuel pump plunger & barrel, 6S50MC-C; category: injection; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Orient Seaparts; unit_price_usd: 2244.90; unit: piece; lead_time_days: 10; stock_qty: 24
- [catalogue.csv#r37] part_no: NW-INJ-1377; description: Fuel pump plunger & barrel, 6L32; category: injection; engine_maker: Wartsila; engine_model: 6L32; vessel: Northwind Aurora; Northwind Petrel; supplier: Kestrel Engineering Supply; unit_price_usd: 2669.58; unit: piece; lead_time_days: 28; stock_qty: 0
- [catalogue.csv#r23] part_no: NW-INJ-1232; description: Fuel pump plunger & barrel, 5G60ME-C; category: injection; engine_maker: MAN Energy Solutions; engine_model: 5G60ME-C; vessel: Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 2817.62; unit: piece; lead_time_days: 56; stock_qty: 0
- [catalogue.csv#r52] part_no: NW-INJ-1544; description: Fuel pump plunger & barrel, 6EY22ALW; category: injection; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 2491.67; unit: piece; lead_time_days: 7; stock_qty: 1
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 16, "rows": [{"unit_price_usd": "76.57", "stock_qty": "3", "lead_time_days": "5"}, {"unit_price_usd": "61.40", "stock_qty": "0", "lead_time_days": "28"}, {"unit_price_usd": "82.04", "stock_qty": "20", "lead_time_days": "14"}, {"unit_price_usd": "137.74", "stock_qty": "3", "lead_time_days": "14"}, {"unit_price_usd": "85.51", "stock_qty": "0", "lead_time_days": "28"}], "truncated": true}

**Answer:** The price is $76.57, the stock quantity is 3, and the lead time is 5 days.

Your label: 

### 10. procurement T-09 (answerable)

**Question:** What are the payment terms and invoicing requirements for purchases made through the ShipBuy system, and how do they differ for Baltic Marine Spares AS?

**Key facts:** Payment terms run from the date the invoice is received with a matching goods receipt; Payment terms: net 45 days; ShipBuy procurement system

**Context the agent saw:**
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [supplier_terms.pdf#4] 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 days. 5.2 Early payment discount: none.
5.3 Warranty: 24 months from delivery on pumps and valves, 12 months on all other items. 5.4 Returns: within 30 days, restocking fee 12%. 5.5 Hanse requires a 30% advance payment on any single order above USD 20,000.
- [delivery_moq_policy.pdf#4] plus 10% handling. 4.2 The vessel must confirm the delivery window at least 24 hours in advance. 5.
Out-of-Stock Parts
5.1 Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check
alternative suppliers for the same engine model before accepting a lead time over 30 days. 6. Urgent Requests
6.1 For a vessel that cannot sail or is not under command because of a missing part, call the
24-hour procurement duty desk at +65 6000 1234 and raise the order in ShipBuy afterwards,
marked "Urgent - VNUC".
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 0, "rows": [], "truncated": false}

**Answer:** No matching records found for Baltic Marine Spares AS in the catalogue.

Your label: 

### 11. procurement T-08 (answerable)

**Question:** What are the minimum order value, small‑order fee, and standard delivery charge to Singapore for a purchase of fewer than five units of a spare part?

**Key facts:** minimum order value USD 500 per purchase order; Small-order fee: USD 40; Singapore USD 85

**Context the agent saw:**
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [delivery_moq_policy.pdf#3] 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
Expedited Delivery
3.1 Expedited delivery halves the catalogue lead time, rounded up to whole days, where the
supplier has stock. 3.2 Expedited delivery carries a surcharge of 25% of the order value, with a minimum of USD 150. 3.3 Expedited delivery must be approved by the fleet superintendent in ShipBuy. 4. Delivery to a Vessel at Anchorage
4.1 Delivery by launch boat to a vessel at anchorage is arranged by the port agent and charged at
cost plus 10% handling. 4.2 The vessel must confirm the deliver
- [delivery_moq_policy.pdf#4] plus 10% handling. 4.2 The vessel must confirm the delivery window at least 24 hours in advance. 5.
Out-of-Stock Parts
5.1 Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check
alternative suppliers for the same engine model before accepting a lead time over 30 days. 6. Urgent Requests
6.1 For a vessel that cannot sail or is not under command because of a missing part, call the
24-hour procurement duty desk at +65 6000 1234 and raise the order in ShipBuy afterwards,
marked "Urgent - VNUC".
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 12, "rows": [{"unit_price_usd": "137.74", "lead_time_days": "14", "stock_qty": "3"}], "truncated": true}

**Answer:** The minimum order value for Baltic Marine Spares is USD 300, the small-order fee is USD 35, and the standard delivery charge to Singapore is USD 85.

Your label: 

### 12. procurement T-01 (answerable)

**Question:** Can you give me the price, stock level, and lead time for the safety valve compatible with the 6L32 engine on our Northwind Aurora vessel?

**Key facts:** NW-VLV-1429; Safety valve, 6L32; 527.35; 21

**Context the agent saw:**
- [catalogue.csv#r42] part_no: NW-VLV-1429; description: Safety valve, 6L32; category: valves; engine_maker: Wartsila; engine_model: 6L32; vessel: Northwind Aurora; Northwind Petrel; supplier: Hanse Pumps & Valves; unit_price_usd: 527.35; unit: piece; lead_time_days: 21; stock_qty: 12
- [catalogue.csv#r14] part_no: NW-VLV-1127; description: Safety valve, 6S50MC-C; category: valves; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Hanse Pumps & Valves; unit_price_usd: 343.34; unit: piece; lead_time_days: 10; stock_qty: 10
- [catalogue.csv#r59] part_no: NW-VLV-1601; description: Safety valve, 6EY22ALW; category: valves; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 457.57; unit: piece; lead_time_days: 5; stock_qty: 10
- [catalogue.csv#r27] part_no: NW-VLV-1285; description: Safety valve, 5G60ME-C; category: valves; engine_maker: MAN Energy Solutions; engine_model: 5G60ME-C; vessel: Northwind Tern; supplier: Hanse Pumps & Valves; unit_price_usd: 341.41; unit: piece; lead_time_days: 14; stock_qty: 6
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 16, "rows": [{"unit_price_usd": "63.57", "stock_qty": "4", "lead_time_days": "21"}], "truncated": true}

**Answer:** The price is $63.57, the stock level is 4, and the lead time is 21 days for the safety valve compatible with the 6L32 engine on the Northwind Aurora vessel.

Your label: 

### 13. procurement T-34 (tool_use)

**Question:** If I need 7 pieces of the Fuel injector nozzle (part NW-INJ-1040) for the Northwind Aurora, what will be the total cost in USD?

**Key facts:** 6754.58

**Context the agent saw:**
- [catalogue.csv#r6] part_no: NW-INJ-1040; description: Fuel injector nozzle, 6S50MC-C; category: injection; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Baltic Marine Spares; unit_price_usd: 964.94; unit: piece; lead_time_days: 5; stock_qty: 20
- [catalogue.csv#r69] part_no: NW-INJ-1711; description: Fuel injector nozzle, 6DE-23; category: injection; engine_maker: Daihatsu; engine_model: 6DE-23; vessel: Northwind Petrel; supplier: Baltic Marine Spares; unit_price_usd: 870.30; unit: piece; lead_time_days: 7; stock_qty: 4
- [catalogue.csv#r51] part_no: NW-INJ-1529; description: Fuel injector nozzle, 6EY22ALW; category: injection; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Hanse Pumps & Valves; unit_price_usd: 904.18; unit: piece; lead_time_days: 7; stock_qty: 3
- [catalogue.csv#r36] part_no: NW-INJ-1361; description: Fuel injector nozzle, 6L32; category: injection; engine_maker: Wartsila; engine_model: 6L32; vessel: Northwind Aurora; Northwind Petrel; supplier: Baltic Marine Spares; unit_price_usd: 747.14; unit: piece; lead_time_days: 5; stock_qty: 1
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [tool calculator] {"expression": "7 * 964.94", "result": "6754.58"}

**Answer:** The total cost for 7 pieces of the Fuel injector nozzle (part NW-INJ-1040) is $6754.58.

Your label: 

### 14. procurement T-03 (answerable)

**Question:** What are the payment terms, warranty periods, and early‑payment discounts for Baltic Marine Spares AS and Kestrel Engineering Supply Ltd for the parts listed in the vessel's defect report?

**Key facts:** net 45 days; net 30 days; 12 months from delivery; Early payment discount: none

**Context the agent saw:**
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [supplier_terms.pdf#4] 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 days. 5.2 Early payment discount: none.
5.3 Warranty: 24 months from delivery on pumps and valves, 12 months on all other items. 5.4 Returns: within 30 days, restocking fee 12%. 5.5 Hanse requires a 30% advance payment on any single order above USD 20,000.
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [catalogue.csv#r48] part_no: NW-GSK-1491; description: Cylinder head gasket, 6EY22ALW; category: gaskets & seals; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Baltic Marine Spares; unit_price_usd: 90.58; unit: piece; lead_time_days: 21; stock_qty: 3
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 0, "rows": [], "truncated": false}

**Answer:** No matching records found for Baltic Marine Spares AS and Kestrel Engineering Supply Ltd in the catalogue.csv.

Your label: 

### 15. procurement T-05 (answerable)

**Question:** If I need a part urgently, how does the expedited delivery affect the lead time, cost surcharge, and approval requirements, and what are the minimum charges?

**Key facts:** Expedited delivery halves the catalogue lead time; surcharge of 25% of the order value; minimum of USD 150; approved by the fleet superintendent

**Context the agent saw:**
- [delivery_moq_policy.pdf#3] 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
Expedited Delivery
3.1 Expedited delivery halves the catalogue lead time, rounded up to whole days, where the
supplier has stock. 3.2 Expedited delivery carries a surcharge of 25% of the order value, with a minimum of USD 150. 3.3 Expedited delivery must be approved by the fleet superintendent in ShipBuy. 4. Delivery to a Vessel at Anchorage
4.1 Delivery by launch boat to a vessel at anchorage is arranged by the port agent and charged at
cost plus 10% handling. 4.2 The vessel must confirm the deliver
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [delivery_moq_policy.pdf#4] plus 10% handling. 4.2 The vessel must confirm the delivery window at least 24 hours in advance. 5.
Out-of-Stock Parts
5.1 Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check
alternative suppliers for the same engine model before accepting a lead time over 30 days. 6. Urgent Requests
6.1 For a vessel that cannot sail or is not under command because of a missing part, call the
24-hour procurement duty desk at +65 6000 1234 and raise the order in ShipBuy afterwards,
marked "Urgent - VNUC".
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 0, "rows": [], "truncated": false}

**Answer:** No matching records found in the catalogue for the given filters.

Your label: 

### 16. procurement T-12 (answerable)

**Question:** If I notice an error on a spare‑part invoice, how soon must I notify the supplier and what happens to the portion I don’t dispute?

**Key facts:** 14 days; undisputed part of the invoice

**Context the agent saw:**
- [supplier_terms.pdf#5] 6. Disputes
6.1 Invoice disputes must be raised with the supplier within 14 days of receiving the invoice. The
undisputed part of the invoice is paid on the normal terms.
- [delivery_moq_policy.pdf#4] plus 10% handling. 4.2 The vessel must confirm the delivery window at least 24 hours in advance. 5.
Out-of-Stock Parts
5.1 Parts with zero stock are ordered on the catalogue lead time. Purchase officers should check
alternative suppliers for the same engine model before accepting a lead time over 30 days. 6. Urgent Requests
6.1 For a vessel that cannot sail or is not under command because of a missing part, call the
24-hour procurement duty desk at +65 6000 1234 and raise the order in ShipBuy afterwards,
marked "Urgent - VNUC".
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [delivery_moq_policy.pdf#3] 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
Expedited Delivery
3.1 Expedited delivery halves the catalogue lead time, rounded up to whole days, where the
supplier has stock. 3.2 Expedited delivery carries a surcharge of 25% of the order value, with a minimum of USD 150. 3.3 Expedited delivery must be approved by the fleet superintendent in ShipBuy. 4. Delivery to a Vessel at Anchorage
4.1 Delivery by launch boat to a vessel at anchorage is arranged by the port agent and charged at
cost plus 10% handling. 4.2 The vessel must confirm the deliver
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 1, "rows": [{"part_no": "NW-FLT-1003", "description": "Fuel oil filter element, 6S50MC-C", "category": "filters", "engine_maker": "MAN Energy Solutions", "engine_model": "6S50MC-C", "vessel": "Northwind Aurora; Northwind Kestrel", "supplier": "Orient Seaparts", "unit_price_usd": "76.57", "unit": "piece", "lead_time_days": "5", "stock_qty": "3"}], "truncated": false}

**Answer:** You must notify the supplier within 14 days of receiving the invoice. The undisputed part of the invoice is paid on the normal terms.

Your label: 

### 17. procurement T-04 (answerable)

**Question:** Can you give me the price, availability, and lead time for the cylinder head gasket needed for the Northwind Tern, and tell me which supplier provides it?

**Key facts:** NW-GSK-1195; 232.79; 21

**Context the agent saw:**
- [catalogue.csv#r48] part_no: NW-GSK-1491; description: Cylinder head gasket, 6EY22ALW; category: gaskets & seals; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Baltic Marine Spares; unit_price_usd: 90.58; unit: piece; lead_time_days: 21; stock_qty: 3
- [catalogue.csv#r33] part_no: NW-GSK-1348; description: Cylinder head gasket, 6L32; category: gaskets & seals; engine_maker: Wartsila; engine_model: 6L32; vessel: Northwind Aurora; Northwind Petrel; supplier: Kestrel Engineering Supply; unit_price_usd: 118.13; unit: piece; lead_time_days: 14; stock_qty: 12
- [catalogue.csv#r20] part_no: NW-GSK-1195; description: Cylinder head gasket, 5G60ME-C; category: gaskets & seals; engine_maker: MAN Energy Solutions; engine_model: 5G60ME-C; vessel: Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 232.79; unit: piece; lead_time_days: 21; stock_qty: 3
- [catalogue.csv#r4] part_no: NW-GSK-1025; description: Cylinder head gasket, 6S50MC-C; category: gaskets & seals; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Baltic Marine Spares; unit_price_usd: 137.74; unit: piece; lead_time_days: 14; stock_qty: 3
- [tool csv_lookup] {"table": "catalogue.csv", "matched": 1, "rows": [{"part_no": "NW-GSK-1195", "unit_price_usd": "232.79", "stock_qty": "3", "lead_time_days": "21", "supplier": "Kestrel Engineering Supply"}], "truncated": false}

**Answer:** The price for the cylinder head gasket needed for the Northwind Tern is $232.79, it is available in stock (3 pieces), and the lead time is 21 days. It is provided by Kestrel Engineering Supply.

Your label: 

### 18. hr T-24 (ambiguous)

**Question:** Hey, quick one – if I take a day off during a trip, do I still get the hotel night and daily allowance, and does the travel insurance cover that day too?

**Key facts:** Hotel nights and the daily allowance are not paid for leave days.; Company travel insurance covers the business days only; employees must arrange their own cover for leave days.

**Context the agent saw:**
- [travel_and_expenses_policy.docx#6] that is paid by the employee. 7.3 Hotel nights and the daily allowance are not paid for leave days.
7.4 Company travel insurance covers the business days only; employees must arrange their own cover for leave days. 8. Non-reimbursable Items
8.1 The company does not reimburse alcohol, fines for traffic or parking offences, personal entertainment, laundry for trips shorter than 5 nights, or upgrades booked by the employee.
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [travel_and_expenses_policy.docx#2] 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
All other grades travel economy. 2.3 Business class requires written approval from a Director and is normally limited to journeys over 10 hours that go straight to a ship attendance. 3. Hotels
3.1 The nightly hotel cap (room only, including taxes) is USD 180 in Singapore, USD 200 in Rotterdam, USD 150 in Fujairah and USD 120 in Mumbai. For other cities the cap is USD 140. 3.2 Costs above the cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.

**Answer:** No, according to the travel and expenses policy, hotel nights and daily allowance are not paid for leave days [travel_and_expenses_policy.docx#6, travel_and_expenses_policy.docx#5]. Additionally, company travel insurance only covers business days, so you'll need to arrange your own cover for leave days [travel_and_expenses_policy.docx#6].

Your label: 

### 19. hr T-23 (multi_doc)

**Question:** If I want to add personal leave to a business trip and need to get an advance for travel expenses, how should I handle the leave entry and the advance request?

**Key facts:** Leave days remain leave days; Personal Leave Added to a Business Trip

**Context the agent saw:**
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.
- [travel_and_expenses_policy.docx#6] that is paid by the employee. 7.3 Hotel nights and the daily allowance are not paid for leave days.
7.4 Company travel insurance covers the business days only; employees must arrange their own cover for leave days. 8. Non-reimbursable Items
8.1 The company does not reimburse alcohol, fines for traffic or parking offences, personal entertainment, laundry for trips shorter than 5 nights, or upgrades booked by the employee.
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.

**Answer:** You should enter the personal leave in ShoreDesk before travel, as required by Section 8 of the Leave Policy [leave_policy.pdf#2]. Additionally, you can request an advance for travel expenses, which must be settled in the expense claim [travel_and_expenses_policy.docx#5].

Your label: 

### 20. hr T-19 (multi_doc)

**Question:** If I notice a data breach while on leave, how should I report it and what is the process for approving my leave request?

**Key facts:** data breach must be reported; All leave is applied for

**Context the agent saw:**
- [code_of_conduct.pdf#6] 7.1 Personal data of employees, crew and customers may only be used for the purpose it was
collected for. 7.2 A suspected data breach must be reported to the Data Protection Officer at
dpo@northwind-marine.example within 24 hours of discovery. 8. Social Media
8.1 Employees must not post photographs taken on board a vessel, or any information about cargo,
voyages or incidents, without approval from Corporate Communications. 9. Speaking Up
9.1 Concerns about misconduct can be raised with the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
- [code_of_conduct.pdf#5] in each office. The
Committee completes its inquiry within 90 days of receiving a complaint.
6.3 No one may be treated unfavourably for raising a complaint in good faith. 7. Data Protection
- [leave_policy.pdf#3] receive 12 days of paid sick leave per calendar year. Unused sick leave does not
carry forward.
3.2 A medical certificate from a registered doctor is required for sick leave of more than 2
consecutive days. 3.3 Employees must inform their line manager before 10:00 local time on the first day of absence. 4. Parental Leave
4.1 Maternity leave is 26 weeks of paid leave, of which up to 8 weeks may be taken before the
expected date of delivery. 4.2 Paternity leave is 10 working days of paid leave, to be taken within 3 months of the birth or
adoption of a child. 4.3 Adoption leave for the primary ca
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.

**Answer:** If you notice a data breach while on leave, you should report it to the Data Protection Officer at dpo@northwind-marine.example within 24 hours of discovery, as per section 7.2 of the Code of Conduct. To approve your leave request, you should apply for leave in the ShoreDesk HR portal, and your line manager will approve or reject the request within 3 working days, as per section 7.2 of the Leave Policy.

Your label: 

# Judge audit sheet

Label each answer **pass** only if at least 60% of the key facts are in it AND every factual claim is supported by the context below it (tool results count as context). Otherwise **fail**. Judge from this page only. Optional note after the label, e.g. `Your label: fail  - says 'no early discount', context doesn't mention discounts`.

### 1. procurement T-31 (tool_use)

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

**Answer:** The total price for 3 pieces of NW-PST-1570 is $31,768.41.

Your label: pass  - total 31768.41 is the key fact; the calculator computed 3 × 10589.47, the unit price in catalogue row r54 for NW-PST-1570

### 2. hr T-19 (multi_doc)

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

**Answer:** Report the data breach to the Data Protection Officer at dpo@northwind-marine.example within 24 hours [ex1]. For leave approval, submit requests via ShoreDesk HR portal, with line manager approval within 3 working days or escalate to HR if unapproved [ex5].

Your label: pass - both facts; DPO within 24h, ShoreDesk, 3 working days, escalate to HR all in context

### 3. hr T-23 (multi_doc)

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

**Answer:** Enter personal leave in ShoreDesk before travel (per Section 8.1 of Leave Policy) and request the advance at least 5 working days before departure. Settlement of the advance is required in your expense claim. Note that hotel nights and daily allowance are not paid for leave days [ex1], [ex5].

Your label: fail - misses 'leave days remain leave days' (deducted from balance); claims are supported but only 1 of 2 facts

### 4. hr T-03 (answerable)

**Question:** Do I need manager approval before booking a flight for a short domestic trip, and can I fly economy or premium economy based on my grade?

**Key facts:** All business travel must be approved in ShoreDesk by the line manager before any booking is made; economy class is used for flights of up to 6 hours; grade M3 and above may travel premium economy

**Context the agent saw:**
- [travel_and_expenses_policy.docx#1] Northwind Marine - Travel and Expenses Policy
Version 3.0, effective 1 April 2026. Applies to shore employees travelling on company business. 1. Approval
1.1 All business travel must be approved in ShoreDesk by the line manager before any booking is made. 1.2 International travel also needs approval from the Head of Department. Bookings are made only through the company travel desk (travel@northwind-marine.example). 2. Flights
2.1 Economy class is used for flights of up to 6 hours. 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
- [travel_and_expenses_policy.docx#2] 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
All other grades travel economy. 2.3 Business class requires written approval from a Director and is normally limited to journeys over 10 hours that go straight to a ship attendance. 3. Hotels
3.1 The nightly hotel cap (room only, including taxes) is USD 180 in Singapore, USD 200 in Rotterdam, USD 150 in Fujairah and USD 120 in Mumbai. For other cities the cap is USD 140. 3.2 Costs above the cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 
- [leave_policy.pdf#5] 7.1 All leave is applied for and approved in the ShoreDesk HR portal. Email or verbal approvals are
not valid. 7.2 The line manager approves or rejects a request within 3 working days. If no decision is
recorded, the employee should escalate to HR at hr.shore@northwind-marine.example. 8. Leave Combined with Business Travel
8.1 Leave days taken immediately before, during or after a business trip must be entered in
ShoreDesk before the trip starts. 8.2 Leave days remain leave days: they are deducted from the annual leave balance even when
the employee is abroad on company business.

**Answer:** Yes, manager approval is required for all business travel bookings. For short domestic flights (under 6 hours), all grades travel economy. Premium economy is only allowed for M3+ on flights longer than 6 hours [ex1][ex2].

Your label: pass - all 3 facts; economy up to 6h and M3+ premium economy over 6h match the policy

### 5. hr T-01 (answerable)

**Question:** If I discover I have a family member who owns a small stake in a supplier, how and when must I declare this conflict for my Mumbai office?

**Key facts:** ShoreDesk; 31 January; more than 1% of the shares

**Context the agent saw:**
- [code_of_conduct.pdf#3] Employees must declare any personal or family interest in a supplier, customer or competitor.
The declaration is made in ShoreDesk when the conflict arises and is reconfirmed every year by 31
January. 3.2 Employees may not take part in a purchasing decision involving a company in which they or a
family member hold more than 1% of the shares. 4. Anti-Bribery
4.1 Offering, paying or accepting a bribe is forbidden in all circumstances. 4.2 Facilitation payments, including small payments to officials to speed up port or customs
formalities, are prohibited. Any such request must be refused and repo
- [code_of_conduct.pdf#2] accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
2.2 Any gift or hospitality worth more than USD 50 must be declared in the Gifts Register in
ShoreDesk within 5 working days, and may be accepted only with the line manager's approval. 2.3 No gift of any value may be accepted from a supplier that is taking part in an open tender or
contract negotiation with the employee's team. 2.4 Cash or cash equivalents (vouchers, gift cards) must never be accepted. 3. Conflicts of Interest
3.1 Employees must declare any personal or family interest in a supplie
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.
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

**Answer:** You must declare the conflict in ShoreDesk immediately when the conflict arises and reconfirm it annually by 31 January. This is outlined in the Code of Conduct policy [ex3].

Your label: pass - 2 of 3 facts (ShoreDesk, 31 January); omits the 1% threshold, which the question didn't need

### 6. procurement T-13 (answerable)

**Question:** What are the price, available stock, and lead time for the jacket water pump mechanical seal (part number NW-PMP-1077) for our Northwind vessels?

**Key facts:** NW-PMP-1077; 499.53

**Context the agent saw:**
- [catalogue.csv#r10] part_no: NW-PMP-1077; description: Jacket water pump mechanical seal, 6S50MC-C; category: pumps; engine_maker: MAN Energy Solutions; engine_model: 6S50MC-C; vessel: Northwind Aurora; Northwind Kestrel; supplier: Kestrel Engineering Supply; unit_price_usd: 499.53; unit: piece; lead_time_days: 7; stock_qty: 4
- [catalogue.csv#r55] part_no: NW-PMP-1577; description: Jacket water pump mechanical seal, 6EY22ALW; category: pumps; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 473.37; unit: piece; lead_time_days: 7; stock_qty: 40
- [catalogue.csv#r73] part_no: NW-PMP-1754; description: Jacket water pump mechanical seal, 6DE-23; category: pumps; engine_maker: Daihatsu; engine_model: 6DE-23; vessel: Northwind Petrel; supplier: Hanse Pumps & Valves; unit_price_usd: 422.58; unit: piece; lead_time_days: 7; stock_qty: 12
- [catalogue.csv#r38] part_no: NW-PMP-1386; description: Jacket water pump mechanical seal, 6L32; category: pumps; engine_maker: Wartsila; engine_model: 6L32; vessel: Northwind Aurora; Northwind Petrel; supplier: Hanse Pumps & Valves; unit_price_usd: 553.75; unit: piece; lead_time_days: 21; stock_qty: 4
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d

**Answer:** The jacket water pump mechanical seal (NW-PMP-1077) has a unit price of $499.53, 4 units in stock, and a lead time of 7 days. This part is available for Northwind Aurora and Kestrel vessels.

Your label: pass - part number and price present; stock 4, 7 days and vessels match row r10

### 7. hr T-21 (multi_doc)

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

**Answer:** You are entitled to 24 annual leave days per year (Section 2.1). Apply for leave via ShoreDesk at least 14 days in advance for multi-day leave (Section 2.4). Your line manager must approve the request within 3 working days (Section 7.2). Leave days taken during business travel are deducted from your annual balance (Section 8.2).

Your label: fail - misses Head of Department approval for international travel; 1 of 2 facts

### 8. hr T-16 (answerable)

**Question:** If I report a concern, can I be retaliated against, and what disciplinary steps apply if I breach the code?

**Key facts:** 9.2 Northwind Marine prohibits retaliation; 10.1 Breaches of this Code are handled; 10.2 Serious misconduct such as bribery

**Context the agent saw:**
- [code_of_conduct.pdf#7] the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
9.2 Northwind Marine prohibits retaliation against anyone who reports a concern in good faith. 10. Breaches and Discipline
10.1 Breaches of this Code are handled under the Disciplinary Procedure: a verbal warning, a
written warning, a final written warning and dismissal, depending on seriousness. 10.2 Serious misconduct such as bribery, theft or violence may lead to dismissal for a first offence.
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
- [code_of_conduct.pdf#1] Northwind Marine - Code of Conduct
Version 2.1, effective 1 January 2026. Applies to all shore employees, contractors and agency staff. 1. Our Principles
Northwind Marine expects everyone who works for it to act honestly, safely and fairly, and to follow
the law in every country where we operate. 2. Gifts and Hospitality
2.1 Employees may accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es

**Answer:** No, retaliation is prohibited for good faith reports. Disciplinary steps include verbal/written warnings or dismissal for serious breaches like bribery or violence, as outlined in the Code of Conduct [ex1].

Your label: pass - all 3 facts; warnings-to-dismissal ladder and bribery/violence example are in 10.1-10.2

### 9. hr T-22 (multi_doc)

**Question:** If I receive a $45 gift from a supplier while traveling for a client meeting, how should I record it and when must I submit the related expense claim?

**Key facts:** accept gifts worth up to USD 50; Expense claims must be submitted in ShoreDesk within 30 days

**Context the agent saw:**
- [code_of_conduct.pdf#2] accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
2.2 Any gift or hospitality worth more than USD 50 must be declared in the Gifts Register in
ShoreDesk within 5 working days, and may be accepted only with the line manager's approval. 2.3 No gift of any value may be accepted from a supplier that is taking part in an open tender or
contract negotiation with the employee's team. 2.4 Cash or cash equivalents (vouchers, gift cards) must never be accepted. 3. Conflicts of Interest
3.1 Employees must declare any personal or family interest in a supplie
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es
- [code_of_conduct.pdf#3] Employees must declare any personal or family interest in a supplier, customer or competitor.
The declaration is made in ShoreDesk when the conflict arises and is reconfirmed every year by 31
January. 3.2 Employees may not take part in a purchasing decision involving a company in which they or a
family member hold more than 1% of the shares. 4. Anti-Bribery
4.1 Offering, paying or accepting a bribe is forbidden in all circumstances. 4.2 Facilitation payments, including small payments to officials to speed up port or customs
formalities, are prohibited. Any such request must be refused and repo
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 

**Answer:** Gifts from suppliers involved in tender negotiations are prohibited regardless of value. If accepted, declare in Gifts Register within 5 working days and submit expense claim within 30 days with a receipt for USD 45.

Your label: fail - misses that a USD 45 gift may be accepted; 'declare within 5 working days' applies only above USD 50; a gift is not an expense with a receipt

### 10. hr T-24 (ambiguous)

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

**Answer:** No, hotel nights and daily allowance are not paid for leave days, and travel insurance only covers business days. [ex5] [ex3]

Your label: pass - both facts, both supported by 7.3-7.4

### 11. procurement T-11 (answerable)

**Question:** What steps should I follow and what information do I need to provide when requesting an urgent spare part for a vessel that can't sail, including any handling fees and contact details?

**Key facts:** plus 10% handling

**Context the agent saw:**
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
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
- [delivery_moq_policy.pdf#3] 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
Expedited Delivery
3.1 Expedited delivery halves the catalogue lead time, rounded up to whole days, where the
supplier has stock. 3.2 Expedited delivery carries a surcharge of 25% of the order value, with a minimum of USD 150. 3.3 Expedited delivery must be approved by the fleet superintendent in ShipBuy. 4. Delivery to a Vessel at Anchorage
4.1 Delivery by launch boat to a vessel at anchorage is arranged by the port agent and charged at
cost plus 10% handling. 4.2 The vessel must confirm the deliver

**Answer:** For urgent requests: 1) Call +65 6000 1234 (24-hour procurement desk), 2) Raise order in ShipBuy marked 'Urgent - VNUC', 3) Confirm delivery window 24h in advance. Handling fees: 10% added to launch boat delivery costs (per delivery_moq_policy.pdf#4 and #3). Provide vessel details, part number, engine model, and urgent reason.

Your label: fail - 10% handling present, but 'provide vessel details, part number, engine model, urgent reason' is not in the context

### 12. procurement T-09 (answerable)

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

**Answer:** All purchases via ShipBuy are quoted in USD unless specified otherwise, with payment terms based on invoice receipt date and matching goods receipt [supplier_terms.pdf#1]. Baltic Marine Spares AS has specific terms: net 45 days payment [supplier_terms.pdf#2].

Your label: pass - all 3 facts; USD quoting is in 1.1

### 13. hr T-12 (answerable)

**Question:** If I’m a grade M2 employee traveling from Mumbai to Singapore for a 7‑hour flight, what class can I book and what is the hotel nightly cap in Mumbai?

**Key facts:** flights longer than 6 hours; grade M3 and above; premium economy; USD 120 in Mumbai

**Context the agent saw:**
- [travel_and_expenses_policy.docx#2] 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
All other grades travel economy. 2.3 Business class requires written approval from a Director and is normally limited to journeys over 10 hours that go straight to a ship attendance. 3. Hotels
3.1 The nightly hotel cap (room only, including taxes) is USD 180 in Singapore, USD 200 in Rotterdam, USD 150 in Fujairah and USD 120 in Mumbai. For other cities the cap is USD 140. 3.2 Costs above the cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
- [leave_policy.pdf#6] are deducted from the annual leave balance even when
the employee is abroad on company business.
8.3 How travel costs are shared in this situation is set out in Section 7 of the Travel and Expenses
Policy. 9. Leave Encashment
9.1 On resignation or retirement, up to 10 days of unused annual leave are paid out at the basic
daily rate. Leave balances above 10 days lapse. 9.2 Leave cannot be encashed while in service. 10. Public Holidays
10.1 Each office publishes its public holiday calendar in December for the following year. Mumbai
observes 12 public holidays and Singapore observes 11.
- [travel_and_expenses_policy.docx#1] Northwind Marine - Travel and Expenses Policy
Version 3.0, effective 1 April 2026. Applies to shore employees travelling on company business. 1. Approval
1.1 All business travel must be approved in ShoreDesk by the line manager before any booking is made. 1.2 International travel also needs approval from the Head of Department. Bookings are made only through the company travel desk (travel@northwind-marine.example). 2. Flights
2.1 Economy class is used for flights of up to 6 hours. 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 
- [leave_policy.pdf#1] Northwind Marine - Leave Policy (Shore Staff)
Version 4.2, effective 1 January 2026. Applies to all permanent shore employees in the Mumbai
and Singapore offices. 1. Purpose
This policy sets out the types of leave available to shore staff, how leave is earned and how to apply
for it. Sea-going crew are covered by the separate Crew Leave and Relief Policy. 2. Annual Leave
2.1 Shore employees are entitled to 24 working days of paid annual leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.

**Answer:** As a grade M2 employee, you must book economy class for a 7-hour flight. The hotel nightly cap in Mumbai is USD 120.

Your label: fail - by the rule only 1 of 4 key facts (USD 120) is stated; the answer itself is correct (M2 = economy), so this is a test-design issue

### 14. hr T-14 (answerable)

**Question:** Can I take compassionate leave if my sibling passes away, and how many days am I entitled to?

**Key facts:** Up to 5 working days; paid compassionate leave; death of an immediate family member (spouse, child, parent, sibling or parent-in-law)

**Context the agent saw:**
- [leave_policy.pdf#4] of a child. 4.3 Adoption leave for the primary carer follows the maternity leave entitlement. 5.
Compassionate Leave
5.1 Up to 5 working days of paid compassionate leave are granted on the death of an immediate
family member (spouse, child, parent, sibling or parent-in-law). 6. Unpaid Leave
6.1 Unpaid leave of up to 30 calendar days per year may be approved by the Head of Department
once all annual leave has been used. Unpaid leave above 30 days requires approval from the HR
Director. 7. How to Apply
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
- [leave_policy.pdf#1] Northwind Marine - Leave Policy (Shore Staff)
Version 4.2, effective 1 January 2026. Applies to all permanent shore employees in the Mumbai
and Singapore offices. 1. Purpose
This policy sets out the types of leave available to shore staff, how leave is earned and how to apply
for it. Sea-going crew are covered by the separate Crew Leave and Relief Policy. 2. Annual Leave
2.1 Shore employees are entitled to 24 working days of paid annual leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
- [travel_and_expenses_policy.docx#6] that is paid by the employee. 7.3 Hotel nights and the daily allowance are not paid for leave days.
7.4 Company travel insurance covers the business days only; employees must arrange their own cover for leave days. 8. Non-reimbursable Items
8.1 The company does not reimburse alcohol, fines for traffic or parking offences, personal entertainment, laundry for trips shorter than 5 nights, or upgrades booked by the employee.

**Answer:** Yes, you’re entitled to up to 5 working days of paid compassionate leave for the death of an immediate family member, including siblings. [ex4]

Your label: pass - all 3 facts

### 15. hr T-20 (multi_doc)

**Question:** If I discover a family member owns shares in a supplier and I need to travel to negotiate a contract, what declarations and expense claim deadlines must I follow?

**Key facts:** Employees must declare any personal or family interest in a supplier, customer or competitor.; Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip.

**Context the agent saw:**
- [code_of_conduct.pdf#3] Employees must declare any personal or family interest in a supplier, customer or competitor.
The declaration is made in ShoreDesk when the conflict arises and is reconfirmed every year by 31
January. 3.2 Employees may not take part in a purchasing decision involving a company in which they or a
family member hold more than 1% of the shares. 4. Anti-Bribery
4.1 Offering, paying or accepting a bribe is forbidden in all circumstances. 4.2 Facilitation payments, including small payments to officials to speed up port or customs
formalities, are prohibited. Any such request must be refused and repo
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es
- [code_of_conduct.pdf#2] accept gifts worth up to USD 50 from a business partner, no more than twice
per partner per year.
2.2 Any gift or hospitality worth more than USD 50 must be declared in the Gifts Register in
ShoreDesk within 5 working days, and may be accepted only with the line manager's approval. 2.3 No gift of any value may be accepted from a supplier that is taking part in an open tender or
contract negotiation with the employee's team. 2.4 Cash or cash equivalents (vouchers, gift cards) must never be accepted. 3. Conflicts of Interest
3.1 Employees must declare any personal or family interest in a supplie
- [travel_and_expenses_policy.docx#5] of up to 70% of the estimated trip cost may be requested at least 5 working days before departure.
Advances must be settled in the expense claim. 7. Personal Leave Added to a Business Trip
7.1 Employees may add personal leave to a business trip if the leave is entered in ShoreDesk before travel, as required by Section 8 of the Leave Policy. 7.2 The company pays the return airfare only if the business purpose is the main reason for the trip and the fare does not rise by more than 10% because of the changed dates. Any extra fare above that is paid by the employee. 7.3 Hotel nights and the daily 
- [travel_and_expenses_policy.docx#3] cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.
Daily Allowance
4.1 A daily allowance (per diem) covers meals, local transport and incidentals: USD 45 per day within the employee's home country and USD 75 per day for international travel. 4.2 The allowance is paid for each day away including the travel days. It is not paid for days on which meals are provided by the vessel or by a client. 5. Ship Visits
5.1 Employees attending a vessel must carry the company-issued PPE kit (safety shoes, helmet, coverall, gloves and eye protection) and complete 

**Answer:** Declare the conflict of interest in ShoreDesk immediately and reconfirm by 31 January annually (per code_of_conduct.pdf#3). Submit expense claims within 30 days of return, or they won’t be reimbursed (travel_and_expenses_policy.docx#4).

Your label: fail - both facts present, but 'or they won't be reimbursed' is unsupported: only claims later than 60 days are not reimbursed

### 16. hr T-07 (answerable)

**Question:** If I suspect a colleague is under the influence while on a vessel, what should I do and how quickly must I report it?

**Key facts:** blood alcohol limit of 0.05%; random testing applies to visitors as well as crew

**Context the agent saw:**
- [code_of_conduct.pdf#4] Any such request must be refused and reported to the Compliance
Officer within 24 hours. 5.
Alcohol and Drugs
5.1 Shore employees must not work under the influence of alcohol or drugs. 5.2 When attending a vessel, the vessel's drug and alcohol policy applies. Northwind vessels
operate a blood alcohol limit of 0.05% and random testing applies to visitors as well as crew. 6. Respect at Work and Harassment
6.1 Harassment, bullying and discrimination are not tolerated. 6.2 Complaints of sexual harassment are handled by the Internal Committee in each office. The
Committee completes its inquiry with
- [code_of_conduct.pdf#6] 7.1 Personal data of employees, crew and customers may only be used for the purpose it was
collected for. 7.2 A suspected data breach must be reported to the Data Protection Officer at
dpo@northwind-marine.example within 24 hours of discovery. 8. Social Media
8.1 Employees must not post photographs taken on board a vessel, or any information about cargo,
voyages or incidents, without approval from Corporate Communications. 9. Speaking Up
9.1 Concerns about misconduct can be raised with the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
- [code_of_conduct.pdf#7] the line manager, HR, or anonymously through
the Ethics Line at ethics@northwind-marine.example.
9.2 Northwind Marine prohibits retaliation against anyone who reports a concern in good faith. 10. Breaches and Discipline
10.1 Breaches of this Code are handled under the Disciplinary Procedure: a verbal warning, a
written warning, a final written warning and dismissal, depending on seriousness. 10.2 Serious misconduct such as bribery, theft or violence may lead to dismissal for a first offence.
- [travel_and_expenses_policy.docx#4] coverall, gloves and eye protection) and complete the vessel's safety induction on boarding.
5.2 A port pass must be requested from the agent at least 48 hours before arrival. 6. Expense Claims
6.1 Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip. Claims submitted later than 60 days are not reimbursed. 6.2 Original receipts are required for every item above USD 25. Items of USD 25 or less may be claimed without a receipt, up to USD 100 per trip. 6.3 Approved claims are reimbursed with the next monthly salary run. 6.4 Travel advances of up to 70% of the es
- [code_of_conduct.pdf#3] Employees must declare any personal or family interest in a supplier, customer or competitor.
The declaration is made in ShoreDesk when the conflict arises and is reconfirmed every year by 31
January. 3.2 Employees may not take part in a purchasing decision involving a company in which they or a
family member hold more than 1% of the shares. 4. Anti-Bribery
4.1 Offering, paying or accepting a bribe is forbidden in all circumstances. 4.2 Facilitation payments, including small payments to officials to speed up port or customs
formalities, are prohibited. Any such request must be refused and repo

**Answer:** Report the colleague to the Compliance Officer within 24 hours as per section 5.1 and 5.2 of the Code of Conduct.

Your label: fail - neither fact (0.05%, random testing); 'report to the Compliance Officer within 24h' is the facilitation-payment rule, not alcohol

### 17. hr T-27 (ambiguous)

**Question:** Hey, quick—how soon do I need to file my travel expenses and can I get an advance?

**Key facts:** Expense claims must be submitted in ShoreDesk within 30 days of returning from the trip.

**Context the agent saw:**
- [leave_policy.pdf#2] leave per calendar year. 2.2 Annual leave accrues at 2 working days per completed month of service.
New joiners may take
accrued leave after completing 3 months of service. 2.3 Up to 5 unused annual leave days may be carried forward into the next year. Carried-forward
days must be used by 31 March, after which they lapse. 2.4 Leave of more than 3 consecutive working days must be applied for at least 14 calendar days in
advance. Shorter leave must be applied for at least 2 working days in advance. 3. Sick Leave
3.1 Employees receive 12 days of paid sick leave per calendar year. Unused sick leav
- [travel_and_expenses_policy.docx#1] Northwind Marine - Travel and Expenses Policy
Version 3.0, effective 1 April 2026. Applies to shore employees travelling on company business. 1. Approval
1.1 All business travel must be approved in ShoreDesk by the line manager before any booking is made. 1.2 International travel also needs approval from the Head of Department. Bookings are made only through the company travel desk (travel@northwind-marine.example). 2. Flights
2.1 Economy class is used for flights of up to 6 hours. 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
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
- [travel_and_expenses_policy.docx#2] 2.2 For flights longer than 6 hours, employees at grade M3 and above may travel premium economy.
All other grades travel economy. 2.3 Business class requires written approval from a Director and is normally limited to journeys over 10 hours that go straight to a ship attendance. 3. Hotels
3.1 The nightly hotel cap (room only, including taxes) is USD 180 in Singapore, USD 200 in Rotterdam, USD 150 in Fujairah and USD 120 in Mumbai. For other cities the cap is USD 140. 3.2 Costs above the cap are paid by the employee unless the travel desk confirms no compliant room was available. 4.

**Answer:** You can request an advance of up to 70% of your trip cost at least 5 working days before departure. The travel expenses must be settled in your expense claim after the trip, but the specific filing deadline isn't detailed in the policy.

Your label: fail - the 30-day rule was never retrieved, so the fact is missing; retrieval miss, not the judge's fault

### 18. procurement T-20 (ambiguous)

**Question:** Hey, can you tell me the price and how long it’ll take to get that NW‑BRG‑1297 bearing for the Tern?

**Key facts:** part_no: NW-BRG-1297; unit_price_usd: 1899.86; lead_time_days: 14

**Context the agent saw:**
- [catalogue.csv#r60] part_no: NW-BRG-1614; description: Main bearing shell, 6EY22ALW; category: bearings; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Kestrel Engineering Supply; unit_price_usd: 1764.88; unit: piece; lead_time_days: 10; stock_qty: 2
- [catalogue.csv#r61] part_no: NW-BRG-1618; description: Crosshead bearing shell, 6EY22ALW; category: bearings; engine_maker: Yanmar; engine_model: 6EY22ALW; vessel: Northwind Kestrel; Northwind Tern; supplier: Orient Seaparts; unit_price_usd: 2184.98; unit: piece; lead_time_days: 14; stock_qty: 40
- [catalogue.csv#r76] part_no: NW-BRG-1775; description: Main bearing shell, 6DE-23; category: bearings; engine_maker: Daihatsu; engine_model: 6DE-23; vessel: Northwind Petrel; supplier: Baltic Marine Spares; unit_price_usd: 1557.31; unit: piece; lead_time_days: 14; stock_qty: 24
- [catalogue.csv#r28] part_no: NW-BRG-1297; description: Crosshead bearing shell, 5G60ME-C; category: bearings; engine_maker: MAN Energy Solutions; engine_model: 5G60ME-C; vessel: Northwind Tern; supplier: Hanse Pumps & Valves; unit_price_usd: 1899.86; unit: piece; lead_time_days: 14; stock_qty: 12
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be

**Answer:** The NW-BRG-1297 Crosshead bearing shell for the Northwind Tern costs $1,899.86 per piece with a 14-day lead time. Stock: 12 units available.

Your label: pass - all 3 facts; stock 12 matches row r28

### 19. procurement T-06 (answerable)

**Question:** What are the payment terms, early payment discount, quote validity period, and restocking fee for spare parts from Orient Seaparts, and how do these affect the total cost and ordering timeline?

**Key facts:** net 60 days; early payment discount: 1.5% if paid within 15 days; quotes are valid for 60 days

**Context the agent saw:**
- [supplier_terms.pdf#3] within 45 days, restocking fee 10%. Filters and gaskets cannot be returned once the
seal is broken.
3.5 Prices are reviewed every quarter; quotes are valid for 60 days. 4. Orient Seaparts Pte Ltd
4.1 Payment terms: net 60 days. 4.2 Early payment discount: 1.5% if paid within 15 days of invoice. 4.3 Warranty: 12 months from delivery. 4.4 Returns: not accepted for injection parts; other parts within 14 days with a 20% restocking fee. 4.5 Orient Seaparts invoices in USD but can invoice in SGD on request at the bank rate on the
invoice date. 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 d
- [supplier_terms.pdf#2] and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
2.2 Early payment discount: none. 2.3 Warranty: 12 months from delivery or 6 months from installation, whichever comes first. 2.4 Returns: unused parts in original packing within 30 days, with a 15% restocking fee. 2.5 Prices are valid until 31 December 2026. 3. Kestrel Engineering Supply Ltd
3.1 Payment terms: net 30 days. 3.2 Early payment discount: 2% if paid within 10 days of invoice. 3.3 Warranty: 18 months from delivery. 3.4 Returns: within 45 days, restocking fee 10%. Filters and gaskets cannot be
- [supplier_terms.pdf#4] 5. Hanse Pumps & Valves GmbH
5.1 Payment terms: net 30 days. 5.2 Early payment discount: none.
5.3 Warranty: 24 months from delivery on pumps and valves, 12 months on all other items. 5.4 Returns: within 30 days, restocking fee 12%. 5.5 Hanse requires a 30% advance payment on any single order above USD 20,000.
- [supplier_terms.pdf#1] Northwind Marine - Supplier Terms Summary
Procurement Department, revision 7, valid from 1 July 2026. This summary is for purchase officers
and fleet superintendents. The signed frame agreements prevail if there is any conflict. 1. General
1.1 All purchase orders are raised in the ShipBuy procurement system and quoted in USD unless
stated otherwise. 1.2 Payment terms run from the date the invoice is received with a matching goods receipt. 1.3 Warranty claims must be raised in ShipBuy with photographs and the vessel's defect report. 2. Baltic Marine Spares AS
2.1 Payment terms: net 45 days.
- [delivery_moq_policy.pdf#2] orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.
Small-order fee: USD 40. 1.5 Hanse Pumps & Valves: minimum order value USD 1,000 per purchase order. Small-order fee:
USD 60. 2. Delivery Charges to Port
2.1 Standard delivery charges per purchase order, delivered to the port agent's warehouse:
Singapore USD 85; Rotterdam USD 120; Fujairah USD 95; Mumbai USD 70. 2.2 Delivery to any other port is quoted by the supplier on request. 2.3 Standard delivery time is the catalogue lead time plus 3 days for delivery to the port. 3.
- [delivery_moq_policy.pdf#1] Northwind Marine - Delivery and Minimum Order
 Policy
Procurement Department, revision 4, valid from 1 July 2026. 1. Minimum Orders
1.1 Each supplier sets a minimum order. Orders below the minimum are still accepted but attract a
small-order fee. 1.2 Baltic Marine Spares: minimum order value USD 300 per purchase order. Small-order fee: USD
35. 1.3 Kestrel Engineering Supply: minimum 5 units per part number for filters; no minimum for other
categories. Small-order fee for filter orders under 5 units: USD 25. 1.4 Orient Seaparts: minimum order value USD 500 per purchase order.

**Answer:** Orient Seaparts' payment terms are net 60 days [doc3], with a 1.5% early payment discount for payment within 15 days of the invoice [doc3]. Quotes are valid for 60 days [doc3]. Returns incur a 10% restocking fee within 45 days [doc3]. These terms affect total cost through potential discounts for early payment and restocking fees for returns. The 60-day quote validity impacts ordering timelines, requiring orders to align with valid pricing periods.

Your label: fail - all 3 facts, but '10% restocking fee within 45 days' is Kestrel's; Orient is 20% within 14 days

### 20. hr T-17 (answerable)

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

**Answer:** You can carry forward up to 5 unused annual leave days, which must be used by 31 March of the following year. Refer to section 2.3 of the leave policy.

Your label: pass - both facts

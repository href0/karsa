# Raka POS · one wholesale order

A cashier records a sale for Toko Sinar Jaya. A warehouse operator may dispatch it while the invoice remains unpaid. The owner can collect the outstanding amount after shipment.

| ID | Requirement | Acceptance |
|---|---|---|
| REQ-01 | Review a stored draft | One rice bag at 74,000, two oil bottles at 36,500 and sugar at 17,500 total 164,500 IDR |
| REQ-02 | Confirm with cash or credit | Cash covers the full price or a registered buyer receives a future due date |
| REQ-03 | Dispatch a confirmed order | Only warehouse and owner can ship. Payment is unchanged |
| REQ-04 | Collect a credit sale | Cashier or owner can settle once. Shipment is unchanged |

## Business rules

- BR-01 · Use whole rupiah. The server owns the stored total. Never accept a replacement total during payment.
- BR-02 · Confirm only DRAFT. Credit requires a known buyer and a calendar date after the business day in Asia/Jakarta. Cash must cover the total. No partial payments.
- BR-03 · Ship only PROCESSING. Deny unauthorized roles before testing order state.
- BR-04 · Settle only CREDIT. Clear the active due date, calculate change and preserve shipment state. A repeated command returns a conflict without mutating the order.

The studio adds a local cart, draft creation, order list, receivables and owner totals. The service slice starts from a stored draft. Inventory, tax, refunds, discounts, production authentication and real settlement are outside this example.

## Open decisions

The sources disagree or are silent on these points. The current rule describes what the contract and mock do today. It is not a new business rule. Roles and states are in [DOMAIN.md](DOMAIN.md), enforcement in [ARCHITECTURE.md](ARCHITECTURE.md).

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | May a credit order be settled before it is shipped? The story above collects after shipment. BR-04 only asks for CREDIT | Allowed. The mock and the studio accept it | Product owner | REQ-04, BR-04, SCR-04 | [#10](https://github.com/href0/karsa/issues/10) |
| OQ-02 | How is a cash sale to an unnamed buyer recorded? The studio sells to Pelanggan umum. The contract requires a customer_id on every order | Not possible through the contract | Product owner, then contract owner | REQ-02, BR-02, SCR-02 | [#10](https://github.com/href0/karsa/issues/10) |
| OQ-03 | A cashier takes cash and the response is lost. The order then reads PAID, without saying who collected it. What must the contract show, and who resolves a doubt? | Read the order first and never collect again on PAID. Nothing proves whose payment it was | Product owner for the procedure, contract owner for the field | REQ-04, BR-04, settleOrder | [#10](https://github.com/href0/karsa/issues/10) |
| OQ-04 | Does the business day end at midnight or when the shop closes? | Calendar date in Asia/Jakarta, read by the server | Product owner | BR-02 | Use with real credit sales |
| OQ-05 | When is a price fixed? The studio recalculates every order from its product list. BR-01 speaks of a stored total | The stored total never changes in this slice | Product owner | BR-01, REQ-01 | Adding draft creation to the contract |
| OQ-06 | Is there a latest due date or a credit limit per buyer? | Any later date, no limit | Product owner | BR-02 | Use with real buyers |
| OQ-07 | How is a wrong confirmation corrected? Refunds are excluded. Cancellation is not mentioned | No command. A confirmed order moves forward only | Product owner | BR-02, BR-03 | Use with real orders |
| OQ-08 | How many orders and users, what response time, how much downtime and data loss are acceptable, and how long are records kept? | Not set | Product owner | NFR-03 to NFR-06 | Choosing a production host |
| OQ-09 | Should a caller without an identity receive 401? Should a wrong field type be 400 or 422? The contract states neither these nor the order of checks | Mock behavior in the [error mapping](DOMAIN.md#error-mapping) | Contract owner | All commands | [#10](https://github.com/href0/karsa/issues/10) |
| OQ-10 | Is an order overdue from the day after its due date? Only the studio shows Terlambat | Derived label on that day, never stored | Product owner | SCR-04 | Adding receivables to the contract |
| OQ-11 | May any cashier act on any order? The studio shows one shop, Bandung Pusat. No source mentions branches | One shop, permission by role only | Product owner | Role matrix | A second shop |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| TESTS.md | TC-01 to TC-05 are executable in [check.py](../../scripts/check.py) and listed in the [trace table](TRACEABILITY.md) | A test needs a manual step or a real provider |

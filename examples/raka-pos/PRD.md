# Raka POS · one wholesale order

A cashier records a sale for Toko Sinar Jaya. A warehouse operator may dispatch it while the invoice remains unpaid. The cashier or owner collects the outstanding amount before or after shipment. A cash sale needs no named buyer, a credit sale does.

| ID | Requirement | Acceptance |
|---|---|---|
| REQ-01 | Review a stored draft | One rice bag at 74,000, two oil bottles at 36,500 and sugar at 17,500 total 164,500 IDR |
| REQ-02 | Confirm with cash or credit | Cash covers the full price, with or without a named buyer, or a registered buyer receives a future due date |
| REQ-03 | Dispatch a confirmed order | Only warehouse and owner can ship. Payment is unchanged |
| REQ-04 | Collect a credit sale | Cashier or owner can settle once, before or after shipment. Shipment is unchanged. The order shows who took the cash and when |

## Business rules

- BR-01 · Use whole rupiah. The server owns the stored total. Never accept a replacement total during payment.
- BR-02 · Confirm only DRAFT. Credit requires a known buyer and a calendar date after the business day in Asia/Jakarta. Cash must cover the total and may come from an unnamed buyer. No partial payments.
- BR-03 · Ship only PROCESSING. Deny unauthorized roles before testing order state.
- BR-04 · Settle only CREDIT, shipped or not. Record the staff member and the server time of the payment. Clear the active due date, calculate change and preserve shipment state. A repeated command returns a conflict without mutating the order.

The studio adds a local cart, draft creation, order list, receivables and owner totals. The service slice starts from a stored draft. Inventory, tax, refunds, discounts, production authentication and real settlement are outside this example.

## Decisions

| ID | Question | Decision | Decided by |
|---|---|---|---|
| OQ-01 | May a credit order be settled before it is shipped? | Yes. A buyer who pays early is not turned away | Product owner, 2026-12-25 |
| OQ-02 | May a cash sale have no named buyer? | Yes for cash. Credit needs a registered buyer, because the shop must know who owes it. The contract returns `customer_id: null` | Product owner, 2026-12-25. Field by the contract owner |
| OQ-03 | A cashier takes cash and the response is lost. What must the contract show, and who resolves a doubt? | Every settlement records the cashier and the time. The shop owner resolves a doubt. The order returns `paid_by` and `paid_at`. A cash sale at the counter fills them too, so that PAID always has a name and a time | Product owner, 2026-12-25. Fields by the contract owner |
| OQ-09 | Which status fits a caller without identity and a wrong field type, and in which order do the checks run? | 401 without a known identity. 400 when the body does not match the schema. 422 when it matches and a business rule refuses the payment. The order is 401, 403, 404, 400, 409, 422 | Contract owner, 2026-12-25 |

OQ-09 follows the common meaning of the codes: 401 says sign in, 403 says ask someone else. The line between 400 and 422 is the schema, so a server can reject 400 with a validator before it reads any state, and only 422 needs a message for the cashier. It costs a new code, `UNAUTHENTICATED`, and some requests that were 422 or 409 are now 400.

## Open decisions

The sources disagree or are silent on these points. The current rule describes what the contract and mock do today. It is not a new business rule. Roles and states are in [DOMAIN.md](DOMAIN.md), enforcement in [ARCHITECTURE.md](ARCHITECTURE.md).

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-04 | Does the business day end at midnight or when the shop closes? | Calendar date in Asia/Jakarta, read by the server | Product owner | BR-02 | Use with real credit sales |
| OQ-05 | When is a price fixed? The studio recalculates every order from its product list. BR-01 speaks of a stored total | The stored total never changes in this slice | Product owner | BR-01, REQ-01 | Adding draft creation to the contract |
| OQ-06 | Is there a latest due date or a credit limit per buyer? | Any later date, no limit | Product owner | BR-02 | Use with real buyers |
| OQ-07 | How is a wrong confirmation corrected? Refunds are excluded. Cancellation is not mentioned | No command. A confirmed order moves forward only | Product owner | BR-02, BR-03 | Use with real orders |
| OQ-08 | How many orders and users, what response time, how much downtime and data loss are acceptable, and how long are records kept? | Not set | Product owner | NFR-03 to NFR-06 | Choosing a production host |
| OQ-10 | Is an order overdue from the day after its due date? Only the studio shows Terlambat | Derived label on that day, never stored | Product owner | SCR-04 | Adding receivables to the contract |
| OQ-11 | May any cashier act on any order? The studio shows one shop, Bandung Pusat. No source mentions branches | One shop, permission by role only | Product owner | Role matrix | A second shop |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| TESTS.md | TC-01 to TC-08 are executable in [check.py](../../scripts/check.py) and listed in the [trace table](TRACEABILITY.md) | A test needs a manual step or a real provider |

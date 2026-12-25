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

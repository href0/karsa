# Raka domain

The service slice starts from one stored draft. Rules and open decisions (OQ) live in [PRD.md](PRD.md). This file refers to rules by ID and says who may act, what each state means and how a refusal reads. Enforcement is in [ARCHITECTURE.md](ARCHITECTURE.md).

Sources: the [contract](openapi.yaml) 0.1.0, [fixtures](fixtures.json), [mock](../../scripts/mock.py) and [studio](studio/index.html) on main at 409d4b2.

## Role matrix

| Action | Record scope | Cashier | Warehouse | Owner | Rule |
|---|---|---|---|---|---|
| getOrder | One shop, any order (OQ-11) | yes | yes | yes | Contract |
| confirmOrder | Same | yes | no | yes | Contract, SCR-02 in [the design](DESIGN.md) |
| shipOrder | Same | no | yes | yes | REQ-03, BR-03 |
| settleOrder | Same | yes | no | yes | REQ-04 |
| Save or edit a draft | Studio only | yes | no | yes | Not in the contract |
| See receivables | Studio only | yes | no | yes | Not in the contract |
| See the sales report | Studio only | no | no | yes | Not in the contract |

- The warehouse reads totals and payment status, because every order response contains them.
- A real service takes the role from the signed-in person. `X-Demo-Role` exists for local tests only. The mock answers 403 when the header is missing (OQ-09).
- A denied role is refused before the order is looked up, so the answer does not reveal whether the order exists.

## Entities

| Entity | Identity | Owner | Independent states | Invariant |
|---|---|---|---|---|
| Order | `id`, assigned by the server | The shop | Shipment (`status`) and payment (`payment`) | Total never changes in this slice, BR-01 |
| Customer | `customer_id` | The shop | None | Credit needs a registered customer, BR-02 |
| Payment | One per order. Proposed, storage only | The shop | None | At most one per order, because BR-02 excludes partial payments |
| Order line | Outside this slice | Order | None | Lines add up to the total. The contract does not carry lines (OQ-05) |

## Entity relationships

```mermaid
erDiagram
  CUSTOMER ||--o{ ORDER : places
  ORDER ||--o| PAYMENT : "is paid once by"
  ORDER ||--|{ ORDER_LINE : contains
  CUSTOMER {
    string id PK
    string name
  }
  ORDER {
    int id PK
    string customer_id FK
    string status
    string payment
    int total
    int change
    date due_date "null unless CREDIT"
  }
  PAYMENT {
    int order_id PK, FK "proposed"
    int received
    string recorded_by
    datetime recorded_at
  }
  ORDER_LINE {
    string note "outside the contract"
  }
```

An order without a payment record is a draft or an open credit sale.

## Data dictionary

All amounts are whole rupiah.

| Entity.field | Type and unit | Allowed values | Empty means | Set by | Changes when | Source |
|---|---|---|---|---|---|---|
| Order.id | integer | Fixture 1049 | Never empty | Server | Never | Contract |
| Order.customer_id | string | Registered customer | Never null. An unnamed buyer has no value yet (OQ-02) | Server, from the draft | Never in this slice | Contract |
| Order.status | text | DRAFT, PROCESSING, SHIPPED | Never null | Server | confirmOrder, shipOrder | Contract |
| Order.payment | text | UNPAID, CREDIT, PAID | Never null | Server | confirmOrder, settleOrder | Contract |
| Order.total | integer, IDR | 0 to 1,000,000,000 | Zero is a valid number in the schema. The studio never sells an empty cart | Server | Never in this slice | BR-01, contract |
| Order.change | integer, IDR | 0 to 1,000,000,000 | Zero means exact cash or not paid yet. Read `payment` to tell them apart | Server | confirmOrder with cash, settleOrder | BR-04, contract |
| Order.due_date | date, YYYY-MM-DD | After the business day at confirmation | Null unless payment is CREDIT | Client proposes, server accepts | confirmOrder with credit sets it, settleOrder clears it | BR-02, BR-04 |
| Cash.received | integer, IDR | total to 1,000,000,000 | Required | Client | Sent once | Contract |
| Payment.received | integer, IDR | Equals total + change | Required | Server | Never | Proposed |
| Payment.recorded_by | staff identity | Signed-in person | Required | Server | Never | Proposed, for OQ-03 |
| Payment.recorded_at | timestamp with zone | Server time | Required | Server | Never | Proposed, for OQ-03 |

The customer name and buying history are business data about a real shop. Keep them out of logs and error bodies. Use invented records in fixtures.

## Lifecycles

Shipment and payment move separately. Dikirim with Tempo is a normal state and never means paid.

```mermaid
stateDiagram-v2
  state "Shipment · status" as S {
    [*] --> DRAFT
    DRAFT --> PROCESSING : confirmOrder
    PROCESSING --> SHIPPED : shipOrder
  }
```

```mermaid
stateDiagram-v2
  state "Payment · payment" as P {
    [*] --> UNPAID
    UNPAID --> PAID : confirmOrder, cash
    UNPAID --> CREDIT : confirmOrder, credit
    CREDIT --> PAID : settleOrder
  }
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| confirmOrder, cash | Cashier, owner | DRAFT, UNPAID | received ≥ total | PROCESSING, PAID. Change is received − total | INVALID_STATE, INVALID_PAYMENT | 409, nothing changes |
| confirmOrder, credit | Cashier, owner | DRAFT, UNPAID | Registered customer, due date after the business day | PROCESSING, CREDIT | INVALID_STATE, INVALID_PAYMENT | 409, nothing changes |
| shipOrder | Warehouse, owner | PROCESSING, any payment | None | SHIPPED. Payment, change and due date stay | INVALID_STATE | 409, nothing changes |
| settleOrder | Cashier, owner | CREDIT, any shipment (OQ-01) | received ≥ total | PAID. Due date cleared, shipment stays | INVALID_STATE, INVALID_PAYMENT | 409, nothing changes |

| Payment \ Shipment | DRAFT | PROCESSING | SHIPPED |
|---|---|---|---|
| UNPAID | Stored draft | never | never |
| CREDIT | never | confirmOrder, credit | then shipOrder |
| PAID | never | confirmOrder with cash, or settleOrder before shipment | Any order of shipOrder and settlement |

**Forbidden** — shipping a draft, returning to DRAFT, cancelling or refunding (OQ-07), partial payment, changing the total through a payment, extending a due date, and settling twice.

### Sample run

Order 1049, total 164,500. Seen on the mock on 2026-12-25.

| Step | Shipment | Payment | Change | Due date |
|---|---|---|---|---|
| Stored draft | DRAFT | UNPAID | 0 | null |
| Cashier confirms credit | PROCESSING | CREDIT | 0 | 2027-01-08 |
| Warehouse ships | SHIPPED | CREDIT | 0 | 2027-01-08 |
| Owner settles with 200,000 | SHIPPED | PAID | 35,500 | null |
| Owner settles again | SHIPPED | PAID | 35,500 | null, with 409 |

## Time and calendar

- The business day is a calendar date in Asia/Jakarta, decided by the server. The fixture pins it to 2026-12-25. The end of the day is open (OQ-04).
- A due date is a date without a time. On 2026-12-25 the first accepted value is 2026-12-26. The same day is refused.
- The rule applies when credit is confirmed. A due date that has passed blocks neither shipment nor settlement.
- `recorded_at` is a timestamp. Never derive the business day from its UTC date.

## Error mapping

The checks run from top to bottom and the first failure wins. This is the observed order in the mock. BR-03 fixes only that the role comes before the state. The rest needs confirmation in the contract (OQ-09). Text in italics is a proposal, because the studio has no server errors yet.

| Order | Failure | Condition | Status and code | Stored state | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | Not allowed | Role missing or not in the matrix | 403 FORBIDDEN | Unchanged | *Peran Anda tidak dapat melakukan ini* | Ask someone with the role. Do not repeat |
| 2 | Unknown order | No order with this ID | 404 NOT_FOUND | Unchanged | *Pesanan tidak ditemukan* | Return to the list |
| 3 | Unreadable request | Invalid JSON, not an object, too large, or shipOrder with content | 400 INVALID_REQUEST | Unchanged | *Permintaan tidak dapat diproses* | Fix the client. Repeating does not help |
| 4 | Wrong state | Order is not in the From state of the command | 409 INVALID_STATE | Unchanged by this request | *Status pesanan sudah berubah* | Run getOrder and show the stored state |
| 5 | Invalid payment | Cash below the total, due date not later than the business day, no registered customer, unknown method, extra field or wrong type | 422 INVALID_PAYMENT | Unchanged | Masukkan nominal rupiah yang cukup, for cash. No text for the date yet, see CF-05 in [the inventory](COMPONENTS.md) | Keep the input, correct it and send again |
| – | No response | Timeout or lost connection | None | Unknown | *Hasil belum diketahui. Periksa pesanan sebelum menerima uang lagi* | Run getOrder. Send again only if the state still allows the command |

A repeated settlement always stops at 409, even with too little cash, because the state is checked before the amount.

## Differences to resolve

These are recorded, not fixed here. The studio is a separate demo by [ADR-002](../../docs/ARCHITECTURE.md).

| Difference | Contract and mock | Studio | Follow-up |
|---|---|---|---|
| Paying from the cart | Only a stored draft can be confirmed | Creates and confirms in one step | [#12](https://github.com/href0/karsa/issues/12) needs a stored draft first |
| Unnamed buyer | Not representable | Pelanggan umum, cash only | OQ-02 |
| Business day | Server value in Asia/Jakarta | Browser calendar | [#12](https://github.com/href0/karsa/issues/12) |
| Highest cash amount | 1,000,000,000 | Any safe integer | [#12](https://github.com/href0/karsa/issues/12) |
| Order total | Stored | Recalculated from the product list | OQ-05 |
| Wrong field type or extra field | The schema forbids it. The mock answers 422, and the contract names no status for it | Cannot occur | OQ-09 |
| settleOrder description | Mentions credit terms, although only cash is accepted | – | [#10](https://github.com/href0/karsa/issues/10) |

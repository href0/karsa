# Raka architecture

The design of a service beside the [mock](../../scripts/mock.py). [#11](https://github.com/href0/karsa/issues/11) built a [reference service](service/server.py) from it, for tests on one computer. A production service does not exist. Rules come from [PRD.md](PRD.md), states and failures from [DOMAIN.md](DOMAIN.md).

## Context and constraints

Cashier, warehouse and owner act on the same order from different devices. The browser and everything it sends is untrusted. The service owns identity, state, amounts and the business day. Inventory, tax, refunds, discounts, production sign-in and real settlement are outside this example.

```mermaid
flowchart LR
  Studio[Browser client] -->|untrusted input| Service
  subgraph Trusted
    Service[Order service] --> Database[(Relational database)]
    Service --> Clock[Server clock, Asia/Jakarta]
  end
```

## Non-functional requirements

| ID | Quality | Target and condition | Source and status | How it is checked |
|---|---|---|---|---|
| NFR-01 | Correct money | Whole rupiah, exact up to 1,000,000,000. No floating point | BR-01 and contract, agreed | Schema and TC-01, TC-04, TC-05 |
| NFR-02 | Durability | A successful response is sent only after the change is committed | README asks for durable orders. Wording proposed | TC-15 kills the reference service right after an answer, starts it again and reads the order. Loss of power is untested |
| NFR-03 | Load | Not set | Product owner, OQ-08 | – |
| NFR-04 | Response time | Not set | Product owner, OQ-08 | – |
| NFR-05 | Availability and recovery | Not set | Product owner, OQ-08 | – |
| NFR-06 | Retention | Not set | Product owner, OQ-08 | – |
| NFR-07 | Request size | At most 4,096 bytes per command | Mock and reference service | TC-13. 4,096 bytes are accepted, 4,097 give 400 |

## Read and write paths

- **Read:** request → identity → role → one order by ID → response. No list exists in this contract.
- **Write:** request → identity → role → order exists → readable body → transaction (lock, state, amount or date, write) → commit → response. The order of failures matches the [error mapping](DOMAIN.md#error-mapping).

## Transaction boundaries

Each command is one database transaction on one order. Read committed isolation is enough, because every command locks the order row before it checks the state.

| Command | Locks or version check | Changes together | Stays outside | Two at once |
|---|---|---|---|---|
| confirmOrder, cash | Order row | status, payment, change and the payment record | Receipt printing, messages | The first commit wins. The second sees PROCESSING and gets 409 |
| confirmOrder, credit | Order row | status, payment, due_date | Messages | Same |
| shipOrder | Order row | status only | Delivery notes, messages | Two shipments: one wins, the other gets 409 |
| settleOrder | Order row | payment, change, due_date and the payment record | Receipt printing, messages | Two settlements: one wins, the other gets 409 |

Shipment and settlement of one order may arrive together. Both succeed, one after the other. Write only the columns named above. Saving a whole order read earlier could turn PAID back into CREDIT. TC-11 notices that.

The reference service uses SQLite, which has one write lock for the whole file. Commands on different orders wait for each other there. The results are the same as with a lock on the order row.

## Server-owned invariants

A client may send only `method`, `received` and `due_date`. The server ignores no extra field. It refuses the request.

| ID | Invariant | Rule | Enforced at | Second guard | Evidence |
|---|---|---|---|---|---|
| INV-01 | A payment never changes the total | BR-01 | No command writes total | Range check on total | TC-04 for settlement. TC-08 refuses an extra `total` field |
| INV-02 | An order has at most one payment | BR-02, BR-04 | State check under the lock | Primary key on payments.order_id | TC-04 one after another, TC-09 at the same time. Without the lock the key still refuses the second payment |
| INV-03 | change = received − total, and received ≥ total | BR-02, BR-04 | Command calculates it in the transaction | None. It spans two tables | TC-04, TC-05 |
| INV-04 | A due date exists exactly while payment is CREDIT | BR-02, BR-04 | Command writes both together | Check constraint | TC-02, TC-04, TC-16 |
| INV-05 | UNPAID exists exactly while status is DRAFT | BR-02, BR-03 | State check | Check constraint | TC-01 refuses shipping a draft, TC-16 |
| INV-06 | Credit has a registered customer. Cash may have none | BR-02 | Command refuses credit without a customer | Foreign key and check constraint. An unknown ID cannot be stored with an order | TC-06 for a missing customer, TC-16 for an unknown one |
| INV-07 | The due date was later than the business day when credit was confirmed | BR-02 | Command uses the server clock | None. A constraint against today would block later shipment of an overdue order | TC-02 with a fixed date, TC-14 after midnight in Jakarta |
| INV-08 | Shipping changes no payment field, and paying changes no shipment field | BR-03, BR-04 | Command writes only its own columns | None | TC-03, TC-04, TC-11 at the same time |
| INV-09 | Only the listed roles can run a command | REQ-03, REQ-04, contract | Service, before the order is read | None | TC-03, TC-04, TC-17, TC-18 with synthetic roles |
| INV-10 | paid_by and paid_at exist exactly while payment is PAID, and come from the server | BR-04, OQ-03 | Command inserts the payment record with the state change | Required columns in payments | TC-04, TC-06. The request schema refuses extra fields, TC-08 |

## Proposed storage

```sql
create table customers (
  id   text primary key,
  name text not null
);
create table orders (
  id          bigint  primary key,
  customer_id text    references customers (id),
  status      text    not null check (status in ('DRAFT', 'PROCESSING', 'SHIPPED')),
  payment     text    not null check (payment in ('UNPAID', 'CREDIT', 'PAID')),
  total       integer not null check (total between 0 and 1000000000),
  change      integer not null default 0 check (change between 0 and 1000000000),
  due_date    date,
  check ((status = 'DRAFT') = (payment = 'UNPAID')),
  check ((payment = 'CREDIT') = (due_date is not null)),
  check (payment = 'PAID' or change = 0),
  check (payment <> 'CREDIT' or customer_id is not null)
);
create table payments (
  order_id    bigint  primary key references orders (id),
  received    integer not null check (received between 0 and 1000000000),
  recorded_by text    not null,
  recorded_at timestamptz not null default now()
);
```

`paid_by` and `paid_at` in the contract are read from the payment record, so they exist exactly when the order is PAID.

Settlement of order 1049 with 200,000, after identity, role and body are accepted:

```sql
begin;
select payment, total from orders where id = 1049 for update;
-- no row: roll back, 404. payment is not CREDIT: roll back, 409. 200000 < total: roll back, 422
update orders set payment = 'PAID', change = 200000 - total, due_date = null where id = 1049;
insert into payments (order_id, received, recorded_by) values (1049, 200000, 'staff-id');
commit;
```

**Storage trial · 2026-12-25** — Run by hand on PostgreSQL 16.16 with two connections. Two settlements at once left one payment and one change of 35,500. The second connection waited, then saw PAID. A shipment and a settlement at once ended as SHIPPED and PAID. A second payment row, PAID with a due date, CREDIT without one, change on an unpaid order and an unknown customer were all refused by the database. After customer_id became nullable, a second run accepted cash without a customer and refused credit without one. This tested the storage design, not a service. The reference service keeps the same tables in [SQLite](service/schema.sql), and TC-16 repeats the refusals there.

## Critical path trace

The owner settles 1049 and the request arrives a second time.

| Step | Decision | Source | Evidence |
|---|---|---|---|
| Requirement | Collect a credit sale once | REQ-04, BR-04 | [PRD.md](PRD.md) |
| Permission | Cashier or owner. The warehouse gets 403 before the order is read | [Role matrix](DOMAIN.md#role-matrix), INV-09 | TC-04 |
| Storage constraint | The second request waits for the row lock, then finds PAID. If a faulty service skipped the check, the primary key on payments would refuse a second row | INV-02 | TC-09 and the broken copies in [the service tests](service/test.py), storage trial |
| Response | First 200 with PAID, change 35,500 and no due date. Then 409 INVALID_STATE without a change | settleOrder | TC-04 |
| Recovery, 409 | Run getOrder and show PAID. Do not collect again | [Error mapping](DOMAIN.md#error-mapping) | TC-04 reads the order after the repeat |
| Recovery, no response | Run getOrder. CREDIT means nothing was stored, so send again. PAID means someone collected it | OQ-03 | `paid_by` and `paid_at` show who took it. TC-04 |

If two people each took 200,000 in cash, the order holds one payment and names one of them. The other sees that name, knows the own payment was not stored and reports it. The shop owner resolves the doubt.

## Data and operations

- **Indexes:** the primary keys serve every query in this contract. Add an index for receivables when a list operation exists.
- **Migration:** there is no stored data to migrate. Create the constraints with the first schema. Later, add a column as optional, fill it, switch the service, then make it required. Each step can be rolled back until the last one.
- **Backup and restore:** required before real use. The allowed data loss is not set (OQ-08).
- **Monitoring:** count responses by code. A rise in 409 on settleOrder points to double collection or lost responses. Log order ID, command, role and code, never customer names or request bodies.
- **Failure isolation:** printing and messages run after the commit. Their failure never reverses a payment.

## Production controls and mock behavior

Both servers pass the same [cases](provider-cases.json). They differ behind the contract.

| Control | Production requires | Mock does | Reference service does |
|---|---|---|---|
| Identity | Signed-in person, role from the server | Trusts the X-Demo-Role header | Same header, mapped to test staff on the server. Never a model for production |
| Permission | Checked on the server for action and record | Checks the role | Checks the role before it reads the order |
| Durability | Commit before the response, backup | Keeps orders in memory. A restart resets them | Commits to a file first. With `--db` the orders survive a restart. No backup |
| Concurrency | Lock and unique payment | Handles one request at a time, so a race cannot occur | Handles requests at the same time, with one write lock and a unique payment |
| Business day | Server clock in Asia/Jakarta | Time of the fixture or the seed | Same. With `--db` the clock of the computer |
| Customer | Looked up in a register | Checks that the ID is not empty. Accepts a seed with an unknown one | Has a register. Refuses a seed with an unknown customer |
| Payment evidence | Who, when and how much | Keeps who, when and the change | Keeps a payment record with the amount |
| Time of a payment | Any UTC offset, as the contract says | Repeats its test clock as it was set | Writes shop time. The same moment, recorded in [journeys.json](journeys.json) |
| Address that is no order, such as a number with a leading zero, without identity | Refused | 401 | 404. With an identity both answer 404 |
| Failure inside | A stable answer without details | None expected | 500 without a body, which the contract does not describe. The transaction is undone |
| Reset | Must not exist | POST /test/reset | The same, only on a temporary database. Absent with `--db` |
| Transport | HTTPS and an agreed browser origin | Plain HTTP on loopback, no CORS. During development [one server](../../docs/CLIENT.md#one-origin-during-development) gives out the page and passes its requests on | Same |
| Monitoring and logs | Counts by code without personal data | Path and status of each request | Same |

The studio enforces nothing. It hides buttons by role and stores its data in the page. The [client page](README.md#use-the-client) enforces nothing either. It offers what the state allows to every role, so that a refusal by the server can be seen.

## ADR-01 · One service with one relational database

- **Status:** accepted for the reference service in [#11](https://github.com/href0/karsa/issues/11) on 2026-12-25. TC-09 to TC-12 and TC-15 passed. Open for production.
- **Context:** several devices act on one order, and BR-04 allows one settlement. No load target exists (OQ-08).
- **Choice:** one service process in front of one relational database. The engine for production stays open. The storage above was tried on PostgreSQL, and the reference service runs it on SQLite.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| One service, one database | One deployment, one backup | The counter cannot confirm or settle until it returns. No conflicting payments | INV-01 to INV-09 |
| Orders stored on each device, synchronized later | Synchronization and conflict screens on every client | The counter keeps working. Two devices can both settle one order, and staff must sort it out by hand | Misses INV-02 while offline |

- **Consequences:** a network failure stops new confirmations. The studio stays an offline demo and does not show this.
- **Revisit when:** the owner requires sales during an outage, or sets a load that one database cannot serve.

## ADR-02 · Keep one payment record beside the order

- **Status:** accepted on 2026-12-25 with [#11](https://github.com/href0/karsa/issues/11). Contract 0.2.0 returns who and when as paid_by and paid_at. The key stopped a second payment when the lock was removed on purpose.
- **Context:** BR-04 answers a repeated settlement with a conflict. The order alone cannot say who took the cash.
- **Choice:** insert a payment row in the same transaction as the state change. Keep 409 for repeats as BR-04 and the contract require.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| Order row and payment row | One more table and insert | Both are stored or neither. The key refuses a second payment | INV-02 with two guards, and the evidence OQ-03 requires |
| Order row only | Nothing extra | The state check still allows one settlement. Nobody can tell whose cash was recorded | INV-02 with one guard |
| Request key that repeats the first answer | Client keys and stored responses | A lost response is repaired by sending again | Changes BR-04 and the contract, so it needs the owner |

- **Consequences:** a payment must never be edited in place. A correction needs its own rule (OQ-07).
- **Revisit when:** partial payments or refunds enter the scope, or the owner wants a repeated request to return the first answer.

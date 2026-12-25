# Clinic architecture

A proposal for a service that does not exist. Rules come from [PRD.md](PRD.md), states and failures from [DOMAIN.md](DOMAIN.md). This file says where they are enforced.

## Context and constraints

Visitors use their own phones. Reception and the manager use the clinic's computers. Whatever a client sends is untrusted, including its clock and a list of free times that it loaded a minute ago. The service owns identity, seats, state and time. Sign-in, the schedule, reminders and health records are outside this example.

```mermaid
flowchart LR
  Phone[Visitor's phone] -->|untrusted input| Service
  Desk[Front desk] -->|untrusted input| Service
  subgraph Trusted
    Service[Booking service] --> Database[(Relational database)]
    Service --> Clock[Server clock]
  end
```

## Non-functional requirements

| ID | Quality | Target and condition | Source and status | How it is checked |
|---|---|---|---|---|
| NFR-01 | No overbooking | Active bookings ≤ seats after every commit, with any number of requests at once | BR-02 | TC-02, TC-03 and the storage trial below |
| NFR-02 | Durability | 201 is sent only after the commit | Proposed | Restart the service after a 201 and read the booking. Pending, no service |
| NFR-03 | Privacy | No health information in any field, log or error. Names only for the visitor and the staff | [#9](https://github.com/href0/karsa/issues/9), BR-07 | TC-08, TC-10 and a log review. The review is pending |
| NFR-04 | Load | Not set | Clinic manager, OQ-08 | – |
| NFR-05 | Response time | Not set | Clinic manager, OQ-08 | – |
| NFR-06 | Availability and recovery | Not set | Clinic manager, OQ-08 | – |
| NFR-07 | Retention | Not set | Clinic manager, OQ-08 | – |
| NFR-08 | Result size | One clinic day per request, at most 50 times and 500 bookings | Proposed in the [contract](openapi.yaml). 50 times with 10 seats | Contract. The service must refuse a schedule above 50 times a day |

## Read and write paths

- **Read:** request → identity → one clinic day → query → response. listBookings filters by the signed-in visitor inside the query, not after it.
- **Write:** request → identity → role → readable body → transaction (locks, record exists, guards, write) → commit → response. The order of refusals matches the [error mapping](DOMAIN.md#error-mapping).

A list of free times is old as soon as it is sent. No write relies on it.

## Transaction boundaries

Read committed isolation is enough, because each command locks before it reads what it decides on. Locks are always taken in the order visitor, slot, booking.

| Command | Locks or version check | Changes together | Stays outside | Two at once |
|---|---|---|---|---|
| createBooking | Visitor row, then slot row. Count active bookings after both | One new booking | Messages, calendars | Same seat: the first lock holder wins, the other waits, counts again and gets SLOT_FULL. Same visitor, overlapping times: the second gets ALREADY_BOOKED |
| cancelBooking | Booking row | status, cancelled_at | Messages | The second sees CANCELLED and returns the same booking |
| changeCapacity | Slot row. Count active bookings after the lock | capacity | Messages | Against a booking: one waits for the other. Two seats, one booked: either the new booking or the reduction to one seat succeeds, never both. Two managers: the last number stays |

## Server-owned invariants

| ID | Invariant | Rule | Enforced at | Second guard | Evidence |
|---|---|---|---|---|---|
| INV-01 | Active bookings of a slot ≤ capacity | BR-02, BR-06 | Count under the slot lock in createBooking and changeCapacity | None. It spans two tables. See ADR-01 | TC-02, TC-03, TC-09. At the same time: storage trial. Provider test pending |
| INV-02 | A visitor's active bookings never overlap | BR-04 | Check under the visitor lock | Exclusion constraint on visitor and time range | TC-04, TC-05, storage trial |
| INV-03 | A booking starts before its time starts | BR-01 | Guard with the server clock | None. A constraint cannot compare with the current time | TC-07 with a fixed clock |
| INV-04 | `cancelled_at` exists exactly while CANCELLED | BR-05 | Command writes both | Check constraint | TC-06, storage trial |
| INV-05 | A visitor cancels only their own booking, up to two hours before | BR-05, BR-07 | Guard on the locked booking and the session | None | TC-06, TC-08 |
| INV-06 | Two times in one room never overlap | – | Schedule, outside this slice | Exclusion constraint on room and time range | Storage trial |
| INV-07 | Only the manager changes capacity | BR-06 | Service, before the slot is read | None | TC-08 with synthetic roles |

## Proposed storage

```sql
create extension btree_gist;
create table visitors (
  id   text primary key,
  name text not null
);
create table slots (
  id        text primary key,
  room      text not null,
  starts_at timestamptz not null,
  ends_at   timestamptz not null check (ends_at > starts_at),
  capacity  integer not null check (capacity between 0 and 10),
  exclude using gist (room with =, tstzrange(starts_at, ends_at) with &&)
);
create index slots_by_start on slots (starts_at);
create table bookings (
  id           bigint generated always as identity primary key,
  slot_id      text not null references slots (id),
  visitor_id   text not null references visitors (id),
  visit        tstzrange not null,
  status       text not null default 'BOOKED' check (status in ('BOOKED', 'CANCELLED')),
  cancelled_at timestamptz,
  check ((status = 'CANCELLED') = (cancelled_at is not null)),
  constraint one_visit_at_a_time
    exclude using gist (visitor_id with =, visit with &&) where (status = 'BOOKED')
);
create index active_by_slot on bookings (slot_id) where (status = 'BOOKED');
```

`visit` copies the start and end of the slot, because an exclusion constraint cannot look into another table. The copy stays right only while a slot never moves. Moving a slot needs a rule first (OQ-03).

Ayu asks for the last seat at 09:30, after identity, role and body are accepted:

```sql
begin;
select id from visitors where id = 'v-ayu' for update;
select starts_at, ends_at, capacity from slots where id = 'A-0930' for update;
-- no row: roll back, 404
select 1 from bookings where visitor_id = 'v-ayu' and status = 'BOOKED'
  and visit && '[2026-12-28 09:30+08, 2026-12-28 10:00+08)';
-- a row: roll back, ALREADY_BOOKED. now() >= starts_at or capacity = 0: roll back, SLOT_CLOSED
select count(*) from bookings where slot_id = 'A-0930' and status = 'BOOKED';
-- count >= capacity: roll back, SLOT_FULL
insert into bookings (slot_id, visitor_id, visit)
  values ('A-0930', 'v-ayu', '[2026-12-28 09:30+08, 2026-12-28 10:00+08)');
commit;
```

**Storage trial · 2026-12-25** — Run by hand on PostgreSQL 16.16, each request on its own connection, with two seats and one booked. The trial tests the storage design, not a service.

| Trial | Result |
|---|---|
| Two visitors at once | One booking stored, the other request found no seat |
| Twenty visitors at once | One winner, two active bookings |
| Two visitors at once **without** the slot lock | Both stored. Three active bookings on two seats |
| One visitor, two overlapping times at once, ten rounds | One booking each round, no error |
| The same **without** the visitor lock | One booking, but the other request ended in a constraint error, or in a deadlock error in another run |
| Two times that touch at 10:00 | Both stored |
| A booking against a reduction to one seat | The booking was stored, the reduction was refused |
| Two cancellations at once | One change. The second saw CANCELLED |
| Overlapping times in a room, 11 seats, CANCELLED without a time, unknown visitor | Refused by the database |

## Critical path trace

Two people at the last seat, and one of them gets no answer.

| Step | Decision | Source | Evidence |
|---|---|---|---|
| Requirement | One winner, and the other person books another time | REQ-03, BR-03 | [PRD.md](PRD.md) |
| Permission | Any signed-in visitor, for themselves only | [Role matrix](DOMAIN.md#role-matrix) | TC-08, TC-10 |
| Storage constraint | The second request waits for the slot lock and counts two bookings on two seats | INV-01 | Storage trial. Provider test pending |
| Response, winner | 201 with the booking | createBooking | TC-02, TC-03 |
| Response, other person | 409 SLOT_FULL. Nothing is stored | createBooking | TC-03 in both orders |
| Recovery, refused | Read the list again, offer the nearest open times, book only after a choice | BR-03, SCR-02 | TC-03 |
| Recovery, no answer | Read listBookings. If the booking is missing, send the same request again before choosing another time, because the first one can still arrive. 201 or ALREADY_BOOKED proves that the seat is held | [Error mapping](DOMAIN.md#error-mapping) | TC-04 |

## Data and operations

- **Indexes:** one for the times of a day, one for active bookings of a slot. The exclusion constraint also serves the bookings of one visitor.
- **Migration:** there is no stored data. Create the constraints with the first schema.
- **Retention, backup and restore:** required before real use, targets not set (OQ-08).
- **Monitoring:** count answers by code. Many SLOT_FULL answers mean that lists are old or seats are scarce. Log slot ID, command, role and code. Never log names or bodies.
- **Failure isolation:** messages run after the commit. Their failure never undoes a booking.

## Production controls and mock behavior

| Control | Production requires | Mock does | Gap closed by |
|---|---|---|---|
| Identity | Session from a sign-in, role from the server | Trusts the actor that the page or the test passes in | OQ-06. Nothing planned |
| Permission | Checked on the server for action and record | Same checks, on an actor that anyone can choose | A real service |
| Durability | Commit before the answer, backup | One object in memory. A reload resets it | A real service |
| Concurrency | Row locks as above | One request at a time, so order is always clear and a true race cannot occur | A real service with TC-03 on two connections |
| Clock | Server clock | A fixed time that the tests and the page set | A real service |
| Transport | HTTPS | None. The page calls a function | A real service |
| Logs | Codes and IDs, no names | None | A real service |

## ADR-01 · Lock the slot and count

- **Status:** proposed on 2026-12-25, not reviewed by an owner.
- **Context:** two requests can both see one free seat. BR-02 allows only one of them, and BR-06 lets the number of seats change.
- **Choice:** lock the slot row, count the active bookings, then insert.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| Lock the slot and count | One extra statement. Bookings of one slot run one after another | A code path that forgets the lock overbooks, as the trial shows. All writes to a slot must use the same path | INV-01 with one guard |
| Number the seats, with a unique key on slot and seat for active bookings | The service must find a free number and try again after a collision. Removing seats means moving numbers | The key refuses a second booking of one seat, even without a lock | INV-01 with two guards, more code for BR-06 |

- **Consequences:** INV-01 has no second guard in the database. The provider needs a test with two connections before use.
- **Revisit when:** another program writes bookings, or one slot has more than 10 seats.

## ADR-02 · No hold while choosing

- **Status:** proposed on 2026-12-25. OQ-02 leaves the decision to the clinic manager.
- **Context:** a visitor can lose a time between choosing and booking.
- **Choice:** choosing changes nothing on the server. Only createBooking takes a seat.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| No hold | Nothing extra. One tap after choosing | The visitor sees SLOT_FULL and chooses again | INV-01, BR-03 |
| Hold for some minutes | A third state, an expiry time and a job or rule that frees seats | An abandoned hold blocks a seat that someone else wanted | INV-01, needs a new rule |

- **Consequences:** the interface must handle SLOT_FULL well, because it will happen. That is SCR-02.
- **Revisit when:** booking needs more than one step, for example a form.

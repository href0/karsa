# Clinic domain

Requirements, business rules (BR) and open decisions (OQ) live in [PRD.md](PRD.md). Enforcement is in [ARCHITECTURE.md](ARCHITECTURE.md).

A **time** in the text is a **slot** in the contract: one room, one start, one end and a number of seats.

## Role matrix

| Action | Record scope | Visitor | Receptionist | Manager | Rule |
|---|---|---|---|---|---|
| listSlots | Any day, without names | yes | yes | yes | BR-07 |
| listBookings | All bookings of the day | own only, others are left out | yes | yes | BR-07 |
| createBooking | For a registered visitor | own only, without naming anyone | yes, naming the visitor | yes, naming the visitor | BR-04 |
| cancelBooking | Any booking | own only, until two hours before. Others are answered as unknown | until the start | until the start | BR-05 |
| changeCapacity | Any time that has not started | no | no | yes | BR-06 |

The server reads the person and the role from the session. A visitor never sends their own identity. An unknown caller receives 401 for every action. The mock trusts the actor that the page or the test gives it.

## Entities

| Entity | Identity | Owner | Independent states | Invariant |
|---|---|---|---|---|
| Slot | `id`, assigned by the server | The clinic | None stored. OPEN, FULL and CLOSED are derived | Active bookings ≤ capacity, BR-02 |
| Booking | `id`, assigned by the server | The visitor, managed by the clinic | `status` | No overlap with another active booking of the same visitor, BR-04 |
| Visitor | `id` | The clinic | None | Registered before the first booking, OQ-06 |

## Entity relationships

```mermaid
erDiagram
  SLOT ||--o{ BOOKING : "has seats taken by"
  VISITOR ||--o{ BOOKING : holds
  SLOT {
    string id PK
    string room
    datetime starts_at
    datetime ends_at
    int capacity
  }
  BOOKING {
    string id PK
    string slot_id FK
    string visitor_id FK
    string status
    datetime cancelled_at "null while BOOKED"
  }
  VISITOR {
    string id PK
    string name
  }
```

BR-02 and BR-04 each span several rows, so the diagram cannot show them.

## Data dictionary

| Entity.field | Type and unit | Allowed values | Empty means | Set by | Changes when | Source |
|---|---|---|---|---|---|---|
| Slot.id, Booking.id, Visitor.id | text, at most 40 | Opaque | Never empty | Server | Never | Contract |
| Slot.room | text, at most 40 | Any | Never empty | Schedule, outside this slice | Never in this slice | Contract |
| Slot.starts_at, ends_at | timestamp with offset | End after start, no overlap within a room | Never null | Schedule | Never in this slice, OQ-03 | BR-01 |
| Slot.capacity | integer, seats | 0 to 10 | Zero closes the time. It never means unknown | Manager | changeCapacity | BR-06 |
| Slot.free | integer, seats | 0 to capacity | Zero with capacity above zero means full | Derived by the server | createBooking, cancelBooking, changeCapacity | BR-02 |
| Slot.state | text | CLOSED if started or without seats, else FULL if no seat is free, else OPEN | Never null | Derived by the server when read | Also changes by itself when the time starts | BR-01, BR-02 |
| SlotList.time_zone | IANA name | Asia/Makassar in the fixture | Never empty | Server | Never in this slice, OQ-09 | BR-01 |
| Booking.status | text | BOOKED, CANCELLED | Never null | Server | createBooking, cancelBooking | BR-05 |
| Booking.cancelled_at | timestamp with offset | Server time | Null while BOOKED | Server | cancelBooking, once | BR-05 |
| Visitor.name | text, at most 80, personal | Any | Never empty | Registration, outside this slice | Never in this slice | BR-07 |

Name and booking together show that a person visits a clinic. Treat both as confidential, even without a reason for the visit. The visitor and the staff may read them. Keep them out of logs and error bodies.

## Lifecycles

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| createBooking | Visitor, receptionist, manager | No active overlap for this visitor | Time not started, seats above zero, a seat free | New booking, BOOKED | ALREADY_BOOKED, SLOT_CLOSED, SLOT_FULL | 409 ALREADY_BOOKED. No second seat |
| cancelBooking | Owner of the booking, receptionist, manager | BOOKED | Limit for the role, BR-05 | CANCELLED, seat free | CANCEL_TOO_LATE | 200 with the same booking and the first `cancelled_at`, also after the limit |
| changeCapacity | Manager | Time not started | New number ≥ active bookings | Same time, new number of seats | SLOT_CLOSED, CAPACITY_BELOW_BOOKED | 200, nothing changes |

A repeated booking and a repeated cancellation answer differently on purpose. A person who cancels twice wants what is already true. A person who books twice might want a second seat, and the answer must say that there is none.

**Forbidden** — returning a cancelled booking to BOOKED, booking two seats at once, moving a booking to another time (OQ-03), booking a started time, and removing a seat that someone holds.

### Sample run

The time at 09:30 has 2 seats. Eka holds one. Checked by TC-02, TC-03 and TC-06.

| Step | Active | Free | State |
|---|---|---|---|
| Start | Eka | 1 | OPEN |
| Ayu's request is committed | Eka, Ayu | 0 | FULL |
| Bima's request arrives and is refused | Eka, Ayu | 0 | FULL |
| Bima books 09:45 in Room B | Eka, Ayu | 0 | FULL |

## Time and calendar

| Question | Answer |
|---|---|
| Whose clock decides? | The server's. The clock of a phone only formats |
| Which day does a time belong to? | The calendar day in the clinic's zone |
| What does the client send? | A calendar date for a list and an ID for a command. Never a time of its own |
| What does the server send? | Timestamps with the clinic's offset, and the zone name once per list |
| What does a person see? | Clinic time first with the zone's short name. If the phone is in another zone, its own time beside it |

The same moment on Monday 28 December 2026:

| Moment | UTC | Makassar, WITA | Jakarta, WIB |
|---|---|---|---|
| Earliest time | Sunday 23:00 | Monday 07:00 | Monday 06:00 |
| Contested time | Monday 01:30 | Monday 09:30 | Monday 08:30 |
| Last moment for a visitor to cancel 09:30 | Sunday 23:30 | Monday 07:30:00 | Monday 06:30:00 |

A day taken from the UTC date would put the earliest time on Sunday. These zones have no clock changes. A zone with daylight saving needs a rule for repeated and skipped hours first (OQ-09).

## Error mapping

The checks run from top to bottom and the first failure wins. Every refusal leaves the stored data unchanged.

| Order | Command | Failure | Condition | Status and code | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | All | Not signed in | No valid session | 401 UNAUTHENTICATED | Sign in again. Nothing was changed. | Sign in, then repeat |
| 2 | changeCapacity | Not allowed | Role is not manager | 403 FORBIDDEN | Only the clinic manager can change seats. Nothing was changed. | Ask the manager |
| 3 | All | Unreadable request | Missing, extra or malformed field. A visitor who names a visitor, or staff who name none | 400 INVALID_REQUEST | The request could not be read. Nothing was changed. | Fix the client. Repeating does not help |
| 4 | createBooking, cancelBooking, changeCapacity | Unknown record | No such time, visitor or booking, or a visitor asks for someone else's booking | 404 NOT_FOUND | This time or booking no longer exists. Reload the list. | Reload |
| 5 | createBooking | Overlap | The visitor holds an active booking that overlaps | 409 ALREADY_BOOKED | You already have a booking at that time. It is listed under your bookings. | listBookings. The earlier request may have worked |
| 6 | createBooking, changeCapacity | Closed | The time has started. For createBooking also if it has no seats | 409 SLOT_CLOSED | This time is closed. Nothing was changed. | listSlots, choose another time |
| 7 | createBooking | Full | Active bookings = capacity | 409 SLOT_FULL | The last seat was just taken. Nothing was booked for you. | listSlots, choose one of the nearest open times |
| 8 | cancelBooking | Too late | Past the limit of the role. An already cancelled booking never reaches this check | 409 CANCEL_TOO_LATE | It is too late to cancel this booking. Until the visit starts, a visitor can still ask the front desk. | Call the clinic |
| 9 | changeCapacity | Seats in use | New number below the active bookings | 409 CAPACITY_BELOW_BOOKED | More visitors are booked than that. Cancel a booking before removing seats. | listBookings, agree with a visitor, cancel, then repeat |
| – | createBooking, cancelBooking | No response | Timeout or lost connection | None, stored state unknown | We do not know yet whether that was saved. Check your bookings before you try again. | listBookings. A listed booking is held. A missing one was not saved at the time of the check, but the first request can still arrive. Send the same request again first, which is safe. Choose another time only after it gets an answer, or both could be held |

Overlap comes before full for a reason. Ayu takes the last seat, the answer is lost, and Ayu sends the request again. The time is now full because of Ayu. SLOT_FULL would tell Ayu the opposite of the truth.

# Clinic acceptance tests

Every test starts from a new copy of [fixtures.js](fixtures.js) and runs in [check.mjs](check.mjs). The clock stands at Friday 25 December 2026, 10:00 in Makassar, unless the test sets it. Each refusal also compares the stored data before and after.

## Two people at the last seat

### TC-03 · REQ-03

- **Seed and actors:** 09:30 has two seats, one is booked by Eka. Ayu and Bima have both read a list with one seat left.
- **Action:** both send createBooking for `A-0930`. The test runs twice, once with Ayu first and once with Bima first.
- **Expected response:** 201 for the first request, 409 SLOT_FULL for the second.
- **Expected stored state:** two active bookings, Eka and the winner. The other person has none.
- **Recovery:** the other person reads the list again. The nearest open times are 09:45, 10:00 and 07:00. Booking 09:45 returns 201. If Bima already holds 10:00, only 07:00 is offered, because 09:45 would overlap.
- **Evidence:** `check.mjs`. The order is simulated. Requests on two connections were tried on the [storage design](ARCHITECTURE.md#proposed-storage) only.

### TC-04 · REQ-02

- **Seed and actor:** the same time. Ayu books it and the answer is lost.
- **Action:** Ayu sends the same request again. The test also covers a first request that arrives late: Ayu's list is empty, the repeat is stored, then the late one arrives.
- **Expected response:** 409 ALREADY_BOOKED for the request that comes second, not SLOT_FULL, although no seat is free.
- **Expected stored state:** one booking for Ayu. listBookings shows it.
- **Evidence:** `check.mjs`

## All tests

| ID | Requirement | Scenario | Expected result |
|---|---|---|---|
| TC-01 | REQ-01 | List Monday and the day before | Six times with their states. 07:00 belongs to Monday, although it is Sunday in UTC. 09:30 in Makassar reads 08:30 in Jakarta |
| TC-02 | REQ-02 | Ayu takes the last seat. The desk books 10:00 for Bima | 201. 09:30 is FULL with two bookings |
| TC-03 | REQ-03 | Two people at the last seat, in both orders | One winner. The other books the nearest alternative |
| TC-04 | REQ-02, REQ-03 | A lost answer and a repeated request | ALREADY_BOOKED and one booking |
| TC-05 | REQ-02 | Overlapping and touching times | 09:45 refused beside 09:30. 10:00 accepted, in either order |
| TC-06 | REQ-04 | Cancel exactly two hours before, one second later, at the desk and twice | Accepted, CANCEL_TOO_LATE, accepted until the start, unchanged on repeat. The seat can be booked again, also by the same person |
| TC-07 | REQ-02 | Book one second before the start, at the start, and a time without seats | Accepted, SLOT_CLOSED, SLOT_CLOSED |
| TC-08 | REQ-05, REQ-06 | No session, someone else's booking, and seats changed by the wrong role | 401 for all five operations, 404 as for an unknown booking, 403. No names in the list of times |
| TC-09 | REQ-05 | Set 1, 2, 3, 0 and 11 seats, an unknown time and a started time | Refused below two bookings, accepted, open again, closed, refused, 404, SLOT_CLOSED |
| TC-10 | REQ-02, REQ-06 | A free text field, a visitor who names a visitor, staff who name none, impossible dates | INVALID_REQUEST. An unknown visitor gives NOT_FOUND |

**Not covered:** HTTP, real sign-in, durability and two requests at the same moment against a service.

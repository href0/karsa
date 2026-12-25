# Clinic booking · revision 1

An invented clinic, invented visitors and invented times. No clinic was interviewed. Every rule below is an assumption of this example, except where [#9](https://github.com/href0/karsa/issues/9) asks for it.

## Outcome

A visitor who wants a time at the clinic either holds a seat or knows at once that they do not.

- **Actor and trigger:** a visitor picks a time on a phone. A receptionist does the same for someone at the desk.
- **Friction today:** two people are promised one seat, and one of them finds out at the clinic. Assumed, not measured.
- **Result:** no time ever holds more active bookings than seats. The person who loses a race can book another time without starting over.
- **Baseline:** not measured.

## Scope

- **Included:** the times of one clinic day, booking one seat, losing a race, cancelling, changing the number of seats, and the list at the front desk.
- **Excluded:** medical records, reasons for a visit, real appointments, payment, reminders, attendance, waiting lists and creating the schedule.
- **Constraints:** one clinic in one time zone. Visitors may be in another one. No field accepts health information.

| ID | User story | Rule | Given / When / Then | Failure outcome |
|---|---|---|---|---|
| REQ-01 | A visitor sees which times are open, without guessing the time zone | BR-01, BR-07 | Given Ayu's phone is set to Jakarta. When Ayu opens Monday 28 December. Then the time reads 09:30 WITA with 08:30 WIB beside it and 1 seat left | A day without times shows an empty list. A malformed date is refused |
| REQ-02 | A visitor, or a receptionist for a visitor, books one seat | BR-02, BR-04 | Given one seat is left at 09:30. When Ayu books it. Then Ayu holds it and the time is full | A booking that overlaps Ayu's own is refused. The first booking stays |
| REQ-03 | A visitor who loses the last seat recovers | BR-03 | Given Ayu and Bima both see the last seat at 09:30. When Ayu's request arrives first. Then Bima books nothing, is offered 09:45, 10:00 and 07:00, and books 09:45 | After no answer, Bima checks their bookings. If the booking is missing, Bima sends the same request again before choosing another time |
| REQ-04 | A visitor or the front desk cancels a booking and frees the seat | BR-05 | Given Eka holds 09:30. When Eka cancels at 07:30:00. Then the seat is open again | One second later the visitor is sent to the front desk |
| REQ-05 | The manager changes the seats of a time | BR-06 | Given two visitors hold 09:00. When the manager sets 3 seats. Then one seat is open | Setting 1 seat is refused until a booking is cancelled |
| REQ-06 | The front desk sees who comes, and a visitor sees only their own bookings | BR-07 | Given three bookings on Monday. When Citra opens the list. Then it holds one entry | Asking for someone else's booking gives the same answer as an unknown one |

## Business rules

| ID | Rule | Last accepted | First refused | Decided by | Source and status |
|---|---|---|---|---|---|
| BR-01 | A clinic day and every displayed time follow the clinic's zone, Asia/Makassar (WITA, UTC+8). Booking a time ends when it starts | 09:29:59 for 09:30 | 09:30:00, SLOT_CLOSED | Server clock | Assumption |
| BR-02 | Active bookings of a time never exceed its seats | Second booking of 2 seats | Third, SLOT_FULL | Server | [#9](https://github.com/href0/karsa/issues/9) asks for capacity. Values assumed |
| BR-03 | The request that the server commits first gets the last seat. The other one is refused whole. The client offers up to three open times of that day that do not overlap the person's own bookings, nearest start first and the earlier one on a tie. Nothing is booked without a new choice | First commit | Second commit, SLOT_FULL | Server for the winner, client for the offer | [#9](https://github.com/href0/karsa/issues/9) asks for a defined winner. The offer is assumed |
| BR-04 | A visitor holds at most one active booking at any moment. A booking may start when another ends | 10:00 after 09:30 to 10:00 | 09:45 beside 09:30 to 10:00, ALREADY_BOOKED | Server | Assumption |
| BR-05 | A visitor may cancel their own booking until two hours before the start. The front desk may cancel any booking until the start. The seat is free at once | Visitor 07:30:00, desk 09:29:59 for 09:30 | Visitor 07:30:01, desk 09:30:00, CANCEL_TOO_LATE | Server clock | Assumption, OQ-01 |
| BR-06 | Only the manager changes seats, from 0 to 10, and never below the active bookings. Zero closes the time | 2 seats with 2 booked, 10 seats | 1 seat with 2 booked, CAPACITY_BELOW_BOOKED. 11 seats, INVALID_REQUEST | Server | Assumption |
| BR-07 | A visitor sees free seats and their own bookings. Names of others are for the front desk. No input field takes a reason or any other health information | Citra lists Monday and sees one booking, their own | Ayu cancels Citra's booking, NOT_FOUND. Any extra field, INVALID_REQUEST | Server | [#9](https://github.com/href0/karsa/issues/9) excludes medical records. Visibility assumed |

## Open decisions

The owner of a product rule is the clinic manager. This clinic is invented, so whoever adapts the example takes that role.

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | Is two hours the right limit for a visitor's cancellation? A shorter limit leaves seats empty. A longer one makes people call | Two hours | Clinic manager | BR-05 | Use with real visitors |
| OQ-02 | Should choosing a time hold the seat for a few minutes? | No hold. See [ADR-02](ARCHITECTURE.md#adr-02--no-hold-while-choosing) | Clinic manager | BR-03, SCR-01 | Longer booking forms |
| OQ-03 | How does a visitor move a booking without losing it? | Cancel, then book. Someone else may take a seat in between | Clinic manager | BR-04, BR-05 | Use with real visitors |
| OQ-04 | Who learns about a freed seat? | Nobody. It is open to the next request | Clinic manager | BR-05 | A waiting list |
| OQ-05 | How many future bookings may one visitor hold, and how far ahead? | No limit, except BR-04 | Clinic manager | BR-04 | Use with real visitors |
| OQ-06 | How does a person sign in, and how does the desk book for someone who is not registered? | Registered visitors only. Sign-in is not specified | Clinic manager, then contract owner | Role matrix, createBooking | Any deployment |
| OQ-07 | How are attendance and missed visits recorded? | Not recorded. A booking stays BOOKED after the visit | Clinic manager | Booking status | Reports |
| OQ-08 | How many visitors, what response time, how much downtime and data loss are acceptable, and how long are bookings kept? | Not set | Clinic manager | NFR-04 to NFR-07 | Choosing a host |
| OQ-09 | What happens to a displayed time in a zone with daylight saving, or with a second clinic? | One clinic in a zone without clock changes | Contract owner | BR-01 | A clinic in another zone |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| DOMAIN.md, lifecycle diagram | A booking has one axis with two states. The command table stays | Attendance adds a state, OQ-07 |
| DOMAIN.md, reachable combinations | There is one state axis | A second axis such as payment appears |
| COMPONENTS.md | There is no earlier interface to inventory. [DESIGN.md](DESIGN.md#components) lists the few components | The study becomes a product screen |
| HANDOFF.md | Nobody is assigned. The next step is in the [README](README.md#next-step) | Client and service work start |

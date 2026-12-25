# Clinic traceability

The owner of every row is the clinic manager. Evidence is [check.mjs](check.mjs) unless a cell says otherwise. [The trace rules](../../docs/TRACEABILITY.md) say what the table must hold and how to list what a rule touches.

| Requirement | Business rule | Screen | Operation | Fixture | Test | Evidence |
|---|---|---|---|---|---|---|
| REQ-01 | BR-01, BR-07 | SCR-01 | listSlots | fixtures.js | TC-01 | check.mjs, and the study for the display |
| REQ-02 | BR-01, BR-02 | SCR-01 | createBooking | fixtures.js#A-0930, fixtures.js#A-1000, fixtures.js#A-1030 | TC-02, TC-07, TC-10 | check.mjs |
| REQ-02 | BR-04 | SCR-01, SCR-02 | createBooking, listBookings | fixtures.js#A-0930, fixtures.js#B-0945, fixtures.js#A-1000 | TC-04, TC-05 | check.mjs, storage trial |
| REQ-03 | BR-03 | SCR-02 | createBooking, listSlots | fixtures.js#A-0930, fixtures.js#B-0945 | TC-03, TC-04 | check.mjs, the study, storage trial. Provider pending |
| REQ-04 | BR-05 | SCR-03, SCR-04 | cancelBooking | fixtures.js#bk-103 | TC-06 | check.mjs |
| REQ-05 | BR-06 | SCR-04 | changeCapacity, listSlots | fixtures.js#A-0900, fixtures.js#B-0945 | TC-08, TC-09 | check.mjs |
| REQ-06 | BR-07 | SCR-03, SCR-04 | listBookings | fixtures.js#bk-101 | TC-08, TC-10 | check.mjs |

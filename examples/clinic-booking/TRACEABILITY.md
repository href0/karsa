# Clinic traceability

The owner of every row is the clinic manager. Evidence is [check.mjs](check.mjs) unless a cell says otherwise. The check fails when an ID here is missing from its home file or the other way round.

| Requirement | Business rule | Screen | Operation | Test | Evidence |
|---|---|---|---|---|---|
| REQ-01 | BR-01, BR-07 | SCR-01 | listSlots | TC-01 | check.mjs, and the study for the display |
| REQ-02 | BR-01, BR-02 | SCR-01 | createBooking | TC-02, TC-07, TC-10 | check.mjs |
| REQ-02 | BR-04 | SCR-01, SCR-02 | createBooking, listBookings | TC-04, TC-05 | check.mjs, storage trial |
| REQ-03 | BR-03 | SCR-02 | createBooking, listSlots | TC-03, TC-04 | check.mjs, the study, storage trial. Provider pending |
| REQ-04 | BR-05 | SCR-03, SCR-04 | cancelBooking | TC-06 | check.mjs |
| REQ-05 | BR-06 | SCR-04 | changeCapacity | TC-08, TC-09 | check.mjs |
| REQ-06 | BR-07 | SCR-03, SCR-04 | listBookings | TC-08, TC-10 | check.mjs |

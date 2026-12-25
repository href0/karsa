# Raka acceptance tests

The tests run over HTTP in [check.py](../../scripts/check.py), against the [order mock](../../scripts/mock.py). TC-01 to TC-04 follow one order from [fixtures.json](fixtures.json) through its whole life. TC-05, TC-06 and TC-07 each start again from the fixture, and TC-08 continues with the order that TC-07 paid. A refusal also compares the stored order before and after.

| ID | Requirement | Scenario | Expected result |
|---|---|---|---|
| TC-01 | REQ-01 | Read the stored draft, then try to ship it | Draft totals 164500. Shipping gives INVALID_STATE |
| TC-02 | REQ-02 | Confirm with credit due today, then with a later date | Same-day credit rejected, later date accepted |
| TC-03 | REQ-03 | Cashier, then warehouse ships a credit sale | Cashier denied, warehouse ships and payment stays the same |
| TC-04 | REQ-04 | Warehouse, then owner settles with 200000, then the owner repeats it | Warehouse denied, change 35500, collector and time recorded, repeated payment conflicts |
| TC-05 | REQ-02 | Confirm with short cash, then with the exact amount | Short cash rejected, exact cash accepted with change 0 |
| TC-06 | REQ-02 | An unnamed buyer asks for credit, then pays cash | Credit refused, cash accepted |
| TC-07 | REQ-04 | Settle a credit sale before shipment, then ship it | Paid while still processing, then shipped |
| TC-08 | REQ-04 | Settlement requests with several failures at once | The first failure in the contract's order wins: 401, 403, 404, 400, and 409 before 422 |

[contract-cases.json](contract-cases.json) holds data that the schemas must accept or refuse.

## By hand

Make a sale in the studio, then open SCR-05 as owner. The report changes by that sale, and drafts are left out.

**Not covered:** provider authorization and durable concurrency. They need the real service.

# Raka acceptance tests

TC-01 to TC-14, TC-17 and TC-18 are in [provider-cases.json](provider-cases.json) and run over HTTP on the [mock](../../scripts/mock.py) and the [reference service](service/server.py). Each starts from its own seed. After every step the stored order is read, and a refusal must leave it unchanged. TC-15 and TC-16 need a database and run in [the service tests](service/test.py). TC-19 to TC-23 follow a person at the [client page](README.md#use-the-client). They are in [the journeys](client/journeys.mjs) and run on the data in the page, the mock and the service. [The runner](README.md#the-same-journey-on-both) also compares the last two with each other. `python3 scripts/check.py` runs all of them.

| ID | Requirement | Scenario | Expected result |
|---|---|---|---|
| TC-01 | REQ-01 | Read the stored draft, then try to ship it | Draft totals 164500. Shipping gives INVALID_STATE |
| TC-02 | REQ-02 | Confirm with credit due today, then with a later date, then once more with cash | Same-day credit rejected, later date accepted, the repeat conflicts |
| TC-03 | REQ-03 | Cashier, then warehouse ships a credit sale, with and without content, and once more | Cashier denied, content refused, warehouse ships and payment stays the same. The repeat conflicts |
| TC-04 | REQ-04 | Confirm on credit, ship, then the warehouse and the owner settle with 200000, and the owner repeats it | Warehouse denied, change 35500, collector and time recorded, repeated payment conflicts |
| TC-05 | REQ-02 | Confirm with cash one rupiah short, then with the exact amount | Short cash rejected, exact cash accepted with change 0 |
| TC-06 | REQ-02 | An unnamed buyer asks for credit, then pays cash | Credit refused, cash accepted |
| TC-07 | REQ-04 | Settle a credit sale before shipment, first one rupiah short, then ship it | Short cash rejected. Paid while still processing, then shipped |
| TC-08 | REQ-04 | Settlement requests with several failures at once | The first failure in the contract's order wins: 401, 403, 404, 400, and 409 before 422 |
| TC-09 | REQ-04 | Cashier with 200000 and owner with 300000 settle the same order at the same time | One succeeds, the other gets INVALID_STATE. Change, collector and one payment belong to the winner |
| TC-10 | REQ-03 | Warehouse and owner ship the same order at the same time | One succeeds, the other gets INVALID_STATE |
| TC-11 | REQ-04 | The warehouse ships and the owner settles at the same time | Both succeed. The order is shipped and paid |
| TC-12 | REQ-02 | One draft is confirmed with cash and on credit at the same time | One succeeds and is stored, the other gets INVALID_STATE |
| TC-13 | REQ-02 | Broken JSON, a list, an amount that is true, empty, a fraction, negative or too high, a due date that is no date, an unknown method, 4097 bytes, then 4096 bytes | Refused as INVALID_REQUEST, except the last |
| TC-14 | REQ-02 | At 00:30 in Jakarta, still the day before in UTC, ask for credit due on the new day, then a day later | The new day is refused, the next one accepted |
| TC-15 | REQ-04 | The service is killed right after it confirmed a payment, then started again | The paid order is still there and the repeat conflicts. The reset does not exist |
| TC-16 | REQ-02 | Store ten orders that break an invariant, such as an unknown customer or credit without a date | The database refuses each one and keeps the earlier order |
| TC-17 | REQ-01, REQ-02 | On a draft: no identity or an unknown one reads and confirms, the warehouse confirms, and an unknown order | UNAUTHENTICATED, FORBIDDEN, NOT_FOUND. The draft stays |
| TC-18 | REQ-03, REQ-04 | On a credit sale: no identity or an unknown one ships and settles, the cashier ships, the warehouse settles, and an unknown order | The same refusals. The order stays |
| TC-19 | REQ-04 | The owner settles on another device, then the cashier settles on a page that still shows CREDIT | INVALID_STATE. The page then shows PAID with the owner as collector, and the amount the cashier typed |
| TC-20 | REQ-04 | The service stores a payment and the answer is lost | The page reads the order, shows the payment and offers no second one. One request was sent |
| TC-21 | REQ-04 | A payment never reaches the service, then the cashier sends it again | The page keeps the input and says that nothing is stored. The second request is stored |
| TC-22 | REQ-04 | At the page: confirm on credit, ship, settle with 164499, settle with 200000, settle again with 300000 | 422 for the short cash, then PAID with change 35500, then 409. The first payment stands, and both servers answer alike |
| TC-23 | REQ-04 | Pay in cash at 00:30 in Jakarta, then look at the order on another page | The stored moment is the same on both servers, whatever offset they write. The page shows 26 December, 00.30 |

[contract-cases.json](contract-cases.json) holds data that the schemas must accept or refuse.

## Roles and operations

Every pair of a test identity and an operation has a step. Allowed pairs that need two requests at once are in TC-09 to TC-12.

| Identity | getOrder | confirmOrder | shipOrder | settleOrder |
|---|---|---|---|---|
| Cashier | TC-01 | TC-02 | denied, TC-03, TC-18 | TC-07 |
| Warehouse | TC-01 | denied, TC-17 | TC-03 | denied, TC-04, TC-18 |
| Owner | after every step | TC-12 | TC-10 | TC-04 |
| None or unknown | denied, TC-17 | denied, TC-17 | denied, TC-18 | denied, TC-08, TC-18 |

## Two at once

TC-09 to TC-12 send both requests at the same moment and run ten times each. To be sure that the requests meet, the service tests also run all cases on a service that pauses between its check and its write. Three copies of that service are broken on purpose, and the cases have to notice each one.

| Broken on purpose | Fails |
|---|---|
| No lock around check and write | TC-09, TC-10, TC-12 |
| No lock, and no key that allows one payment per order | TC-09, TC-10, TC-12. Two payments are stored for one debt |
| No lock, and shipping saves the whole order as it was read | TC-09 to TC-12. In TC-11 the shipment turns PAID back into CREDIT |

The mock handles one request at a time. It passes these cases without proving anything about a race.

## Two servers that differ

The journeys pass only while the mock and the service do the same, except for what [journeys.json](journeys.json) records. The service tests break one side on purpose, and the journeys have to notice it.

| Broken on purpose | Noticed by |
|---|---|
| The service gives 500 rupiah too much change | TC-22 and TC-23 fail, and the change differs |
| The service accepts a second payment | TC-19 and TC-22 fail, 200 instead of 409 |
| The mock answers a conflict like a wrong amount | TC-19, TC-22 and TC-23 fail on the mock |
| A payment on the service also marks the order as shipped | No journey fails. The comparison alone finds it |

## By hand

Make a sale in the studio, then open SCR-05 as owner. The report changes by that sale, and drafts are left out.

**Not covered:** a real sign-in, loss of power, backup, load, and the studio, which does not call a server yet.

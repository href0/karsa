# Raka trace table

This table decides which IDs belong together, by [the trace rules](../../docs/TRACEABILITY.md). Scenarios and expected results are in [TESTS.md](TESTS.md).

| Requirement | Rule | Screen | Operation | Fixture | Test |
|---|---|---|---|---|---|
| REQ-01 | BR-01 | SCR-01 | getOrder | fixtures.json#/order | TC-01 |
| REQ-01 | BR-01 | SCR-01 | getOrder | fixtures.json#/order | TC-17 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order, fixtures.json#/credit, fixtures.json#/business_date | TC-02 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order, fixtures.json#/cash | TC-05 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order, fixtures.json#/credit, fixtures.json#/cash | TC-06 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/cash, fixtures.json#/credit | TC-12 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/cash, fixtures.json#/credit | TC-13 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order, fixtures.json#/credit | TC-14 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order | TC-16 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | fixtures.json#/order, fixtures.json#/cash, fixtures.json#/credit | TC-17 |
| REQ-03 | BR-03 | SCR-03 | shipOrder | fixtures.json#/order, fixtures.json#/credit | TC-03 |
| REQ-03 | BR-03 | SCR-03 | shipOrder | fixtures.json#/order | TC-10 |
| REQ-03 | BR-03 | SCR-03 | shipOrder | fixtures.json#/order | TC-18 |
| REQ-04 | BR-04 | SCR-04 | settleOrder | fixtures.json#/cash, fixtures.json#/now | TC-04 |
| REQ-04 | BR-04 | SCR-04 | settleOrder | fixtures.json#/order, fixtures.json#/credit, fixtures.json#/cash | TC-07 |
| REQ-04 | BR-03 | SCR-04 | settleOrder | fixtures.json#/cash, fixtures.json#/credit | TC-08 |
| REQ-04 | BR-04 | SCR-04 | settleOrder | fixtures.json#/order, fixtures.json#/cash | TC-09 |
| REQ-04 | BR-04 | SCR-04 | settleOrder, shipOrder | fixtures.json#/order, fixtures.json#/cash | TC-11 |
| REQ-04 | BR-04 | SCR-04 | settleOrder | fixtures.json#/cash | TC-15 |
| REQ-04 | BR-04 | SCR-04 | settleOrder | fixtures.json#/order, fixtures.json#/cash | TC-18 |
| REQ-04 | BR-04 | SCR-04 | settleOrder, getOrder | fixtures.json#/credit, fixtures.json#/cash | TC-19 |
| REQ-04 | BR-04 | SCR-04 | settleOrder, getOrder | fixtures.json#/credit, fixtures.json#/cash | TC-20 |
| REQ-04 | BR-04 | SCR-04 | settleOrder, getOrder | fixtures.json#/credit, fixtures.json#/cash | TC-21 |
| REQ-04 | BR-04 | SCR-04 | settleOrder, shipOrder, confirmOrder, getOrder | fixtures.json#/order, fixtures.json#/credit, fixtures.json#/cash | TC-22 |
| REQ-04 | BR-04 | SCR-04 | confirmOrder, getOrder | fixtures.json#/order, fixtures.json#/cash | TC-23 |

## Left out on purpose

| ID | Reason |
|---|---|
| SCR-05 | The owner report adds up orders in the studio only. This slice has no requirement or operation for it. [TESTS.md](TESTS.md#by-hand) says how to review it |

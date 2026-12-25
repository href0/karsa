# Scenario coverage

| Requirement | Rule | Screen | Operation | Check | Expected result |
|---|---|---|---|---|---|
| REQ-01 | BR-01 | SCR-01 | getOrder | TC-01 | Draft totals 164500 |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | TC-02 | Credit accepted and same-day credit rejected |
| REQ-03 | BR-03 | SCR-03 | shipOrder | TC-03 | Cashier denied, warehouse ships credit sale |
| REQ-04 | BR-04 | SCR-04 | settleOrder | TC-04 | Change 35500, repeated payment conflicts |
| REQ-02 | BR-02 | SCR-02 | confirmOrder | TC-05 | Reject short cash, accept exact cash |

Run [the smoke tests](../../scripts/check.py). The checks exercise HTTP behavior. Inspect SCR-05 manually by changing the owner report after a sale. Provider authorization and durable concurrency tests require the real service.

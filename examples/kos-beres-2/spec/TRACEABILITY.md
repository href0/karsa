# Traceability

This table decides which IDs belong together. Every requirement, rule, screen, operation and test appears here at least once. The meaning of each ID stays in its own file.

| Requirement | Business rule | Screen | Operation | Fixture | Test | Owner | Evidence |
|---|---|---|---|---|---|---|---|
| REQ-01 | BR-01, BR-02 | SCR-01 | createReport | fixtures.json#/new_report | TC-01, TC-02, TC-03, TC-15, TC-21 | Pengelola | mock.py |
| REQ-02 | BR-08 | SCR-02 | listReports, getReport, getReportPhoto | fixtures.json#/reports/other | TC-12, TC-17, TC-20 | Pengelola | mock.py |
| REQ-03 | BR-03, BR-04, BR-09 | SCR-03 | getReport, getReportPhoto, listTechnicians, assignTechnician | fixtures.json#/reports/reported | TC-04, TC-14 | Pengelola | mock.py |
| REQ-04 | BR-04, BR-05, BR-09 | SCR-03, SCR-04, SCR-05 | getReport, getReportPhoto, assignTechnician, decideCost, startRepair | fixtures.json#/reports/pending | TC-05, TC-06, TC-07, TC-08, TC-09, TC-16 | Pemilik kos | mock.py |
| REQ-05 | BR-04, BR-06, BR-09 | SCR-05 | getReport, getReportPhoto, startRepair, finishRepair | fixtures.json#/reports/ready | TC-05, TC-10, TC-13, TC-18 | Pengelola | mock.py |
| REQ-06 | BR-07, BR-09 | SCR-06 | getReport, getReportPhoto, confirmRepair | fixtures.json#/reports/done | TC-10, TC-11, TC-19 | Pengelola | mock.py |
| REQ-07 | BR-09, BR-10 | SCR-02, SCR-03, SCR-06 | listReports, getReport, getReportPhoto, declineRepair | fixtures.json#/reports/rejected, fixtures.json#/reports/declined | TC-20, TC-22, TC-23, TC-24 | Pengelola | mock.py |

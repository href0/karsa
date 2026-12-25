# Traceability

This table decides which IDs belong together. The meaning of each ID stays in its own file.

| Requirement | Business rule | Screen | Operation | Fixture | Test | Owner | Evidence |
|---|---|---|---|---|---|---|---|
| REQ-01 | BR-02, BR-03, BR-04 | SCR-02, SCR-03, SCR-04 | listClaims, decideClaim | ../blueprint/mock.js#C-204 | TC-01, TC-03 | Product owner | [mock](../blueprint/mock.js) |
| REQ-02 | BR-01 | SCR-05 | decideClaim | ../blueprint/mock.js#C-206 | TC-02 | Product owner | [mock](../blueprint/mock.js) |
| REQ-03 | BR-04, BR-05 | SCR-01, SCR-04 | listClaims, decideClaim | ../blueprint/mock.js#C-205 | TC-06, TC-07 | Product owner | [mock](../blueprint/mock.js) |
| REQ-04 | BR-03 | SCR-03, SCR-06 | decideClaim, listClaims | ../blueprint/mock.js#C-204 | TC-04, TC-05 | Product owner | [mock](../blueprint/mock.js) |

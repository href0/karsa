# Handoff

- Feature and revision: claims for review, revision 1
- Status: draft example, not reviewed by a product owner
- Decisions and open assumptions: OQ-01 to OQ-04 in [PRD.md](PRD.md)
- Checks: `node examples/expenses/check.mjs`. No service, no HTTP and no sign-in were tested
- Next action: build decideClaim with its conditional update and run TC-05 on two connections

| Lane | Inputs | Owned files | Task | Exit condition |
|---|---|---|---|---|
| Frontend | openapi.yaml, tokens.json, mock.js | web/ | Build SCR-02 to SCR-05 against the contract examples | The scenario “Lia's own claim” ends with Bayu's approval |
| Backend | openapi.yaml, DOMAIN.md, ARCHITECTURE.md | api/, openapi.yaml | Enforce INV-01 to INV-03 in one transaction | TC-02 and TC-05 pass on two connections |
| QA | TESTS.md | tests/ | Write TC-01 to TC-07 as cases for a server | Same status, body and stored claim on the mock and the service |

## Integration

Run TC-02 and TC-04 on both sides with the same five claims.

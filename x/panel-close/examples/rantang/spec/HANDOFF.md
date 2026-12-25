# Handoff

- Feature and revision: team lunch, revision 1
- Status: draft example, not reviewed by a product owner
- Decisions and open assumptions: OQ-01 in [PRD.md](PRD.md)
- Checks: `node examples/rantang/check.mjs`
- Next action: answer OQ-01

| Lane | Inputs | Owned files | Task | Exit condition |
|---|---|---|---|---|
| Frontend | openapi.yaml, tokens.json | web/ | Build SCR-01 and SCR-02 against the contract examples | TC-02 shows the closed screen |
| Backend | openapi.yaml, DOMAIN.md | api/, openapi.yaml | Store one choice per person and day | TC-01 passes with two requests at once |
| QA | TESTS.md | tests/ | Run the three tests on the mock and the service | Same status, body and stored state |

## Integration

Run TC-02 on both sides with a fixed server clock.

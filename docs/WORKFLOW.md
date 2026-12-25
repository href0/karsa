# Parallel delivery

## Before the split

1. Select one user outcome and give it a stable REQ identifier. Record actor, data sensitivity, failure cost and a measurable completion condition.
2. Model state, command permissions and invariants. Identify what happens on retry, conflict and cancellation.
3. Draw the primary path plus the most costly failure. Match every visible action to a command or mark it local.
4. Publish request, response and error examples in the same review as the mock. Check one success and one failure together.
5. Record the reviewed Git revision, outstanding decisions and responsible roles in HANDOFF.md. Only block work that depends on a genuinely unresolved decision.

## Work lanes

| Lane | Can start from | Delivers |
|---|---|---|
| Frontend | Screen map, tokens, mock | Client adapter, loading and retry behavior, component tests |
| Backend | OpenAPI, data constraints, permissions | Storage, transactions, authorization and provider tests |
| QA | Trace table, examples | Repeatable fixtures, negative cases and end-to-end checks |

## Changing an agreement

For a proposed deposit on credit orders, identify the affected payment enum, balance invariant, cashier screen, report, schema and tests. Record the compatibility impact before editing. New required fields, removed values and changed unit semantics need a migration plan. Preserve old fixtures until consumers move. Update the decision log and notify both lanes in the review.

## Integration exit

Run the same consumer scenarios against mock and service using isolated records. Compare status, body, errors and state after retries. [Journeys](JOURNEYS.md) do both with one command, and keep accepted differences with a reason and an owner. Verify authorization on the service, reconcile totals and test recovery after a failed request. Record differences and assign owners before declaring the slice ready.

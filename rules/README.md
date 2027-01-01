# Review rules

Apply the sections relevant to the change. Record evidence and explain any exceptions in the review.

## Product and domain

- Every command has an actor, intent, precondition, success result and rejected result.
- Every rejected result names a way out that the other rules and invariants allow. A way out that is refused too is an open decision.
- When records are joined into one, such as one invoice over several orders, every rule that counts or has a threshold states whether it applies per record or to the joined whole. An unstated level is an open decision with its default shown.
- Monetary values include units and currency. Use integers for whole rupiah. Define rounding when fractions arise.
- Keep independent states separate. A shipment never implies settlement.
- Distinguish local calendar dates from timestamps. Specify who decides the applicable business day.

## Architecture and backend

- Authorize on the server for the resource and action. Derive identity from the authenticated principal. Never trust a client role header in production.
- Validate input before mutation. Recompute prices from trusted records and enforce invariants atomically.
- Document retry behavior. Use durable idempotency for retried financial commands and detect conflicting writes.
- Bound result sets and payload sizes. Avoid secrets and personal data in logs, fixtures and errors. Provide a rollback path for schema changes.

## Contracts

- Use stable operation IDs, required fields, explicit response statuses and machine-readable error codes.
- Describe omitted versus nullable fields. Include an example for success, a rejected action and a conflict.
- Review changes to units, required fields, enums and error behavior with consumers. Update the mock and trace table in the same change.
- Judge compatibility and choose the version with [the contract rules](../docs/CONTRACTS.md). Include data that the schemas must refuse.

## Frontend and accessibility

- Keep screen-specific formatting out of transport models. Show the server-confirmed result after a mutation.
- Preserve user input on recoverable errors. Prevent duplicate submission while a request is pending.
- Provide labeled controls, keyboard navigation, visible focus, readable contrast and non-color status indicators.
- Verify narrow screens, text zoom, empty content, long values, denied access and slow responses. Label simulations.

## Quality and handoff

- Start each automated scenario from deterministic data. Check both the response and resulting state.
- Include a negative test for any change to authorization or state transitions. It follows the way out to a success, not only to the refusal.
- Link requirement, screen, operation and test identifiers by [the trace rules](../docs/TRACEABILITY.md). Record the actual tools and results. An untested claim stays open.

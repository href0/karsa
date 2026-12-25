---
name: karsa-testing
description: Build acceptance, negative and contract tests from a trace table.
---

# testing

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Requirements, contract examples and mock reset procedure.

## Procedure

1. Give each scenario a TC identifier and fresh seed. Define the initial state and precise assertions.
2. Exercise boundary amounts, permission errors, invalid transitions and retries.
3. Check response schema and resulting state separately. Confirm rejected writes leave no side effects.
4. Link test evidence to requirements and identify gaps that require a real service.

## Deliverables

Write or update TESTS.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every critical rule maps to an executable check or a named manual review.

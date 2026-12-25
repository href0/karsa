---
name: karsa-product
description: Write or revise requirements, business rules and acceptance criteria for an agreed feature.
---

# product

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Brief and open decisions.

## Procedure

1. Assign stable REQ and BR identifiers. Preserve existing IDs during revisions.
2. Describe one happy path, a denied action and a recoverable failure per feature.
3. Write Given, When, Then examples with concrete values. Link each to its business rule.
4. Map dependencies and mark open decisions with owners.

## Deliverables

Write or update PRD.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Each in-scope requirement has a success condition and a testable failure.

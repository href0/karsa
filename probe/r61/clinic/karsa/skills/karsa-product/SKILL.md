---
name: karsa-product
description: Write or revise requirements, business rules and acceptance criteria for an agreed feature. Procedure behind karsa-oracle, the usual entry point. Also works on its own when named.
---

# product

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Brief and open decisions.

## Procedure

1. Assign stable REQ and BR identifiers. Preserve existing IDs during revisions and never reuse a retired number. Follow [the trace rules](../../docs/TRACEABILITY.md) when starting TRACEABILITY.md.
2. Describe one happy path, a denied action and a recoverable failure per feature.
3. Write Given, When, Then examples with concrete values. Link each to its business rule.
4. Map dependencies and mark open decisions with owners. When someone asks to change a limit, permission or policy, state the current rule, who gains and who bears the cost of a mistake. Keep the current rule until its owner decides.
5. When revising a rule, run `node karsa/tools/trace/trace.mjs impact <ID> <spec directory>`. Say which existing tests still apply and what they do not cover. Separate work that can proceed now from work that waits for a decision.

## Deliverables

Write or update PRD.md, TRACEABILITY.md in the target project. PRD.md holds requirements, business rules with their boundary values, open decisions and omitted sections. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each in-scope requirement has a success condition and a testable failure. A reader can tell what is safe to hand off now.

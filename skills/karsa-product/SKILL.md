---
name: karsa-product
description: Write or revise requirements, business rules and acceptance criteria for an agreed feature. Procedure behind karsa-oracle, the usual entry point. Also works on its own when named.
---

# product

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Agreed scope, brief and open decisions. Reuse supplied context; do not repeat discovery.

## Procedure

Use this workflow only when requirements work is requested, following the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md). If an unresolved scope decision blocks it, use [discovery](../karsa-discovery/SKILL.md) only for that decision.

1. Assign stable REQ and BR identifiers for specification work. Preserve existing IDs during revisions and never reuse a retired number. For authorized saved work, prepare TRACEABILITY.md with one row per requirement, by the note above its table.
2. Describe one happy path, a denied action and a recoverable failure per feature.
3. Write Given, When, Then examples with concrete values. Link each to its business rule. Every physical or capacity limit from discovery, such as seats, stock or opening hours, gets its own business rule with a case at the limit and one just over it. When the scenario holds people, places, items or time that can run out and nobody has said whether a limit exists, record an open decision instead of assuming none.
4. Map dependencies and mark open decisions with owners. When someone asks to change a limit, permission or policy, state the current rule, who gains and who bears the cost of a mistake. Keep the current rule until its owner decides.
5. When revising a saved rule with the necessary tools, run `node tools/trace/trace.mjs impact <ID> <spec directory>`. Say which existing tests still apply and what they do not cover. Separate work that can proceed now from work that waits for a decision.

## Deliverables

For authorized saved requirements work, write or update PRD.md, TRACEABILITY.md only as their [authorized editor](../../docs/WORKFLOW.md#shared-files); otherwise propose contributions. Otherwise return only the requested outcome inline without file writes. PRD.md holds requirements, business rules with their boundary values, open decisions and omitted sections. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each in-scope requirement has a success condition and a testable failure. A reader can tell what is safe to hand off now.

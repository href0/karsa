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
2. Describe one happy path, a denied action and a recoverable failure per feature. For each refused case write its way out, "then the user can …", and check that way out against every other business rule and, once ARCHITECTURE.md exists, every invariant. Follow it until the user reaches a success. A way out that another rule refuses, or that leads back to the first refusal, is a loop: record an open decision that names both IDs and the situation left without a way, not a rule.
3. Write Given, When, Then examples with concrete values. Link each to its business rule. Turn each situation that the owner described in their own words, such as their main complaint, into an example kept close to their wording, mark it as the owner's and name the rule that serves it. Show each such example back to the owner in plain words, with the outcome they would see, in the same reply as the next question, so that a misread word is caught before it becomes a rule. When no rule serves it, or a rule refuses it, record an open decision for the owner; never write as settled a rule that refuses the owner's own case. Every physical or capacity limit from discovery, such as seats, stock or opening hours, gets its own business rule with a case at the limit and one just over it. When the scenario holds people, places, items or time that can run out and nobody has said whether a limit exists, record an open decision instead of assuming none.
4. When a situation of the owner joins several records into one, such as one invoice, delivery, payment or batch over several orders, list each rule that counts, prices or has a threshold, a limit or a rounding, and state for each whether it applies to every record or to the joined whole. When the owner did not say, record an open decision with a default and show it in the owner's example with one record below the threshold, with both results, so that the owner sees the difference before it is built.
5. Map dependencies and mark open decisions with owners. When someone asks to change a limit, permission or policy, state the current rule, who gains and who bears the cost of a mistake. Keep the current rule until its owner decides.
6. When revising a saved rule with the necessary tools, run `node tools/trace/trace.mjs impact <ID> <spec directory>`. Say which existing tests still apply and what they do not cover. Separate work that can proceed now from work that waits for a decision.

## Deliverables

For authorized saved requirements work, write or update PRD.md, TRACEABILITY.md only as their [authorized editor](../../docs/WORKFLOW.md#shared-files); otherwise propose contributions. Otherwise return only the requested outcome inline without file writes. PRD.md holds requirements, business rules with their boundary values, open decisions and omitted sections. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each in-scope requirement has a success condition and a testable failure. Every refused case has a way out that the other rules and invariants allow, or an open decision. Every situation the owner described has an example and a rule that serves it. Every counting rule on a joined record states whether it applies per record or to the whole, or has an open decision with its default shown. A reader can tell what is safe to hand off now.

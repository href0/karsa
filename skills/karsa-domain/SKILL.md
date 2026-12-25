---
name: karsa-domain
description: Model entities, independent state machines and permissions for workflows with multiple roles.
---

# domain

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Product rules and representative scenarios.

## Procedure

1. Name aggregates, value objects, identity and ownership. Define units, time zone and null semantics.
2. Separate independent state axes. List legal transitions as actor, command, guard and result.
3. Specify forbidden actions, duplicate submissions and conflicting updates.
4. Run sample records through the transitions and compare final balances or counts.

## Deliverables

Write or update DOMAIN.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every command has a guard and a defined failure response.

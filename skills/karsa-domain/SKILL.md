---
name: karsa-domain
description: Model entities, independent state machines and permissions for workflows with multiple roles.
---

# domain

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Business rules (inline or in PRD.md) and representative scenarios.

## Procedure

1. Name aggregates, value objects, identity and ownership. Define units, time zone and null semantics. Draw their relationships and fill the data dictionary.
2. Fill the role matrix without empty cells. Separate independent state axes. List legal transitions as actor, command, guard and result, and the combinations that can be reached. Keep a state that is calculated on reading apart from the stored ones.
3. Specify forbidden actions, duplicate submissions and conflicting updates. Map each failure to its commands, a check order, a status and code and a safe next step, including a lost response. Name every refusal that changes stored data.
4. Run sample records through the transitions and compare final balances or counts.

## Deliverables

Return requested domain advice inline or, for authorized saved specification work, write or update DOMAIN.md, TRACEABILITY.md only as their editor. DOMAIN.md holds the role matrix, entities, ERD, data dictionary, lifecycles, calendar and error mapping. Propose open questions to PRD.md's editor; update that record only with authorized ownership. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Every command has a guard and a defined failure response.

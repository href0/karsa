---
name: karsa-architecture
description: Plan boundaries, storage and system tradeoffs before splitting client and service work.
---

# architecture

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Available scope, lifecycles and operational constraints, inline or in PRD.md and DOMAIN.md.

## Procedure

1. Draw the shortest read and write paths, including trust boundaries. List non-functional requirements with their source. Write "Not set" and an owner where nobody agreed on a target.
2. Choose the simplest deployment that meets the stated load. Compare one alternative on cost, failure recovery and the owner's effort to install, run and update it: the device and time needed, the accounts, the warnings they will see and what they repeat after a change. When the owner is not a developer, that effort is a cost like money, and a choice that only a developer can set up names who does it. Decide languages, storage and folders as well, also when the brief names none, and mark them as proposed.
3. Define transaction boundaries, constraints, retry policy and migration sequence. Name the enforcement point of each server-owned invariant and trace the command that costs the most when it is repeated or when two people send it at once. Follow it from requirement to recovery, also for the person who came second.
4. Record the decision, consequences and conditions for reconsideration. Describe production controls apart from mock behavior.
5. When the owner approved a mockup, hold the chosen option against each of its screens and states. List under "Consequences" each one it cannot keep, such as a state saved offline on a stack that needs a connection, and add an open decision to PRD.md through its editor: approve these screens as changed, or choose again. The earlier approval no longer covers them.
6. When the chosen option has no HTTP API, such as server functions of a hosted script, copy [OPERATIONS.md](../../templates/OPERATIONS.md) into the specification and remove `openapi.yaml`, `contract-cases.json` and `fixtures.json` there. Record the three under "Omitted sections" with the ADR as the reason, unless a small setup never delivered them. When they already hold real operations, propose the change to their editor instead.

## Deliverables

Return requested architecture advice inline or, for authorized saved specification work, write or update ARCHITECTURE.md as its editor. It holds the non-functional requirements, paths, transaction boundaries, invariants, critical path trace, production controls and ADRs. When the chosen option has no HTTP API, the copied OPERATIONS.md belongs to contract's editor from then on. Propose a correction to DOMAIN.md's editor when a constraint exposes a gap there; apply it only with authorized ownership. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each consistency requirement has an enforcement point and recovery strategy.

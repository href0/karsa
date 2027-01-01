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
3. Define transaction boundaries, constraints, retry policy and migration sequence. Name the enforcement point of each server-owned invariant. Check every business rule's way out against each invariant you add, as [product](../karsa-product/SKILL.md) asks, and propose an open decision to PRD.md's editor for a way out that the invariant refuses. Trace the command that costs the most when it is repeated or when two people send it at once. Follow it from requirement to recovery, also for the person who came second.
4. Record the decision, consequences and conditions for reconsideration. Describe production controls apart from mock behavior.
5. When the owner approved a mockup, hold the chosen option against each of its screens and states. List under "Consequences" each one it cannot keep, such as a state saved offline on a stack that needs a connection, and add an open decision to PRD.md through its editor: approve these screens as changed, or choose again. The earlier approval no longer covers them.
6. When the chosen option has no HTTP API, such as server functions of a hosted script, copy [OPERATIONS.md](../../templates/OPERATIONS.md) into the specification and remove `openapi.yaml`, `contract-cases.json` and `fixtures.json` there. Record the three under "Omitted sections" with the ADR as the reason, unless a small setup never delivered them. When they already hold real operations, propose the change to their editor instead.

## Build on a proposed ADR

An ADR that the owner has not seen stays "proposed", also when the owner asked to build in the same message as the approval of the mockup. Before the first code of the project:

1. List the open decisions whose answer changes the code or the setup: which account owns the data, the script or the deployment, who may change settings, roles and permissions, and data that already exists, such as earlier records or payments already made. A decision that only changes words or values on a screen does not count.
2. When none is left, tell the owner in two lines what the ADR chose and what it costs them to run, and build. Their next plain yes accepts it; record who and when under Status.
3. When one is left, put each in the reply before any code, at most three, with the default you would use. Build only what no answer changes. A part that one answer changes may be built only when it is switchable in one place, such as a setting or a single file; say which, what the default is and what an answer would change. Record each question as an open decision in PRD.md.
4. An answer that changes the chosen option is a new choice: update the ADR and follow step 5 of the procedure.
5. When the chosen option has an HTTP API, the code comes with its contract in the same turn, as [the assistant](../karsa-assistant/SKILL.md#the-api-contract-comes-with-the-code) says. Without one, step 6 of the procedure applies before the first code.

## Deliverables

Return requested architecture advice inline or, for authorized saved specification work, write or update ARCHITECTURE.md as its editor. It holds the non-functional requirements, paths, transaction boundaries, invariants, critical path trace, production controls and ADRs. When the chosen option has no HTTP API, the copied OPERATIONS.md belongs to contract's editor from then on. Propose a correction to DOMAIN.md's editor when a constraint exposes a gap there; apply it only with authorized ownership. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each consistency requirement has an enforcement point and recovery strategy.

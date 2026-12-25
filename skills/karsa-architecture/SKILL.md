---
name: karsa-architecture
description: Plan boundaries, storage and system tradeoffs before splitting client and service work.
---

# architecture

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

PRD.md, the lifecycles in DOMAIN.md and operational constraints.

## Procedure

1. Draw the shortest read and write paths, including trust boundaries. List non-functional requirements with their source. Write "Not set" and an owner where nobody agreed on a target.
2. Choose the simplest deployment that meets the stated load. Compare one alternative on cost and failure recovery. Decide languages, storage and folders as well, also when the brief names none, and mark them as proposed.
3. Define transaction boundaries, constraints, retry policy and migration sequence. Name the enforcement point of each server-owned invariant and trace the command that costs the most when it is repeated or when two people send it at once. Follow it from requirement to recovery, also for the person who came second.
4. Record the decision, consequences and conditions for reconsideration. Describe production controls apart from mock behavior.

## Deliverables

Write or update ARCHITECTURE.md in the target project. It holds the non-functional requirements, paths, transaction boundaries, invariants, critical path trace, production controls and ADRs. Correct DOMAIN.md when a constraint exposes a gap there. Use the relevant [starter files](../../templates/) when available and record every section you leave out by the [scope table](../../templates/README.md#what-can-be-left-out). List the paths changed and any unresolved decisions.

## Completion check

Each consistency requirement has an enforcement point and recovery strategy.

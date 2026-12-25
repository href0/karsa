---
name: karsa-architecture
description: Plan boundaries, storage and system tradeoffs before splitting client and service work.
---

# architecture

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

PRD, domain transitions, operational constraints.

## Procedure

1. Draw the shortest read and write paths, including trust boundaries.
2. Choose the simplest deployment that meets the stated load. Compare one alternative on cost and failure recovery.
3. Define transaction boundaries, constraints, retry policy and migration sequence.
4. Record the decision, consequences and conditions for reconsideration.

## Deliverables

Write or update ARCHITECTURE.md, DOMAIN.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Each consistency requirement has an enforcement point and recovery strategy.

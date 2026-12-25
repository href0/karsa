---
name: karsa-planning
description: Split an agreed feature into independent frontend, backend and QA assignments.
---

# planning

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Accepted scope in PRD.md, the revision of openapi.yaml, DESIGN.md and TRACEABILITY.md.

## Procedure

1. Create work items with a single owner, inputs, affected files and completion evidence.
2. Identify shared files and assign a single editor. Give frontend a fixture and backend a provider test.
3. Mark dependencies on decisions separately from dependencies on implementation.
4. Define a joint integration scenario and expected final state.

## Deliverables

Write or update HANDOFF.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Each lane has an actionable first task and an integration checkpoint.

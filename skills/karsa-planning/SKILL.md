---
name: karsa-planning
description: Split an agreed feature into independent frontend, backend and QA assignments.
---

# planning

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Requested planning outcome and accepted context, inline or from PRD.md, openapi.accepted.yaml, DESIGN.md, architecture ADR, TESTS.md and TRACEABILITY.md as applicable.

## Procedure

Use steps 2–8 for a requested lane split, not for advice or portable export.

1. For planning advice, propose dependencies and allocation from available context; mark missing prerequisites and stop at the requested plan. For a requested executable lane split, verify the accepted contract and ADR on languages, storage and folders. Flag blockers to [architecture](../karsa-architecture/SKILL.md) or [contract](../karsa-contract/SKILL.md); do not create or accept their work implicitly. Freeze and record the revision; commit only if authorized.
2. For the lane split, prepare "Frozen for every lane" in HANDOFF.md and give each shared file a single editor. The rules are in [parallel delivery](../../docs/WORKFLOW.md).
3. Write one lane per row, and a section with its tasks in order. Each task names the files it creates and the evidence that it is done. Say what stands in for the other lanes, how a test resets the records and loses an answer, and where a lane writes its report. Every fact on a screen comes from an operation or from a stand-in that you name. If an exit condition needs a tool that a lane may not have, such as a browser, say what counts without it and what then stays unproven.
4. Give every gap in "Production controls and mock behavior" of ARCHITECTURE.md to a task or to an open decision. Compare it with the contract first. A control that changes what an operation returns contradicts a frozen contract.
5. Compare the owned files of every pair of lanes. No path may stand in two rows.
6. When lane verification is authorized and prerequisites exist, run the first check of each lane from a clean copy and record the result; otherwise name the command, missing evidence and owner. Do not execute the lanes.
7. Mark dependencies on decisions separately from dependencies on implementation.
8. Take a flow from DESIGN.md as the joint scenario. Give it people, values and the stored records at the end, and say who merges first.

## Deliverables

Return the requested plan inline, or for authorized saved planning write or update HANDOFF.md, TRACEABILITY.md only as their editor; otherwise propose contributions. Planning is not required for [portable export](../karsa-handoff/SKILL.md#portable-export). Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

For an executable lane split, somebody who sees only the repository can name, for each lane, the first command, the owned files, the first task and the end. `check` finds missing parts of HANDOFF.md, not weak ones. For advice, stop with the requested plan, material blockers and owners.

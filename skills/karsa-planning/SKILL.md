---
name: karsa-planning
description: Split an agreed feature into independent frontend, backend and QA assignments.
---

# planning

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Accepted scope in PRD.md, openapi.accepted.yaml, the flows in DESIGN.md, the ADR on languages and folders, TESTS.md and TRACEABILITY.md.

## Procedure

1. Check that the contract is accepted and that an ADR names languages, storage and folders. If not, go back to [architecture](../karsa-architecture/SKILL.md) or [contract](../karsa-contract/SKILL.md) first. Commit, and record the revision.
2. Fill "Frozen for every lane" in HANDOFF.md and give each shared file a single editor. The rules are in [parallel delivery](../../docs/WORKFLOW.md).
3. Write one lane per row, and a section with its tasks in order. Each task names the files it creates and the evidence that it is done. Say what stands in for the other lanes, how a test resets the records and loses an answer, and where a lane writes its report. Every fact on a screen comes from an operation or from a stand-in that you name. If an exit condition needs a tool that a lane may not have, such as a browser, say what counts without it and what then stays unproven.
4. Give every gap in "Production controls and mock behavior" of ARCHITECTURE.md to a task or to an open decision. Compare it with the contract first. A control that changes what an operation returns contradicts a frozen contract.
5. Compare the owned files of every pair of lanes. No path may stand in two rows.
6. Run the first check of each lane yourself, from a clean copy, and write down the result.
7. Mark dependencies on decisions separately from dependencies on implementation.
8. Take a flow from DESIGN.md as the joint scenario. Give it people, values and the stored records at the end, and say who merges first.

## Deliverables

Write or update HANDOFF.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Somebody who sees only the repository can name, for each lane, the first command, the owned files, the first task and the end. `check` finds missing parts of HANDOFF.md, not weak ones.

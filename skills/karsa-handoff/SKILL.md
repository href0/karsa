---
name: karsa-handoff
description: Prepare or resume a development session using repository context and recorded decisions.
---

# handoff

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Current Git revision, task status and check results. To resume, also the existing HANDOFF.md.

## Procedure

1. Inspect the latest revision and working tree. Identify any changes since the last checkpoint.
2. Summarize the active goal, decisions, changed paths and unfinished work. Exclude secrets and conversation dumps.
3. Record commands, outcomes and the next independent action per lane. Name what nobody has run or looked at. When a frozen file changed, follow [changing an agreement](../../docs/WORKFLOW.md#changing-an-agreement).
4. On resume verify claims against files and replace stale assumptions with current evidence.

## Deliverables

Write or update HANDOFF.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A fresh agent can identify the next step and reproduce the latest check.

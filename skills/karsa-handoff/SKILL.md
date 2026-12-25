---
name: karsa-handoff
description: Prepare or resume a development session using repository context and recorded decisions.
---

# handoff

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Repository, issue or task, current revision, latest checkpoint, open review and verification evidence. The receiving client may differ from the author. No session identifier is needed.

## Procedure

1. Read the [portable checkpoint](../../docs/HANDOFF.md#checkpoint-for-an-issue-or-pr). Inspect the current working tree, remote default branch, task, review decisions and PR head. Check for changed contracts or an interrupted branch before editing. A connector-only session should identify unavailable local state.
2. Summarize the active goal, decisions, changed paths and unfinished work. Exclude secrets and conversation dumps.
3. Record commands, outcomes and the next independent action per lane.
4. On resume verify claims against files and replace stale assumptions with current evidence.

## Deliverables

For Karsa, record the checkpoint on the selected issue or linked PR when authorized. Keep per-issue progress out of the shared journal. For downstream projects use their own tracker or HANDOFF.md and [starter files](../../templates/). If posting is unavailable or outside scope, return a copyable checkpoint explicitly marked unpublished. List changed paths, unresolved decisions, revision, reproduction steps and the next action in plain language. Never publish credentials, transcripts or local settings.

## Completion check

A fresh agent can identify the next step and reproduce the latest check.

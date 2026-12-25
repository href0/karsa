---
name: karsa-handoff
description: Prepare or resume a development session using repository context and recorded decisions.
---

# handoff

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Current Git revision, task status and check results. To resume, also the existing HANDOFF.md.

## Procedure

Start at Resume when somebody worked on this before. Otherwise start at the second part.

### Resume

Git shows what exists. The newest decision of the owner or a reviewer says what should exist. Notes only say where to look. When they disagree, trust them in this order.

1. Run `git fetch`. Compare the working tree, the branch, its remote and the main branch with what HANDOFF.md names. If the project uses issues or pull requests, open the linked ones, also closed ones, with their newest comments and reviews. A closed issue is neither open work nor proof of delivery. Find the change or the decision behind it.
2. Repeat the last check that the notes report before you build on it.
3. When the contract or another frozen file moved on the main branch, take that over first. See [changing an agreement](../../docs/WORKFLOW.md#changing-an-agreement).
4. Uncommitted changes may be the only copy. Finish those that belong to the task. Leave the others where they are and name them in your report.
5. Continue the one unfinished task, in its own files. Write down what else you find, such as a task of another lane, an open question or a rule that could be clearer, and leave it to its owner.
6. Merge only when the user, the project's own instructions or HANDOFF.md name you for it or let everybody do it. “Next action: merge” names nobody. Without that, push the branch and report that it is ready.
7. Correct the lines at the top of HANDOFF.md that concern your task, together with the work. The sections about lanes belong to [their editor](../../docs/WORKFLOW.md#shared-files), so report what is wrong there. Once every lane is merged, whoever resumes brings the whole file up to date.

### Pause or finish

Write this down before a long run too, because an interruption gives no warning.

1. Inspect the latest revision and working tree. Identify any changes since the last checkpoint.
2. Push the branch if you may, or name the computer or patch that holds what is not pushed. Record who continues and who merges.
3. Summarize the active goal, decisions, changed paths and unfinished work. Exclude secrets and conversation dumps.
4. Record commands, outcomes and the next independent action per lane. Name what nobody has run or looked at. When a frozen file changed, follow the same steps as above.

## Deliverables

Write or update HANDOFF.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A fresh agent can name the right commit, the change that is left, what blocks it and the next check, and can reproduce the latest check.

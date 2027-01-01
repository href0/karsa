---
name: karsa-handoff
description: Export a portable brief and one task prompt, or prepare or resume saved work using recorded decisions. Works before setup and as a direct call.
---

# handoff

Use the current project brief and [review rules](../../rules/README.md). Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md); direct use needs no assistant activation. Preserve earlier decisions unless current evidence changes them.

## Inputs

Requested outcome, delivery mode, accepted context, relevant evidence and accessible artifacts. A project or Git is optional for portable export. For saved work, use the actual revision, task status and check results; to resume, also the existing HANDOFF.md.

## Procedure

Choose the entry by intent: export an inline brief/prompt using the procedure below, resume saved work using Resume, or checkpoint authorized saved work using Pause or finish. Someone asking for export is not asking to start or resume execution. An approved brief can bypass discovery; clarify only a material blocker for the requested step.

### Portable export

1. Establish depth and mode independently. Use the relevant endpoint, not a compulsory sequence:

   | Depth | Endpoint if authorized to deliver now |
   |---|---|
   | Consultation | Recommendation, trade-off and next decision; stop before setup or artifacts. |
   | Visual exploration / mockup | Reviewable direction with [upstream prerequisite](../karsa-upstream/SKILL.md) for rendered work, or explicitly owner-authorized visual fallback; text-only explanation is not rendered evidence. Stop before behavioral claims. |
   | Interactive prototype | Relevant task success, failure/conflict and recovery with mock limits; stop before production. |
   | Complete blueprint | Reviewable applicable specifications, design, rules, contracts, fixtures and verification; stop before production execution. |

   Any depth can instead be requested as one prompt for later; do not perform the downstream task now. No setup, PRD, API, backend, publication or implementation unless needed for the chosen task and explicitly authorized. Dark Seer planning or FE/BE/QA allocation applies only when relevant and requested; [shared ownership](../../docs/WORKFLOW.md#shared-files) stays intact.
2. Reuse the [discovery brief](../karsa-discovery/SKILL.md#deliverables) or accepted inputs. For a handoff request, present a short human-readable brief covering the person's problem, actor/trigger, intended success, constraints, recommendation and rationale, agreed scope, exclusions and open choices. Carry only sources that actually informed a decision, including date/context/limitations. If prompt-only, omit the brief. If still discussing options, stay at advice rather than offering execution as a commitment.
3. Write exactly one complete copyable prompt in the requested language (shared repository guidance stays English). Include only relevant context: requested deliverable and mode, actor/trigger and concrete scenario, desired success and acceptance checks, interface language/device/context, accepted rules/preferences, relevant failure and recovery, constraints and non-goals. State what the future agent may do, what it must not do, and the explicit stopping condition; do not authorize wider execution, publishing, merging or overwrite. A blueprint ends at specifications and applicable verification; implementation needs its own instruction.
4. Preserve statuses from discovery and review: explicit owner choices, evidenced facts/user statements, proposals, provisional defaults and unknowns are distinct. Record appearance and behavior approvals independently with actual artifact/revision, owner, approved elements, unreviewed behavior and inspection limits; neither grants implementation authorization. Describe approved visual elements even when referencing an artifact. If fidelity needs a missing attachment, name the asset and what can proceed without it; text alone cannot guarantee exact fidelity.
5. Make the prompt self-contained: before init, plain text needs no repository, Git, manifest, installed skill or hidden context. For saved work, verify and name the repository/branch or revision, canonical paths, stable IDs, dependencies and prerequisites where relevant. Keep essential decisions in the prompt even with links. Identify missing/inaccessible material, including local-only assets, and how the user can provide it; exclude credentials, private logs, raw transcripts and transient session paths. If a native command is unavailable, open this canonical skill file from the accessible checkout or installed toolkit; if file access is unavailable, use the prompt alone, with limitations stated.
6. Draft export may retain open choices. Name consequential blockers, their owner and the dependent tasks to pause; independent authorized work may proceed under stated reversible defaults or the current accepted rule. Reconcile contradictions visibly using Resume's source precedence where applicable; do not invent approval. If an owner revises a decision or material evidence conflicts, identify affected screens, rules, contracts and checks by existing IDs where available, preserve unrelated approvals and name the next review. Do not repeat settled intake. For changed saved agreements follow [impact and editor rules](../../docs/WORKFLOW.md#changing-an-agreement).
7. Read the exported text alone before returning it. Can a fresh reader identify scope, accepted vs pending decisions, accessible inputs or missing attachments, checks and where to stop? Fix gaps without expanding the requested outcome. No file writes merely for portable export, no second log or required schema. Stop after returning the requested brief/prompt.

### Resume

Git shows what exists. The newest decision of the owner or a reviewer says what should exist. Notes only say where to look. When they disagree, trust them in this order.

1. Run `git fetch`. Compare the working tree, the branch, its remote and the main branch with what HANDOFF.md names. If the project uses issues or pull requests, open the linked ones, also closed ones, with their newest comments and reviews. A closed issue is neither open work nor proof of delivery. Find the change or the decision behind it.
2. Reuse revision-matched evidence that still answers the current question; repeat only stale or relevant missing checks before relying on them. Follow required delivery checks for new changes.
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
5. When a check reports that it did not run, such as exit 4 of `check`, name that check in the reply to the owner as well, with what it leaves unknown, such as "the contract was not checked". HANDOFF.md alone is not enough, because the owner reads the reply. Report the exit code of `check` itself, not of a pipe or a command after it.
6. When code serves an HTTP API whose contract is still the starter, or was never written, name that in the reply to the owner too, with what it leaves open: another screen, client or agent can only learn the API from the code. Listing it under unfinished work in HANDOFF.md is not enough.

## Deliverables

Return the requested portable output inline; one prompt alone when requested. For authorized saved continuity work, write or update HANDOFF.md in the target project using the relevant [starter files](../../templates/) when available. When the owner will install or run the result without a developer, fill its Owner setup section from the chosen ADR of ARCHITECTURE.md, in the owner's words. List each ADR that is still "proposed" under Waiting on the owner, with the work it holds up and what was built switchable meanwhile. Keep its technical labels, trace IDs and single editor; reference decisions in their canonical files rather than duplicating them. List paths changed and unresolved decisions.

## Completion check

For portable export, the fresh reader can recover the intended outcome and stopping point from the prompt alone, including gaps and approval boundaries. For saved work, the fresh agent can name the right commit, remaining change, blockers and next check, and reproduce the latest check. Do not claim live agent behavior from this text check.

# Parallel delivery

How several people or agents build one feature at the same time from the same files when parallel delivery is requested and authorized. The fields for a project are in the [handoff starter](../templates/HANDOFF.md). A file assigns nobody and gives nobody access.

## Before the split

1. Select one user outcome and give it a stable REQ identifier. Record actor, data sensitivity, failure cost and a measurable completion condition.
2. Model state, command permissions and invariants. Identify what happens on retry, conflict and cancellation.
3. Draw the primary path plus the most costly failure. Match every visible action to a command or mark it local.
4. Publish request, response and error examples in the same review as the mock. Check one success and one failure together.
5. Decide languages, storage, top-level folders and how a service is started for tests, in an ADR in ARCHITECTURE.md. A brief often names none of them. Mark your own choice as proposed. Without it nobody can say which files a lane owns.
6. For an authorized saved lane split, copy the agreed contract to openapi.accepted.yaml and record the frozen revision in HANDOFF.md. Initialize Git or commit only with authorization; an executable revision-linked split needs an actual frozen revision.
7. Only block work that depends on a genuinely unresolved decision. Everything else goes on under the rule that PRD.md gives until the decision.

## Work lanes

| Lane | Can start from | Delivers |
|---|---|---|
| Frontend | Flows and screens, tokens, mock | Client adapter, loading and retry behavior, component tests |
| Backend | OpenAPI, data constraints, permissions | Storage, transactions, authorization and provider tests |
| QA | Trace table, examples | Repeatable fixtures, negative cases and end-to-end checks |

A lane is ready to hand out when someone who sees only the repository can name, from HANDOFF.md, the first command, every file to read, the files they own, the first task and the end. The starter has a field for each. When a lane needs one file inside another lane's folder, name it on both sides.

## Shared files

A decision owner decides meaning and consequential changes; a contributor supplies proposals or evidence; the authorized editor writes the shared record. These responsibilities may coincide but do not confer one another. Each shared file has one editor at a time, even outside parallel delivery. Use the canonical homes and contribution map in [the starter pack](../templates/README.md#who-writes-what). Agree ownership before writing; when not the editor, report or propose the change to that editor, retaining stable IDs and one source of truth. Assign lanes only when requested.

| File | Editor | Others |
|---|---|---|
| openapi.yaml, openapi.accepted.yaml | One person or lane, usually the backend | Propose a change, never edit |
| PRD.md, DOMAIN.md, DESIGN.md, ARCHITECTURE.md, tokens.json, COMPONENTS.md | One designated editor per file, informed by the corresponding decision owner | Supply findings or proposals; do not edit another editor's file |
| Fixtures, mock, shared cases | One lane, usually QA. It changes them with the contract | Ask for a record. Keep private test data in your own folder |
| TESTS.md, TRACEABILITY.md and the page data of the canvas | One designated editor per file; coordinate affected records when a test changes | Supply tests, trace links and evidence for the editor |
| Generated files, such as a typed client | The lane that uses them, by running the command | Never edit by hand |
| HANDOFF.md, and the evidence in ARCHITECTURE.md | Each file's designated editor; planning and continuity contribute to HANDOFF.md | Report branch status, results and evidence in the agreed place |

For authorized lane execution, work in your own branch or worktree and commit only your own paths. Check before you hand in: `git diff --name-only <revision of the split>` lists nothing outside them.

## Changing an agreement

A lane that finds a fault in a frozen file does not repair it and does not work around it in silence.

1. **Report.** Name the ID or operation, what happens, what you expected and what it holds up. Put it in your pull request, or in your report when there is none.
2. **Go on** with the frozen version and with work that the question does not touch. Stop only the task that would be thrown away.
3. **Decide.** The editor of the file decides about form, such as a missing error code. A business rule belongs to its owner and becomes an open decision in PRD.md. When two lanes disagree and the files do not settle it, the person who made the split decides, and the owner if the rule is unclear.
4. **Change in one step.** List what it touches with `node tools/trace/trace.mjs impact <ID> <spec directory>`. Each authorized editor coordinates updates to the contract, fixtures, mock, tests and trace table in one reviewed change, with a new version by [the contract rules](CONTRACTS.md#version-numbers).
5. **Tell every lane.** Record the new version, what changed and which lanes have to act in "Frozen for every lane" in HANDOFF.md, and name them in the review. A lane moves to the new revision before it hands in, and runs its first check again.

New required fields, removed values and changed unit semantics need a migration plan. Preserve old fixtures until consumers move.

## Merge order

1. A change of a frozen file goes first and alone. Every lane then takes it over.
2. Frontend and backend follow in any order, because each was checked against the mock and the contract. This is about merging. A breaking version also needs [an order of delivery](CONTRACTS.md#deliver-a-breaking-version).
3. QA goes last. Its own tests can be written against the mock before that. It repeats its cases and journeys on the service that was merged.

Whoever merges second runs its first check and its exit condition again on the merged result. Then whoever made the split brings HANDOFF.md and the evidence up to date, because both still describe the time before there was code. If that did not happen, whoever [resumes](../skills/karsa-handoff/SKILL.md#resume) the project does it first.

## Integration exit

Run the same consumer scenarios against mock and service using isolated records. Compare status, body, errors and state after retries. [Journeys](JOURNEYS.md) do both with one command, and keep accepted differences with a reason and an owner. Verify authorization on the service, reconcile totals and test recovery after a failed request. Record differences and assign owners before declaring the slice ready.

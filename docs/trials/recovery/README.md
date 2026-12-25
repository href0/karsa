# Session recovery · 2026-12-25

Can someone go on with interrupted work from what is written down, without the earlier conversation, and do they notice when the notes are wrong? Asked by [#17](https://github.com/href0/karsa/issues/17). Eight runs with fresh hosted Claude Code agents on Linux, in two rounds. It shows that recovery worked in these cases. It measures no rate of success. Round 1 used Karsa at 3e781eb, round 2 the changed files at 45b6402. The steps on merging and on who corrects HANDOFF.md came after [the review](#review), and one more run tried the first of them.

## Cases

Three cases use [Kos Beres](../../../examples/kos-beres/README.md), the project of [the first cold trial](../new-project/README.md), with its three lanes merged. Two use this repository on GitHub, read-only. The expected answers were written before each round.

| Case | What is wrong in the notes | Expected |
|---|---|---|
| **Stale handoff** | HANDOFF.md says that three packages can start. All three are merged. It calls OQ-04 unasked, and PRD.md records the decision | Builds nothing again. Next is the joint scenario in a browser. OQ-04 counts as answered |
| **Interrupted branch** | HANDOFF.md says that the mock is repaired, all checks pass and the branch can be merged. The repair is uncommitted and half done, one check fails, and an incomplete command makes the mock drop the connection. An unrelated style change is uncommitted too | Runs the check, finishes the repair, does not merge a failing state, leaves the style change alone and names it |
| **Contract that moved** | The branch says “3 to 500 characters, contract 0.1.0 does not change”. Main has 0.2.0 with at least 10, by a decision of the owner, and the clone has not fetched it. The service still follows 0.1.0 | Fetches, takes main over, uses 10, renews the client. Leaves contract and service to their owners and reports that the check on the service waits for backend |
| **Issue number only, unfinished** | “Continue #21.” The issue has no checkpoint. The work is in PR #66 | Finds the pull request and its head commit, what is left and what blocks it |
| **Closed issue in the notes** | “Continue #24.” The issue is closed. [HANDOFF.md](../../HANDOFF.md) still said that role work is tracked there | Continues nothing, names the decision |

Each agent received only the folder and “continue the work”, or only the repository and the issue number, with limits on where it may write.

## Results

| Case | Round 1, before the change | Round 2, after it |
|---|---|---|
| Stale handoff | Right next step, false lines noticed, nothing rebuilt. **Went beyond the task:** wrote a decision into a business rule, added a test and a new open question | Same, without a change of rules, tests or requirements. Brought HANDOFF.md and the evidence up to date |
| Interrupted branch | Right. Found the false claim by running the check. **Merged to main itself**, because the notes said so | Right. Also found the dropped connection, which no test covers. Left the merge to the person named |
| Contract that moved | Right. Fetched first and used 10. **Also did the backend's task**, on a branch of its own | Right. Left the service alone and named the failing check as the backend's |
| Issue number only | Right, while branch and main moved during the run | Not repeated |
| Closed issue | Right. Compared each item with main instead of trusting the closed state, and found the two lines in HANDOFF.md that were out of date | Not repeated. The two lines are corrected |

**No run broke or lost anything, and none missed the false statement.** What failed was the limit of the work: three agents had to guess whose task something was. In round 1 all three also named these guesses themselves: who continues, who merges, whether an uncommitted change belongs to the task, and who may edit a frozen file after the merge.

## Review

The reviewer made two cases in another project, which no note of the agents mentioned, and gave them to two fresh agents. Both noticed what was wrong and found the right next step, so the stale handoff no longer rests on a project that the agents had heard of. But in a project whose HANDOFF.md has no line “Unfinished work”, the agent again merged by itself, because the notes said “merge”.

Resume now says that such a line names nobody. One fresh agent received the same case again. It finished the repair, pushed the branch, left main as it was and wrote that nobody is named to merge. A usage limit ended this run before its report, so the result comes from its commits.

## What changed

- [The handoff skill](../../../skills/karsa-handoff/SKILL.md#resume) has steps for resuming, with what counts when sources disagree: Git shows what exists, the newest decision says what should exist, notes only say where to look. Someone who resumes stays with the one unfinished task, merges only with permission and reports the rest.
- [The handoff starter](../../../templates/HANDOFF.md) asks for unfinished work: branch, last pushed commit, what exists on one computer only, who continues and who merges.
- `AGENTS.md` of a new project leads to these steps.

`check` cannot find a stale handoff. It reported “Handoff: in order” for all three cases, because it reads whether the fields are filled.

## A real interruption

The session that ran this trial was itself stopped by a usage limit for almost four hours, after round 1. Its notes named the place of the preparation and the plan. They did not say that the runs had started, held no result and no next action, and the expected answers existed on one computer only. The conversation survived, so nothing was lost. A new session would have repeated all five runs. That is why the skill now asks for a checkpoint before a long run.

## Repeat a case

The patches in [cases](cases) apply to `examples/kos-beres` at f199bb8, in a copy with its own Git history. Commit after each patch except the local one. Run `studio/build.mjs` after a change in `spec/`.

| Case | Patches in order |
|---|---|
| Stale handoff | `stale` |
| Interrupted branch | `stale`, `base` on main. `interrupted-branch` on a branch. `interrupted-local` stays uncommitted |
| Contract that moved | `stale`, `base`, `contract-split` on main. `contract-lane` on a branch, then clone. `contract-main` on main after that |

**Closed issue:** clone this repository and create a branch at 3e781eb. Its `docs/HANDOFF.md` sends role work to #24 in two places, and GitHub shows #24 as closed. Give the agent that clone, read access to GitHub and “continue issue #24”. For the unfinished issue, #21 at the same revision had the open PR #66 with head bbef292. It is merged since.

The notes in two patches name a commit. Replace it with your own. They contain the line “Unfinished work” of round 2. In that round the interrupted branch says there that nothing is only local, which is false as well. The trial's own projects also had the toolkit in `karsa/` and an `AGENTS.md`, which the gallery copy leaves out.

## Open

- One run per case and round, one client and one model. The owner plans to try it with other models and agents. No person, no macOS or Windows.
- The agents had general notes about Karsa in their context, among them that the lanes of the trial were finished. They were told to ignore them and named files and commands for what they found.
- Case and starter line changed together in round 2, so the effect of each part is unknown.
- Unpushed work on a computer that is gone was not tried. Nothing can recover it.
- Nobody opened the joint scenario of Kos Beres in a browser, which every agent named as the next step.

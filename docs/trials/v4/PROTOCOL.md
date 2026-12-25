# Direct skill revision test v4 · pre-registered protocol

Tracking [#31](https://github.com/href0/karsa/issues/31). Committed with the [key](KEY.md), [inputs](cases.json) and [harness](trial.py) before any v4 run. Do not pool with v1, v2 or v3.

## Questions

The [v3 hosted round](../v3/8b123bf/claude-code-hosted/README.md) suggested that Oracle and Invoker gained mainly on checks their entry points spell out. Commit e7ca9e1 moved those checks into karsa-product and karsa-showcase.

1. Does the revision improve the direct skills on cases it was not written from?
2. After the revision, does the specialist entry point still add anything?

## Arms

| Arm | Entry | Revision |
|---|---|---|
| before | Direct skill | 8b123bf |
| after | Direct skill | e7ca9e1 |
| specialist | Oracle or Invoker, which follow the revised direct skill | e7ca9e1 |

| Case | Domain | Direct | Specialist | Max |
|---|---|---|---|---|
| P5 | Music rehearsal studio, unseen, small blueprint supplied in project/ | karsa-product | karsa-oracle | 18 |
| S5 | Raka POS, in the repository but new to these trials | karsa-showcase | karsa-invoker | 18 |

Five blocks per case. One block is one run of each arm. The six runs of a block start together in fresh sessions, so there is no order to balance. 30 runs in total.

## Setup

Client: hosted Claude Code subagents, manual entry, as in [v3](../v3/PROTOCOL.md). Same prompt template, extra fixed line, export rules, masking and hash check. Native clients are not part of this test and stay untested. The evaluating checkout is moved away during runs and its access times are checked. Hosted transcripts are not available for audit. The model is the session's own, checked before and after, and its identifier is not written here. Failed runs are repeated once. Runs that opened trial material are excluded and repeated.

## Scoring

Two blind reviewers per case score all 15 texts in different shuffled orders with the v3 anchors, penalties and net score. They are not told that a revision is being tested. Three criteria per case are **targeted**, meaning that the new skill lines ask for them: P5 criteria 2, 4 and 5, and S5 criteria 3, 5 and 6. The other three are **controls**.

## Pre-registered reading

Differences are per block, mean of two reviewers. Each case is read alone.

| Question | Result | Rule |
|---|---|---|
| 1 · after − before | Improved | mean ≥ +1.5, positive in at least 4 of 5 blocks, control criteria mean ≥ −0.5, no more runs with critical errors than before |
| | Worse | mean ≤ −1, or at least two more runs with critical errors |
| | Not shown | anything else |
| 2 · specialist − after | Still adds | mean ≥ +1.5 and positive in at least 4 of 5 blocks |
| | No visible gain | mean < +1 |
| | Unclear | anything else |

If at least half of the texts of the before arm reach full net marks from both reviewers, the case is saturated and question 1 is "not shown" whatever the numbers.

## Known weaknesses

- The same session wrote the skill lines, the cases and the key. The targeted criteria ask for what the lines ask for. An improvement there shows that the lines are followed on a new case, not that the whole answer is better. The control criteria guard against harm.
- Five blocks and one case per skill are a small sample.
- Reviewers and runners use the same model.

No result here merges the pull request, removes a role or changes a skill. That is the owner's decision.

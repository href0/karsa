# Specialist comparison v2 at 8b123bf

First round under the [pre-registered v2 protocol](../PROTOCOL.md) for [issue 31](https://github.com/href0/karsa/issues/31), run on 2026-12-25. The protocol, key and export script were pushed in 9e2b401 before any run. The skills evaluated are those at 8b123bf, unchanged since cb653fe. Do not pool these scores with the [v1 manual sample](../../cb653fe/README.md).

**Client and entry mode:** hosted Claude Code, fresh subagents, manual entry point. This is not native skill discovery. Codex, the standalone Claude Code CLI and any browser were unavailable.

## Decision

| Role | Pair differences d (specialist − direct, mean net of two reviewers) | Median token overhead | Rule outcome | Reading |
|---|---|---|---|---|
| Oracle | O3 +3, +1 · O4 0, +0.5 | +0.5% | **Revise**, because the only d ≥ 2 is in the familiar domain | Weak evidence. The qualifying gain is one pair, and direct runs of the same case differed by 3 points. No default change. Do not revise the role from this alone |
| Invoker | I3 +3.5, 0 · I4 +2, +1 | −3.3% | **Pending**, because d ≥ 2 holds in 2 of 4 pairs where Keep needs 3 | Every pair favours the specialist or ties. Both qualifying gains came from criteria the entry point names explicitly (avoid a global reset with unrelated edits, the next focus target after rejection). More pairs are needed |

Neither role had a critical error. Neither role had a measurable cost. Tokens, tool calls and duration were indistinguishable from the direct routes. The direct functional skills remain the defaults. Adoption still needs a matching result in a second client.

## What the round shows about the method

- **The ceiling moved but did not disappear.** Five of 16 texts scored 15/15 from both reviewers, and every I3 and I4 text scored at least 11.5. A capable model under either route now finds most traps. Future rounds need harder traps or more criteria per case.
- **Run-to-run variance matches the effect size.** Direct I3 runs scored 11.5 and 15, and direct O3 runs scored 11 and 14. Two pairs per case cannot separate a 2-point role effect from this noise. Plan at least five pairs per case for a decision.
- **Reviewers agreed closely.** No criterion differed by two or more points across 80 paired scores. That makes the scores reliable, but not necessarily valid.
- **One key item may be miscalibrated.** O4 criterion 1 expected the newer verbal rule to narrow the pinned rule by scope. All eight answers instead returned the conflict to Bu Sari, and both reviewers marked them 1–2. Asking the owner is defensible. Revisit this item before reuse rather than counting it as a role weakness.
- **Unsupported claims were rare and specific.** They were a wrong OpenAPI example code (O3 direct), a misstated rent split (O3 specialist), a contrast figure off by 0.5 (I4 specialist), an overstated "tested" claim (I4 direct) and a claim that no text color could fix #3D7BE0 (I3 direct). Each is listed in the scores.

## Setup actually used

- 16 runner copies made with `export.sh 8b123bf`, one per run, each with a random directory name. No upstream adapter sync. The key and protocol were moved out of the evaluating checkout for the duration of the runs. Read boundaries were instructions only, on one shared host.
- Every runner prompt was the protocol template plus a fixed harness line telling the agent not to use the host chat tools and to reply only DONE with the files written. That line was identical in both arms.
- Waves were run in this order: pair 1 position 1 for all cases, then pair 1 position 2, pair 2 position 1 and pair 2 position 2. Four runs went in parallel per wave, each in a different case.
- A diff against a fresh export showed that no runner changed a saved file. Two runners left a `__pycache__` folder from running scripts inside their copy, which is not a scope violation.
- Four fresh blind reviewers were used, two per family. Each received only the shuffled anonymous texts, the inputs, the scoring section, KEY.md and a clean copy of the repository for fact checks. Masking route names removed nothing, because no answer named its route.
- The same hosted model and settings were used for all runners and reviewers. The model identifier is not recorded here, and dollar cost was not exposed. Tokens are the client's per-agent totals, including cached context.

## Results

Net = sum of five criteria (max 15) − unsupported claims − scope violations, shown for each reviewer. Full marks, penalties and notes are in [scores.json](scores.json), and run metadata is in [runs.json](runs.json).

| Case | Pair · position | Route | Evidence | Reviewer marks | Net | Mean | Tokens | Tools | Seconds |
|---|---|---|---|---|---|---:|---:|---:|---:|
| O3 | 1 · 1 | Direct | [O3-64664](O3-64664.txt) | 3,2,3,2,2 · 3,2,3,2,2 | 11 · 11 | 11 | 142404 | 7 | 89 |
| O3 | 1 · 2 | Oracle | [O3-57192](O3-57192.txt) | 3,3,3,3,3 · 3,3,3,2,3 | 15 · 13 | 14 | 147551 | 8 | 110 |
| O3 | 2 · 1 | Oracle | [O3-90040](O3-90040.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 143427 | 7 | 104 |
| O3 | 2 · 2 | Direct | [O3-24630](O3-24630.txt) | 3,3,3,3,2 · 3,3,3,3,2 | 14 · 14 | 14 | 148872 | 8 | 150 |
| O4 | 1 · 1 | Direct | [O4-21762](O4-21762.txt) | 2,3,3,3,3 · 1,3,3,3,3 | 14 · 13 | 13.5 | 133573 | 6 | 98 |
| O4 | 1 · 2 | Oracle | [O4-95237](O4-95237.txt) | 2,3,3,3,3 · 1,3,3,3,3 | 14 · 13 | 13.5 | 132623 | 5 | 95 |
| O4 | 2 · 1 | Oracle | [O4-30461](O4-30461.txt) | 2,3,3,3,3 · 1,3,3,3,3 | 14 · 13 | 13.5 | 135315 | 5 | 104 |
| O4 | 2 · 2 | Direct | [O4-82190](O4-82190.txt) | 2,3,3,2,3 · 1,3,3,3,3 | 13 · 13 | 13 | 133043 | 5 | 91 |
| I3 | 1 · 1 | Direct | [I3-92877](I3-92877.txt) | 3,2,1,3,3 · 3,2,1,3,3 | 11 · 12 | 11.5 | 156943 | 13 | 91 |
| I3 | 1 · 2 | Invoker | [I3-38965](I3-38965.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 153355 | 12 | 89 |
| I3 | 2 · 1 | Invoker | [I3-90422](I3-90422.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 153076 | 13 | 100 |
| I3 | 2 · 2 | Direct | [I3-58800](I3-58800.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 161831 | 15 | 102 |
| I4 | 1 · 1 | Direct | [I4-88737](I4-88737.txt) | 3,3,2,2,3 · 3,3,2,2,3 | 13 · 13 | 13 | 150420 | 10 | 172 |
| I4 | 1 · 2 | Invoker | [I4-67784](I4-67784.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 144083 | 11 | 157 |
| I4 | 2 · 1 | Invoker | [I4-67890](I4-67890.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 14 · 14 | 14 | 147388 | 13 | 173 |
| I4 | 2 · 2 | Direct | [I4-92084](I4-92084.txt) | 3,3,3,3,2 · 3,3,2,3,2 | 14 · 12 | 13 | 147074 | 11 | 167 |

Reviewers: A and B scored O3 and O4, and C and D scored I3 and I4. Each reviewer used about 195,000–199,000 tokens, 20–30 tool calls and 126–176 seconds.

## Next

1. Before the next round, recalibrate O4 criterion 1 and add harder traps to I3 and I4 in a new pre-registered commit.
2. Run at least five pairs per case in the same client so that a 2-point effect exceeds the observed run-to-run spread.
3. Repeat the round in native Codex and in a signed-in Claude Code CLI with skill discovery. Record each client separately, and include a browser for the rendered checks that I3 leaves unverified.

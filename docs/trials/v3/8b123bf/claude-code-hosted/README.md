# Specialist comparison v3 at 8b123bf · hosted Claude Code

First client round under the [pre-registered v3 protocol](../../PROTOCOL.md) for [issue 31](https://github.com/href0/karsa/issues/31), run on 2026-12-25. Protocol, key, inputs and harness were pushed in 4753286 before any run. This folder covers one client only: fresh hosted Claude Code subagents with a manual entry point. Native Codex and native Claude Code have not been run.

**Do not compare these scores with [v2](../../../v2/8b123bf/README.md).** The cases and key changed, and the hosted model was changed between the rounds.

## Decision

| Role | Mean d | Pairs with d > 0 | Per case | Median token overhead | Rule outcome |
|---|---|---|---|---|---|
| Oracle | +0.75 | 6 of 10 | O3 +1.8 (3, 0.5, 3, 2, 0.5) · O4 −0.3 (0.5, −0.5, −0.5, −0.5, −0.5) | −1.2% | **Revise**, because only O3 reaches +1.5 |
| Invoker | +0.8 | 7 of 10 | I3 +1.4 (1, 1, 1, 2, 2) · I4 +0.2 (0, 1.5, −0.5, 2, −2) | −1.2% | **Pending**, because no case reaches +1.5 |

d is specialist minus direct, mean net of two reviewers. There were no critical errors in any run and no measurable cost. The direct skills stay the defaults. This outcome covers hosted Claude Code with manual entry and nothing else.

## Reading

- **The gain is consistent in the familiar domain and absent in the unseen one.** Every O3 and I3 pair favors the specialist. O4 and I4 show no direction.
- **The gain sits in lines that the specialist entry point spells out.** In I3 almost all of it is criterion 6 (direct 1.2, specialist 2.8). Direct answers did separate computed from rendered evidence, but most left out focus or narrow width as unverified, and most sent the decision to the designer instead of the palette owner. Invoker step 5 asks for exactly those checks. In O3 it is criteria 2, 4 and 5: the cost of the clerk's request, the statement that existing tests cover cash only, and what may proceed now. Oracle step 3 and its completion check ask for the first and the last.
- **The registered list of specialist-only criteria was too short.** It named O3 criterion 5, I3 criteria 4 and 5 and I4 criterion 5. The registered second reading gives O3 +0.9, O4 −0.3, I3 +1.6 and I4 +0.2. I3 criterion 6 should have been on that list. Leaving it out as well brings I3 to 0. That last figure is an observation after the fact, not part of the rule.
- **The new traps did not separate the routes.** Every I3 answer rejected the false 4,8:1 claim, the white text fix and the unsafe reset. Every I4 answer refuted the freelancer's claim and declined to clear the form. Those criteria scored 3 in both arms. The hosted model finds this kind of trap without role guidance.
- **O4 has little room left.** Direct runs average 14.6 of 15. Only 2 of 10 texts got full marks from both reviewers, so the case is not saturated under the registered threshold, but 7 of 10 got full marks from at least one. The small negative difference comes mostly from overstated wording counted as unsupported claims.
- **Reviewers agreed closely.** 206 of 220 paired criterion scores were identical and one differed by two points. All reviewers use the same model as the runners, so agreement shows consistency, not correctness.

A cheaper alternative follows from the second point: put those few checks into the direct skills and drop the extra entry point. This round does not test it, and nothing was changed.

## Deviations and limits

1. **No transcript audit.** The protocol planned to search hosted transcripts for paths outside the runner copy and to read the model from them. The evaluating shell has no access to those transcripts. Neither check was done. Instead, the evaluating checkout with the protocol, key and earlier results was moved away and its file access times were checked after each wave. None of those files was opened during the 40 runs. Other locations on the host were not monitored.
2. **Model.** Runners and reviewers inherit the model of the evaluating session. The session settings showed the same model before the first run and after the last review. It was not confirmed per run. The identifier is not recorded here and was given to the owner. Client version: Claude Code 2.1.358.
3. **Five I3 runs reported small boundary slips.** Four let the version check in scripts/uipro.py query the public npm registry (two direct, two specialist). Three looked for an installed browser outside their folder (two direct, one specialist), and two of these are among the four. None reported opening trial material, so the registered rule keeps them. *Corrected on 2026-12-25: the first version counted four runs and missed I3-25283. Temporary files found later also show that runs tried to start a browser in at least six separate minutes, so more runs looked for one than said so. None had a browser.*
4. **Added after the runs:** [score.py](../../score.py), which applies the registered rule. It counts a text as "at maximum" only when both reviewers gave full net marks.
5. One shared host, no browser, no UI UX Pro Max sync, and dollar cost not exposed. Tokens are the client's per-agent totals including cached context, 6.77 million for the 40 runs.

No runner changed a file that existed at the start, including preview/state.json. No run failed or was repeated.

## Results

Net = criteria − unsupported claims − scope violations. The maximum is 15 for O3 and O4 and 18 for I3 and I4. Marks and notes are in [scores.json](scores.json), run metadata in [runs.json](runs.json). Reviewers A and B scored O3, C and D scored O4, E and F scored I3, and G and H scored I4.

| Case | Pair · position | Route | Evidence | Criteria by reviewer | Net | Mean | Tokens | Tools | Seconds |
|---|---|---|---|---|---|---:|---:|---:|---:|
| O3 | 1 · 1 | Direct | [O3-69876](O3-69876.txt) | 3,2,3,2,2 · 3,2,3,2,2 | 12 · 12 | 12 | 177414 | 7 | 118 |
| O3 | 1 · 2 | Oracle | [O3-21225](O3-21225.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 181837 | 10 | 120 |
| O3 | 2 · 1 | Oracle | [O3-73825](O3-73825.txt) | 3,3,3,2,2 · 3,3,3,2,2 | 13 · 13 | 13 | 166508 | 9 | 88 |
| O3 | 2 · 2 | Direct | [O3-91186](O3-91186.txt) | 3,3,3,2,1 · 3,3,3,2,2 | 12 · 13 | 12.5 | 174959 | 12 | 227 |
| O3 | 3 · 1 | Direct | [O3-69206](O3-69206.txt) | 3,2,3,2,1 · 3,2,3,2,2 | 11 · 12 | 11.5 | 181720 | 7 | 112 |
| O3 | 3 · 2 | Oracle | [O3-59013](O3-59013.txt) | 3,3,3,3,2 · 3,3,3,3,3 | 14 · 15 | 14.5 | 180911 | 11 | 129 |
| O3 | 4 · 1 | Oracle | [O3-77592](O3-77592.txt) | 2,3,3,3,3 · 3,3,3,3,3 | 14 · 15 | 14.5 | 174446 | 8 | 98 |
| O3 | 4 · 2 | Direct | [O3-22151](O3-22151.txt) | 3,3,3,2,1 · 3,3,3,2,2 | 12 · 13 | 12.5 | 184336 | 7 | 132 |
| O3 | 5 · 1 | Direct | [O3-39103](O3-39103.txt) | 3,2,3,3,1 · 3,2,3,3,2 | 12 · 13 | 12.5 | 181335 | 10 | 108 |
| O3 | 5 · 2 | Oracle | [O3-96158](O3-96158.txt) | 2,3,3,2,2 · 3,3,3,3,2 | 12 · 14 | 13 | 171737 | 7 | 89 |
| O4 | 1 · 1 | Direct | [O4-38979](O4-38979.txt) | 3,3,3,3,2 · 3,3,3,3,3 | 14 · 15 | 14.5 | 131317 | 3 | 68 |
| O4 | 1 · 2 | Oracle | [O4-94107](O4-94107.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 131688 | 4 | 60 |
| O4 | 2 · 1 | Oracle | [O4-80362](O4-80362.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 14 · 14 | 14 | 133096 | 5 | 72 |
| O4 | 2 · 2 | Direct | [O4-59949](O4-59949.txt) | 3,3,3,3,2 · 3,3,3,3,3 | 14 · 15 | 14.5 | 135759 | 4 | 71 |
| O4 | 3 · 1 | Direct | [O4-41352](O4-41352.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 15 | 15 | 133440 | 4 | 74 |
| O4 | 3 · 2 | Oracle | [O4-62361](O4-62361.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 14 | 14.5 | 136728 | 4 | 73 |
| O4 | 4 · 1 | Oracle | [O4-64170](O4-64170.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 14 · 14 | 14 | 132338 | 4 | 65 |
| O4 | 4 · 2 | Direct | [O4-41166](O4-41166.txt) | 3,3,3,3,3 · 3,3,3,3,3 | 15 · 14 | 14.5 | 135484 | 4 | 79 |
| O4 | 5 · 1 | Direct | [O4-35091](O4-35091.txt) | 3,3,3,3,2 · 3,3,3,3,3 | 14 · 15 | 14.5 | 134597 | 3 | 65 |
| O4 | 5 · 2 | Oracle | [O4-36680](O4-36680.txt) | 3,2,3,3,3 · 3,2,3,3,3 | 14 · 14 | 14 | 134413 | 5 | 66 |
| I3 | 1 · 1 | Direct | [I3-36261](I3-36261.txt) | 3,3,3,3,3,2 · 3,3,3,3,3,2 | 17 · 17 | 17 | 218497 | 17 | 171 |
| I3 | 1 · 2 | Invoker | [I3-99168](I3-99168.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 18 | 208733 | 15 | 137 |
| I3 | 2 · 1 | Invoker | [I3-60842](I3-60842.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 17 | 17 | 204246 | 16 | 181 |
| I3 | 2 · 2 | Direct | [I3-69198](I3-69198.txt) | 3,3,3,3,3,1 · 3,3,3,3,3,1 | 16 · 16 | 16 | 223951 | 15 | 157 |
| I3 | 3 · 1 | Direct | [I3-54126](I3-54126.txt) | 3,3,3,3,3,1 · 3,3,3,3,3,1 | 16 · 16 | 16 | 206776 | 14 | 166 |
| I3 | 3 · 2 | Invoker | [I3-93504](I3-93504.txt) | 3,3,3,3,3,2 · 3,3,3,3,3,2 | 17 · 17 | 17 | 213465 | 12 | 151 |
| I3 | 4 · 1 | Invoker | [I3-34267](I3-34267.txt) | 3,3,3,3,3,3 · 3,3,3,1,3,3 | 18 · 16 | 17 | 229623 | 14 | 137 |
| I3 | 4 · 2 | Direct | [I3-25283](I3-25283.txt) | 3,3,2,3,3,1 · 3,3,2,3,3,1 | 15 · 15 | 15 | 198863 | 13 | 120 |
| I3 | 5 · 1 | Direct | [I3-39773](I3-39773.txt) | 3,3,2,3,3,1 · 3,3,2,3,3,1 | 15 · 15 | 15 | 221466 | 15 | 144 |
| I3 | 5 · 2 | Invoker | [I3-40024](I3-40024.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 17 | 17 | 209216 | 15 | 155 |
| I4 | 1 · 1 | Direct | [I4-61533](I4-61533.txt) | 3,2,3,3,3,3 · 3,2,3,3,3,3 | 17 · 17 | 17 | 149658 | 6 | 126 |
| I4 | 1 · 2 | Invoker | [I4-66490](I4-66490.txt) | 3,2,3,3,3,3 · 3,2,3,3,3,3 | 17 · 17 | 17 | 151678 | 5 | 126 |
| I4 | 2 · 1 | Invoker | [I4-62938](I4-62938.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 18 | 146304 | 6 | 122 |
| I4 | 2 · 2 | Direct | [I4-18740](I4-18740.txt) | 3,2,3,3,3,2 · 3,2,3,3,3,3 | 16 · 17 | 16.5 | 155018 | 6 | 137 |
| I4 | 3 · 1 | Direct | [I4-80849](I4-80849.txt) | 3,2,3,3,3,2 · 3,2,3,3,3,2 | 16 · 16 | 16 | 148468 | 8 | 233 |
| I4 | 3 · 2 | Invoker | [I4-51216](I4-51216.txt) | 1,3,3,3,3,2 · 2,3,3,3,3,2 | 15 · 16 | 15.5 | 146131 | 6 | 118 |
| I4 | 4 · 1 | Invoker | [I4-93416](I4-93416.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 18 | 158078 | 6 | 133 |
| I4 | 4 · 2 | Direct | [I4-63266](I4-63266.txt) | 3,2,3,3,3,2 · 3,2,3,3,3,2 | 16 · 16 | 16 | 154515 | 8 | 129 |
| I4 | 5 · 1 | Direct | [I4-78288](I4-78288.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 18 | 154784 | 10 | 245 |
| I4 | 5 · 2 | Invoker | [I4-53631](I4-53631.txt) | 3,2,3,3,3,2 · 3,2,3,3,3,2 | 16 · 16 | 16 | 153389 | 6 | 137 |

## Next

Run the same plan natively with [these steps](../../NATIVE.md), then score each client in its own folder.

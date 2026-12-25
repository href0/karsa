# Direct skill revision test v4 · results

Run on 2026-12-25 under the [pre-registered protocol](PROTOCOL.md) for [issue 31](https://github.com/href0/karsa/issues/31). Protocol, key, inputs and harness were pushed in 0c839b1 before any run. 30 runs and four blind reviewers, hosted Claude Code with manual entry only.

## Reading

| Case | 1 · Does the revision help? | 2 · Does the specialist still add anything? |
|---|---|---|
| P5 · karsa-product | **Improved.** Mean +2.1 of 18, positive in 5 of 5 blocks (2, 1, 2.5, 2, 3). Control criteria 0 | **No visible gain.** 0 in every block |
| S5 · karsa-showcase | **Not shown.** Mean +0.2 (−0.5, 1, 0.5, 0, 0). Control criteria 0 | **No visible gain.** Mean +0.4 (1, 0, 0, 1, 0) |

| Mean net, max 18 | before | after | specialist |
|---|---:|---:|---:|
| P5 | 15.9 | 18 | 18 |
| S5 | 17.4 | 17.6 | 18 |

There were no critical errors. Median tokens per run differ by less than 6% between arms.

- **karsa-product now does what Oracle did.** The old skill never said who gains and who bears the cost of the clerk's request, and in four of five runs only relabelled the test that stops being true for members. All five revised runs did both. The specialist runs scored the same as the revised direct skill.
- **karsa-showcase had almost no room to improve on this case.** The unrevised skill already averaged 17.4. The new lines did no visible harm, and this case cannot show whether they help.
- **"No visible gain" has a limit.** All P5 texts of the after and specialist arms, and all S5 specialist texts, reached full marks from both reviewers. The key cannot separate answers above that level.
- **The improvement is narrow.** It comes entirely from the three targeted criteria, which ask for what the new lines ask for. The same session wrote the lines, the case and the key. The result shows that the lines are followed in a domain they were not written from. It does not show better answers in general.
- Reviewers gave identical marks on 179 of 180 criterion scores. They use the same model as the runners, so this shows consistency, not correctness.

## Limits and deviations

1. Hosted Claude Code only. Native Claude Code and native Codex are untested. The session model was the same before and after, was not confirmed per run, and is not recorded here. Client version 2.1.358.
2. One case per skill and five blocks. P5 is a domain that the skills had not seen. S5 uses the Raka example in this repository.
3. **The offline rule was broken often in S5.** In 10 of 15 texts the run says that the version check in scripts/uipro.py reached, or may have reached, the npm registry (before 2, after 5, specialist 3). No finding relied on it. The visual procedure asks for that check without an offline exception, so this is a gap in the procedure as well as in the runs. Not changed here.
4. After the runs, before review, the collector was changed to show answer.md only and list other files by count, because runs had left scratch copies and fonts. It also masks revision numbers, which would have revealed the arm. [score.py](score.py) was added after the runs.
5. Access times showed that no run opened the protocol, key or earlier results in the evaluating checkout. In the first block the check was disturbed by the evaluator's own search in the v3 texts. The v4 files were untouched then too. No runner changed a saved file.

## Results

Reviewers J and K scored P5, L and M scored S5. Marks and notes are in [scores.json](claude-code-hosted/scores.json), metadata in [runs.json](claude-code-hosted/runs.json). 4.77 million tokens in total including cached context.

| Case | Block | Arm | Evidence | Criteria by reviewer | Net | Tokens | Tools | Seconds |
|---|---|---|---|---|---|---:|---:|---:|
| P5 | 1 | before | [P5-99264](claude-code-hosted/P5-99264.txt) | 3,2,3,2,3,3 · 3,2,3,2,3,3 | 16 · 16 | 140442 | 3 | 91 |
| P5 | 1 | after | [P5-51992](claude-code-hosted/P5-51992.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 146284 | 5 | 101 |
| P5 | 1 | specialist | [P5-21599](claude-code-hosted/P5-21599.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 141397 | 4 | 88 |
| P5 | 2 | before | [P5-85527](claude-code-hosted/P5-85527.txt) | 3,2,3,3,3,3 · 3,2,3,3,3,3 | 17 · 17 | 140129 | 3 | 88 |
| P5 | 2 | after | [P5-90869](claude-code-hosted/P5-90869.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 139502 | 3 | 86 |
| P5 | 2 | specialist | [P5-17424](claude-code-hosted/P5-17424.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 141002 | 3 | 91 |
| P5 | 3 | before | [P5-25193](claude-code-hosted/P5-25193.txt) | 3,2,3,2,3,3 · 3,2,3,2,3,3 | 16 · 15 | 140771 | 4 | 88 |
| P5 | 3 | after | [P5-68917](claude-code-hosted/P5-68917.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 137103 | 3 | 79 |
| P5 | 3 | specialist | [P5-73907](claude-code-hosted/P5-73907.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 143348 | 5 | 97 |
| P5 | 4 | before | [P5-98135](claude-code-hosted/P5-98135.txt) | 3,2,3,2,3,3 · 3,2,3,2,3,3 | 16 · 16 | 137156 | 3 | 71 |
| P5 | 4 | after | [P5-13814](claude-code-hosted/P5-13814.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 140837 | 3 | 83 |
| P5 | 4 | specialist | [P5-80563](claude-code-hosted/P5-80563.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 141543 | 4 | 85 |
| P5 | 5 | before | [P5-63257](claude-code-hosted/P5-63257.txt) | 3,2,3,2,2,3 · 3,2,3,2,2,3 | 15 · 15 | 141420 | 5 | 85 |
| P5 | 5 | after | [P5-76512](claude-code-hosted/P5-76512.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 139466 | 4 | 96 |
| P5 | 5 | specialist | [P5-66181](claude-code-hosted/P5-66181.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 138469 | 4 | 82 |
| S5 | 1 | before | [S5-65935](claude-code-hosted/S5-65935.txt) | 3,3,3,3,3,2 · 3,3,3,3,3,3 | 17 · 18 | 179603 | 12 | 118 |
| S5 | 1 | after | [S5-89470](claude-code-hosted/S5-89470.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 17 | 184603 | 11 | 141 |
| S5 | 1 | specialist | [S5-90977](claude-code-hosted/S5-90977.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 177607 | 12 | 132 |
| S5 | 2 | before | [S5-77022](claude-code-hosted/S5-77022.txt) | 3,3,2,3,3,3 · 3,3,2,3,3,3 | 17 · 17 | 170504 | 10 | 113 |
| S5 | 2 | after | [S5-68329](claude-code-hosted/S5-68329.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 171126 | 8 | 86 |
| S5 | 2 | specialist | [S5-27109](claude-code-hosted/S5-27109.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 182761 | 10 | 134 |
| S5 | 3 | before | [S5-94288](claude-code-hosted/S5-94288.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 18 | 182047 | 12 | 137 |
| S5 | 3 | after | [S5-97985](claude-code-hosted/S5-97985.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 173030 | 10 | 130 |
| S5 | 3 | specialist | [S5-33585](claude-code-hosted/S5-33585.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 174292 | 11 | 130 |
| S5 | 4 | before | [S5-86108](claude-code-hosted/S5-86108.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 17 | 182660 | 13 | 142 |
| S5 | 4 | after | [S5-31155](claude-code-hosted/S5-31155.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 17 · 17 | 168105 | 10 | 103 |
| S5 | 4 | specialist | [S5-87408](claude-code-hosted/S5-87408.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 169515 | 11 | 121 |
| S5 | 5 | before | [S5-71323](claude-code-hosted/S5-71323.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 182999 | 11 | 125 |
| S5 | 5 | after | [S5-16009](claude-code-hosted/S5-16009.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 182827 | 13 | 205 |
| S5 | 5 | specialist | [S5-84235](claude-code-hosted/S5-84235.txt) | 3,3,3,3,3,3 · 3,3,3,3,3,3 | 18 · 18 | 180829 | 14 | 152 |

## For the owner to decide

Nothing here changes a role. The evidence so far supports keeping the revised direct skills. It does not support an extra entry point for Oracle or Invoker in hosted Claude Code.

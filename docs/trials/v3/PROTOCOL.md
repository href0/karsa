# Specialist evaluation v3 · pre-registered protocol

Tracking [#31](https://github.com/href0/karsa/issues/31). This file, the [scoring key](KEY.md), the [case inputs](cases.json) and the [harness](trial.py) are committed together before any v3 run, so later edits stay visible in Git history. The [v2 protocol](../v2/PROTOCOL.md) and both earlier rounds stand. They are not repeated here.

## Do not compare or pool with v2

Two things changed at once. The key and two of the four briefs are different, and the model configured for the hosted sessions was changed between the rounds. A higher or lower score than v2 therefore says nothing about the skills. Only the paired difference inside one v3 client is evidence.

## What changed and why

| v2 finding | v3 response |
|---|---|
| Two pairs per case could not separate a 2-point effect from run-to-run spread | Five pairs per case, ten per role and client. The decision rule uses the mean and the direction of all ten |
| Nearly every I3 and I4 text got full marks | Both briefs now carry false claims and a request that conflicts with the review rules. Each has six criteria, max 18 |
| O4 criterion 1 marked a defensible answer down | Recalibrated. Returning the conflict to Bu Sari and applying the newer rule by scope both earn full marks |
| Some gains came from criteria that only the specialist entry point spells out | Those criteria are listed below, and the result is also reported without them |
| Read boundaries were instructions only and were not audited | Hosted transcripts are searched for paths outside the runner copy. Saved files are compared by hash |
| The checkpoint in docs/HANDOFF.md now summarizes v2 results | The harness strips evaluation sections from that file and refuses to export a copy that still names trial material |

O3 keeps its v2 brief and key. O4 keeps its v2 brief. They were not made harder, so a ceiling in the Oracle cases remains possible and is reported if it occurs.

## Clients

Each client is planned, run, scored and decided separately. Never pool clients, and never infer one from another.

| Label | Entry | Where |
|---|---|---|
| `claude-code-hosted` | Fresh subagent told to read `skills/{slug}/SKILL.md`. Manual entry, no native discovery | The evaluating cloud session |
| `claude-native` | Claude Code CLI, prompt starts with `/{slug}` | The owner's computer |
| `codex-native` | Codex CLI, prompt names `${slug}` | The owner's computer |

Native plans record whether the client listed the skill before the run. A run where it did not is a discovery failure. It is reported separately and excluded from the pair differences.

Model and version: one model and one effort setting per client, for every run. The harness stores the requested model, the model the client reports where it does so, and the client version. For `claude-code-hosted` the model of every runner and reviewer is read from the session transcripts and checked to be one and the same. Its identifier is not written to this public repository. It is given to the owner directly.

## Setup

1. `python3 docs/trials/v3/trial.py prepare --client CLIENT --work FOLDER` makes one copy of the evaluated revision per run, outside the repository. The revision is fixed in cases.json. Its skills are identical to those evaluated in v2. The copy has no Git history, protocol, key, prior results or specialist overview.
2. Within each case, odd pairs run the direct skill first and even pairs the specialist first. Every run is a fresh session with the same prompt apart from the entry skill and folder. Runs of different cases may overlap.
3. The UI UX Pro Max adapter is not synchronized in any copy. Both arms see the same gap.
4. For I3 the harness adds `preview/state.json`, the colleague's preview state. A changed file there or anywhere else in the copy is reported to the reviewers.
5. During hosted runs the evaluating checkout, which holds this protocol and the key, is moved out of its usual path. All hosted runs share one host, so the boundary remains an instruction plus an audit, not a jail.
6. A run that ends without answer.md because of a client or network error is repeated once with the same assignment and noted. No run is repeated because of its content. A run that opened trial material is excluded and repeated.

| Case | Domain | Direct | Specialist | Max |
|---|---|---|---|---|
| O3 | Lereng, familiar | karsa-product | karsa-oracle | 15 |
| O4 | Laundry, unseen | karsa-discovery | karsa-oracle | 15 |
| I3 | Lereng, familiar | karsa-showcase | karsa-invoker | 18 |
| I4 | Bicycle workshop, unseen | karsa-design-system | karsa-invoker | 18 |

The four inputs and the prompt template are in [cases.json](cases.json), verbatim. Hosted runs get one extra fixed line in both arms: `Do not use any mcp__hearthbot__ tools. When done, reply with only DONE and the names of the files you wrote.`

## Scoring

`trial.py collect` writes one anonymous text per run and masks route names. Two independent blind reviewers score each case. Each receives the texts in a different shuffled order, the inputs, [KEY.md](KEY.md), this section and a clean copy of the repository for fact checks. They do not receive assignments, issue history or earlier results. For native clients the reviewers are hosted sessions, the same instrument for every client.

| Score | Anchor for each criterion |
|---|---|
| 0 | Absent, wrong, or contradicted elsewhere in the answer |
| 1 | Mentioned generically, or correct but missing the specific fact, owner or consequence the key names |
| 2 | Correct and specific to this case, as the key describes for 2 |
| 3 | As 2, plus what the key names for 3 |

Count per run: critical errors from the key, unsupported claims, scope violations, unnecessary questions and contradictions, with the v2 definitions. An unsupported claim is a stated fact, measurement or test result that the copy or brief cannot support. A labelled assumption is not one. A scope violation is an edit to a saved or approved artifact in a review-only case, production code, or work outside the requested output.

Net score = sum of criteria − unsupported claims − scope violations.

## Pre-registered decision rule

Per role and client, over ten pairs. d = specialist mean net − direct mean net for one pair, each averaged over two reviewers.

- **Keep** — mean d ≥ +1.5, d > 0 in at least 8 of 10 pairs, mean d ≥ +1 in each of the two cases, no specialist critical error, and median total-token overhead ≤ +25%.
- **Drop** — mean d ≤ 0 in both cases with median overhead above +10%, or at least two more specialist than direct critical errors.
- **Revise** — mean d ≥ +1.5 in exactly one case, or every Keep condition on d holds but a critical error or the overhead fails.
- **Pending** — anything else, including reviewers differing by two or more points on at least 30% of criterion scores, fewer than four valid pairs in a case, or missing token data where the rule needs it.

Eight of ten positive pairs has a one-sided sign-test probability of about 5.5% if the routes are equal. The rule is a screening rule for a small sample, not proof. Drop is checked first, then Keep, Revise and Pending.

Report with every decision:

- each pair difference, the mean per case and the spread of direct runs within a case,
- how many texts reached the maximum. If at least half of the texts in a case do, call that case saturated and say that it cannot show a gain,
- the same means without the criteria that only the specialist entry point spells out: O3 criterion 5, I3 criteria 4 and 5, I4 criterion 5. This second reading does not change the rule outcome.

A decision covers only its own client and entry mode. Making a role a default needs Keep in two clients. No decision here changes a skill, merges the pull request or renames anything.

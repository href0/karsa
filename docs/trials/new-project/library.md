# Second cold trial, without the examples · 2026-12-25

[The first trial](README.md) opened files of two examples. This one could not. A new hosted Claude Code session received a copy of commit 7afcbb8 with the folder `examples/` removed, and was told to use neither the repository on GitHub nor earlier notes. The starter files already held the changes that followed from the first trial.

## Brief

> Perpustakaan kecil di kampung kami punya sekitar 400 buku dan satu penjaga yang bergantian. Sekarang pinjaman dicatat di buku tulis, sering lupa ditagih, dan warga datang jauh-jauh untuk buku yang ternyata sedang dipinjam. Kami mau warga bisa melihat buku yang tersedia dan memesannya dari HP, dan penjaga bisa mencatat pinjam dan kembali dengan cepat walau sinyalnya sering putus.

In short: a village library with about 400 books and a rotating keeper. Residents want to see and reserve books from a phone, and the keeper wants to record loans and returns quickly although the signal often drops.

## Result

7 requirements, 11 rules, 5 screens, 8 operations, 15 tests, a prototype and three work packages at one tagged revision, in under 20 minutes. The log records no help from anyone. From a clean clone the agent ran the trace check, the mock and the 14 cases on it, which are the first checks of backend and QA. These runs were not repeated for this page.

Two rules were not in the brief: which date counts for a record that is sent late, and that a late return must not close the loan of somebody else. The domain step and the conflict in the prototype brought them up.

## Where it got stuck

By cost, from its log. Corrections are a separate change unless noted.

| # | Finding |
|---|---|
| 1 | The format of `views.js` had to be learned from the code of the studio, because the starter showed one button |
| 2 | "Open it in a browser", without a word on what to do when there is none |
| 3 | `check` expects fixtures in the shape of the API, the studio guide recommends the shape in storage |
| 4 | The mock knows a role but not a person. "Only your own" needs one. The same for a header per step in the provider cases |
| 5 | A comma in a YAML description gives an error that does not mention YAML |
| 6 | Texts that disagree, and a starter prompt in AGENTS.md that `check` does not see |
| 7 | Design search returned patterns for marketing pages again. The guide had warned of it |
| 8 | Test and operation IDs are asked for before they exist, and the trace table has no way to write "not yet" |
| 9 | About 20,000 words in the toolkit, although the short path asks for a quarter of them |
| 10 | The main README leads to examples that this copy did not have |

It invented every number in the rules, the languages, the folders and the look. The starter asks for these choices, and each is marked as an assumption or as proposed. It also had to make up who edits the specification when no owner can be reached, a way to simulate a lost signal, and how a test names a person.

## The packages, read as a lane would

Each lane has a command to run first with its result, its files to read and own, tasks with evidence, stand-ins and a reset. Frontend owns `web/`, backend `server/`, and QA `qa/`, the tests, the trace table, the fixtures and the mock. No path stands in two rows. It answers what the [three lanes of the first trial](README.md#what-the-packages-lacked) had missed: inputs, reset, a lost answer, who the person is, where a report goes, who owns the trace table and what the joint scenario starts from.

Two small faults remain. ARCHITECTURE.md names a header `X-Demo-Member` that neither the mock nor the packages use. "Checks" refers to a last result below that is not there. `check` finds neither, because it does not judge content.

## What both trials show together

| Criterion of [#16](https://github.com/href0/karsa/issues/16) | Evidence |
|---|---|
| A recorded cold trial without the examples or this repository | This page |
| Templates per lane | [Handoff starter](../../../templates/HANDOFF.md), filled in here by an agent that had seen no example |
| Schema owner, escalation, merge order, notification | [Parallel delivery](../../WORKFLOW.md) |
| Three assignments without overlapping files | Carried out in [the first trial](README.md#runs) and merged without a conflict. Assigned here |
| Fresh agents for two lanes start from the same contract | The first trial, from clean clones |

## Not shown

- Nobody has built from the packages of this second project, so no lane has worked with the new starter files. The owner will try Karsa with other models and agents.
- The agent had general notes about Karsa in its context, such as the names of skills and that a short path exists. It listed where they may have helped.
- Canvas and prototype were never seen in a browser. No Codex, no person, no macOS or Windows.
- Eight decisions wait for an owner: the loan period, how long a reservation holds, the limits per person, late records and how people sign in among them.

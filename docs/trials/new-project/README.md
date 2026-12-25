# Cold trial of a new project · 2026-12-25

Does Karsa take a short brief in a new domain to work packages that others can start from? Asked by [#16](https://github.com/href0/karsa/issues/16). One run at dc50254 with hosted Claude Code sessions on Linux. It shows that the way worked once. It measures no quality and no saving.

The project itself is not in this repository, so it does not become another example. It is kept for [#15](https://github.com/href0/karsa/issues/15) and [#17](https://github.com/href0/karsa/issues/17).

## Brief

Written for the trial, and all that the first agent received about the product:

> Kami mengelola beberapa rumah kos. Penghuni sering melapor kerusakan lewat chat dan laporannya hilang. Kami ingin aplikasi sederhana: penghuni melapor kerusakan dengan foto, pengelola memilih teknisi, teknisi mengerjakan, lalu penghuni memastikan sudah beres. Perbaikan mahal harus disetujui pemilik kos dulu.

In short: tenants of several boarding houses report damage with a photo, a manager picks a technician, the technician repairs, the tenant confirms. The owner approves expensive repairs first.

## Runs

| Run | Received | Result |
|---|---|---|
| Brief to packages | The brief, Karsa's repository and the list of outputs that Karsa promises | 6 requirements, 9 rules, 6 screens, a contract, 14 tests, a prototype and three packages from one tagged revision, in about 15 minutes. Ten open decisions |
| Backend | The project folder and its own package | First code after about 2.5 minutes. The service passes all 14 shared cases. The race test fails without the version check |
| Frontend | The project folder and its own package | First code after about 3 minutes. Six screens. The joint scenario passes on the mock with a script, not in a browser, so the exit condition of the package is **not met** |
| QA and integration | Both lanes | Running when this page was written |

**Interventions:** none. Nobody answered a question. The two lanes started from their own clone of the same revision, in sessions without the earlier conversation. Backend changed `api/` and frontend changed `web/`. The checks of the project passed in both clones before the first line of code. No file was touched by both and none outside the owned paths.

**Not as clean as asked.** The first agent worked with the repository at hand and opened files of Raka and Rantang to learn the layout of a mock and of `views.js`, because no starter file showed it. It also knew from its surroundings that they were examples. All agents had general notes about Karsa in their context.

## Where it got stuck

The first agent's twelve points, worst first, with what happens to them.

| # | Finding | Follow-up |
|---|---|---|
| 1 | The contract check accepts a photo upload that the typed client and the provider tests refuse | Separate change |
| 2 | The mock is written by hand twice, without a starter | Separate change |
| 3 | A work package was one table row. Nobody asked for languages, storage and folders | Changed with this page: [handoff starter](../../../templates/HANDOFF.md), [parallel delivery](../../WORKFLOW.md), planning and architecture skills |
| 4 | `check` said that everything was in order with an empty handoff and a broken fixture | Changed with this page: [what check reads and what it does not](../../CLI.md#exit-codes) |
| 5 | The provider tests expect records that exist from the start | Separate change |
| 6 | Parts of the prototype interface were not written down | Separate change |
| 7 | Installing packages fails on a folder without symbolic links | Separate change |
| 8 | No place for a flow across screens with its acceptance criteria | Changed with this page: Flows in [the design starter](../../../templates/DESIGN.md) |
| 9 | `tokens.json` does not reach the product | Separate change |
| 10 | Design search returned marketing patterns for a work tool | Separate change |
| 11 | About 15,600 words to read before starting | Separate change |
| 12 | Leftovers of examples in instructions, mixed languages, no word on `git init` | Separate change |

## What the packages lacked

Reported by the two lanes. Both could start and finish without asking, by assuming.

| Missing | What the lane did | Now asked for by |
|---|---|---|
| Inputs: rules, fixtures, mock and tool guides were not listed | Read the whole project | Inputs name every file |
| A duty in ARCHITECTURE.md, removing the location from photos, was no task and contradicted the contract | Followed the contract. The location is still in the photo | A step of the planning skill |
| How to reset the records, lose an answer and test without a browser | Read the mock, wrote a script | "To test" in the frontend section |
| Where role and name of the signed-in person come from. No operation returns them | A fixed list in the web code | Stand-ins in the frontend section |
| Where a report goes, and who updates the evidence in the specification | A note outside the project | A line above the lanes |

## Open

- The changed starter files have not been used by a fresh agent. #15 and #17 are the next occasion.
- Canvas, prototype and web were never seen in a browser. No Codex, no person, no macOS or Windows.
- Ten decisions of the product wait for an owner who does not exist: from which amount a repair is expensive, who estimates it, what happens when the cost turns out higher or the tenant never confirms, how many photos and how large, who sees the cost, closing without a repair, how long data is kept, notifications, and the account system.

# Change 2 · A report can be closed without a repair

Contract 0.1.0 → 0.2.0. This is the rehearsal that [#15](https://github.com/href0/karsa/issues/15) asks for: one changed rule, taken from the brief to the review with Karsa's own rules and tools. **The decision is simulated.** Nobody owns this product. One session played the owner and all lanes on 25 December 2026, so this tests the way and the tools, not whether separate lanes would understand each other.

## Request

> Kalau pemilik menolak biayanya dan tidak ada pilihan lain, laporan itu menggantung selamanya. Pengelola harus bisa menutupnya dengan alasan, dan penghuni harus tahu kenapa.

In short: when the owner refuses the cost and there is no other way, the report hangs forever. The manager must be able to close it with a reason that the tenant can read. It answers OQ-07 in [PRD.md](../../spec/PRD.md#open-decisions).

![Kos Beres prototype after the change: the tenant Rani reads why the report was closed, the manager Sari sees the same report as not repaired, and the owner Wati sees the refusal](closed.jpg)

The scenario was played in hosted Chromium at 1440 × 900 px, from commit 5a0a819. It uses the mock in the page.

## Impact

| Kind | Changed | Unchanged on purpose |
|---|---|---|
| Outcome | A report ends in two ways, no longer only when the tenant says that it is fixed | |
| Requirements | REQ-07 is new | REQ-01 to REQ-06 |
| Rules | BR-10 is new. BR-07 now speaks of “fixed” and no longer of “closed” | BR-05: a new choice after a refusal starts over |
| Permissions | The manager may close, only while the owner's refusal stands | The manager still can't say that a repair is fixed |
| States | `DECLINED`, only from `ASSIGNED` with `REJECTED`. It is final. `approval` stays `REJECTED` | Both lifecycles stay separate |
| Invariants | INV-05 is new, INV-01 allows the new pair | INV-02 to INV-04 |
| Screens | SCR-03 closes with a reason. SCR-02 and SCR-06 show it. All roles read a new status, so SCR-04 and SCR-05 too | SCR-01 |
| Operations | `declineRepair` is new. All eight operations that answer with a report can return the new state. `listReports` puts closed reports last | `getReportPhoto`, `listTechnicians` |
| Tests | TC-22, TC-23 and TC-24 are new. TC-20 has a fifth report | The other 20 cases |

## Payloads

The same report before and after, shortened:

| Field | 0.1.0 | 0.2.0 |
|---|---|---|
| `work` | `REPORTED`, `ASSIGNED`, `IN_PROGRESS`, `DONE`, `CONFIRMED` | The same and `DECLINED` |
| `decline_reason` | Not there | Always there. null unless `work` is `DECLINED` |
| `version` | 3 while the refusal stands | 4 after closing |

```json
POST /reports/101/decline   {"version": 3, "reason": "Lemari diganti saat kontrak baru"}
200   {"id": 101, "work": "DECLINED", "approval": "REJECTED", "reject_reason": "Terlalu mahal", "decline_reason": "Lemari diganti saat kontrak baru", "version": 4, …}
409   {"code": "INVALID_STATE"}   the owner has not refused, or the report is closed already
```

## Expected failures

What the checks said while only a part was changed. `node examples/kos-beres/changes/2-close-without-repair/check.mjs` repeats the rows marked with ●, from [the contract accepted before](openapi.0.1.0.yaml).

| Situation | What noticed it |
|---|---|
| ● New state, version still 0.1.0 | Contract check: nine breaking changes, all `enum` on `work`, and “needs a higher minor version”. The repeated check compares the versions, not the refused number |
| ● The old contract on its own | Still valid |
| Rules and contract changed, links not | Trace check: four problems. Canvas: six, among them a state in DESIGN.md that no screen draws |
| Old mock, new cases | 21 of 21 fail on the missing `decline_reason` |
| New mock, old cases | 17 of 21 pass. TC-01, TC-02, TC-15 and TC-21 fail, because the old schema allows no further field |
| ● Old client, new server, no closed report | Works |
| ● Old client, new server, one closed report in the list | **The whole list is refused.** The screen says “Belum bisa dimuat. Periksa sinyal”, for the tenant and the manager. The lists of others are fine |
| ● New client, old server | Every answer with a report is refused |
| Closing allowed before the refusal, in a damaged mock | TC-23 |
| Rule text changed and nothing else | **Nothing.** The trace check compares IDs |
| Photo without its location, as text in the contract | **Nothing.** `compare` says that only text differs. See the decision log |

## Order of delivery

Neither side can go first without care, because each old side stops at something new.

1. **Service with 0.2.0.** It migrates its data. Old web pages keep working, because they have no button to close a report.
2. **Web with 0.2.0**, for everybody at once.
3. **Before the first report is closed**, pages that were open have to be loaded again. Otherwise a tenant with an old page loses the whole list until then. The product has no way to force this, and its service has no way to hold the closing of a report back until then. A real product needs one. It is an open point, not solved here.

## Migration and rollback

| Step | What happens |
|---|---|
| Forward | `api/server.py` finds a file of version 1 and copies the table `report` into one that knows `DECLINED`, in one transaction. SQLite can't change a CHECK in place. Reports, photos and the last ID stay the same |
| Old service on new data | It refuses to start and changes nothing |
| Back | Stop the service. `python3 api/server.py --db <file> --back`. Then start the old service and the old web |
| What is lost on the way back | Nothing before the first closed report. After it, closed reports wait for the manager again, with a new version. Their reasons move to the table `declined_note`, which no program reads. Going forward again does not close them |

`api/test_server.py` runs forward, back and forward again and compares every row. The way back was also tried with the old service itself.

## Decision log

| Decision | Reason | Left out |
|---|---|---|
| Close only after the owner's refusal | It is the case in OQ-07, and it hides no report that nobody has looked at | Closing at any time, for duplicates or mistakes. That is another rule |
| The manager closes, not the owner | The manager knows whether there is another technician or price | Closing by itself when the owner refuses. BR-05 would lose its second try |
| A new value of `work` | The report is finished, and `work` is where every screen looks for that | A flag beside `ASSIGNED`. Old clients would keep working, but show a closed report as open |
| `decline_reason` always present | The contract rules prefer a required field that may be null | An optional field. New clients would then work with the old server, and the order would be easier |
| A new rule instead of a longer BR-07 | An ID keeps its meaning | – |
| The location in photos is not this case | It was found first, and the owner has to decide it. But it changes no field and no state, so it can't show a breaking change by structure. It is now OQ-11 | Deciding it in passing |

## What it showed about Karsa

| Observation | What follows |
|---|---|
| `impact` on the open decision said “none linked”, although its entry names BR-05 and BR-07 | It now lists the IDs that the entry names |
| `impact BR-07` named one screen and three operations. The new state reached five screens and eight operations | States and fields have no ID. The trace rules now send the reader from the list of `compare` to `impact` for each operation |
| [Parallel delivery](../../../../docs/WORKFLOW.md) said that frontend and backend follow in any order. That is true for merging and false for delivery | [Deliver a breaking version](../../../../docs/CONTRACTS.md#deliver-a-breaking-version) is new. `compare` in both directions gives the order, without a new tool |
| Between accepting the contract and the last lane, the shared cases and the client check fail on main | Not solved. The lanes of this change belong into one pull request, or main is red in between |
| The typed client refuses a list for one unknown value | Kept. It is its rule, but the delivery has to know it |
| Changed meaning without a changed ID or schema passes every check | Known and documented. Only a reviewer finds it |

## Not proven

- Separate agents or people as lanes.
- The web app in a browser. Its new screen ran in a script, like the others.
- A migration of a large or damaged file, and a service that several processes use during it.
- A second breaking change on top of this one.

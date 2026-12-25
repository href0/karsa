# Kos Beres · a project that Karsa carried from a brief

[Studio](blueprint/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Architecture](spec/ARCHITECTURE.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

Tenants of several boarding houses report damage with a photo. A manager picks a technician and estimates the cost, the owner of the house approves expensive repairs first, and only the tenant says that it is fixed. Interface and specification are in Indonesian.

![Kos Beres prototype with the phones of a tenant, a manager, an owner and a technician, and a scenario on the right](preview.jpg)

## How it was made

This is the result of [the first trial of Karsa on a new project](../../docs/trials/new-project/README.md) on 25 December 2026, not a hand-made showcase. It is kept as it came out, with its faults. Since then one rule was changed on purpose, as [a rehearsal of a breaking change](changes/2-close-without-repair/README.md).

1. An agent received a brief of five sentences and Karsa. It wrote the specification, the mock, the prototype and three work packages.
2. A backend, a frontend and a QA agent worked from those packages alone. Each saw only the project folder.
3. QA merged both branches and compared mock and service.

What to know before you judge it:

- **Nobody owns this product.** People, houses and amounts are invented. No manager or owner answered a question, so the decisions in [PRD.md](spec/PRD.md#open-decisions) stand on assumptions of the agent, and the one behind revision 2 is simulated.
- **The first agent opened two files of other examples**, Raka's mock and Rantang's `views.js`, to learn their layout. It was not a clean trial.
- **Known fault:** the service returns a photo with the location that a phone wrote into it. The architecture asked to remove it and the contract promised the photo as sent. It is now an open decision, OQ-11.
- **Browser:** canvas and prototype were opened later in hosted Chromium. The web app in `web/` was **never seen in a browser**. Its screens only ran in a script, without layout, focus or a real photo.

For this folder the links to the toolkit were changed, the setup files of the agents were left out, and the prototype starts with the changed estimate. This page and `check.mjs` are new. Everything else that differs from the trial belongs to revision 2.

## What it looks like

**An approval that no longer fits.** Wati pressed **Setujui Rp750.000** after Sari had raised the estimate. The mock answers 409, and Wati reads the new amount before deciding again.

![Kos Beres prototype with four phones. The owner reads that the report has just changed and that the estimate is Rp900.000 now](pictures/changed-estimate.webp)

**One repair, four people.**

| 1. Rani reports | 2. Sari picks a technician | 3. Wati decides |
|---|---|---|
| ![Tenant phone with a photo of a dripping tap and the text of the report](pictures/report.webp) | ![Manager phone with two technicians, Anton chosen, and an estimate of Rp750.000](pictures/technician.webp) | ![Owner phone with the report, the estimate of Rp750.000 and buttons to approve or refuse](pictures/cost.webp) |
| A photo and one sentence. | Above Rp500.000 the owner has to agree. | Refusing needs a reason. |

| 4. Anton repairs | 5. Rani confirms | The answer got lost |
|---|---|---|
| ![Technician phone with the report and a field for what was done](pictures/work.webp) | ![Tenant phone that asks whether the repair is good](pictures/confirm.webp) | ![Tenant phone that says that no answer came and offers to send the report again](pictures/lost.webp) |
| Anton says what was done. | Only the tenant can say that it is fixed. | Sending again does not make a second report. |

| Sari's list | Dark theme |
|---|---|
| ![Manager phone with three reports, two of them waiting for a technician](pictures/list.webp) | ![The list of the manager in the dark theme](pictures/list-dark.webp) |
| What waits for Sari stands on top. The third drawing is wrong: it shows the tap for a cupboard door. | Same tokens, second theme. |

**All screens on the canvas,** as the agent placed them.

![Kos Beres studio with nine phone screens on the canvas and arrows between them](pictures/canvas.webp)

The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples/kos-beres). They show revision 1 with invented people, houses and amounts and do not change when the example does. Select one to see it in full size.

## Try it

Open `blueprint/index.html` from disk and switch to **Prototipe**. No installation or network access is needed.

1. **Perkiraan berubah saat pemilik memutuskan.** Wati is about to approve Rp750.000 while Sari raises it to Rp900.000. The old approval is refused with `STALE_VERSION`, and Wati decides again on the new amount.
2. **Perbaikan mahal sampai beres.** The whole way through all four phones.
3. **Ditutup tanpa perbaikan.** Wati refuses the cost, Sari closes the report with a reason, and Rani reads it. This is revision 2.
4. **Laporan dengan jawaban hilang.** Lose the answer, send again, and find one report.

## Run it over HTTP

From this folder, each server in its own terminal. Both listen on this computer only and accept invented people.

```sh
python3 spec/mock.py                                              # mock on port 4010
python3 api/server.py --port 4011 --db /tmp/kos.db --test         # service with SQLite on port 4011
node ../../tools/client/serve.mjs web --api http://127.0.0.1:4011 # web app in front of the service
```

`--test` allows a reset that deletes all records of that file. Without it nobody can sign in, because the account system is an open decision.

## Check it

Once per clone, from the repository root: `npm ci --prefix tools/contract --ignore-scripts`. Then

```sh
node examples/kos-beres/check.mjs
```

It checks the canvas and the client against the specification, runs 24 cases, seven journeys and the size limits on mock and service, looks for four damaged mocks, repeats what the contract change breaks, runs the service's own tests, and plays five scenarios through the screens of the web app. `python3 scripts/check.py` runs it as well.

## Files

| Path | Holds | Made by |
|---|---|---|
| `spec/` | Specification, contract, mock, shared cases | First agent, cases and journeys extended by QA |
| `blueprint/` | Canvas and prototype. `data.js` is generated | First agent |
| `api/` | Service in Python with SQLite, and its tests | Backend agent |
| `web/` | Web app without a build step. `client/api.js` is generated | Frontend agent |
| `tests/` | One command for cases, limits, journeys and damaged mocks | QA agent |
| `changes/` | The impact report of revision 2, and the contract before it | The rehearsal, which also changed the other folders |

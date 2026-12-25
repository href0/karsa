# Team expenses · a denied self-approval

[Studio](blueprint/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Architecture](spec/ARCHITECTURE.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

People in an invented team claim back what they paid. A manager approves or rejects each claim, but never their own. The example shows a rule about permissions, a final decision and a safe repeat, outside retail. It runs on the shared [studio](../../studio/README.md).

| Action | Member | Manager |
|---|---|---|
| Read claims | Their own | The team's |
| Approve or reject a waiting claim | No | Yes, except their own |

## What it looks like

**The prototype, with both phones.** Ari claims, Lia decides. Lia's own claim stands apart, for another manager.

![Team expenses prototype with a claimant's phone that lists three claims, a manager's phone with two claims to decide and the scenario on the right](pictures/prototype.webp)

**From claim to decision.**

| 1. Ari's claims | 2. Lia decides | 3. Reject with a reason |
|---|---|---|
| ![Phone of Ari with one waiting, one rejected and one approved claim](pictures/claims.webp) | ![Phone of Lia with a train ticket of Rp325.000 and buttons to approve or reject](pictures/claim.webp) | ![Phone of Lia with the field for the reason of a rejection](pictures/reason.webp) |
| A rejection always says why. | The button names the amount. | Nadia will read this sentence. |

**When it is refused or uncertain.**

| Your own claim | Someone was faster | The answer got lost |
|---|---|---|
| ![Phone of Lia that says that nobody can decide their own claim](pictures/own.webp) | ![Phone of Lia that says that Bayu rejected the claim first](pictures/decided-first.webp) | ![Phone of Lia that says that no answer came and offers to send the approval again](pictures/lost.webp) |
| The screen offers no button, and the server refuses a request that goes around it. | The first stored decision is final. | Sending again counts once. |

**All screens on the canvas,** with two of them in the dark theme.

![Team expenses studio with eight phone screens on the canvas and arrows between them](pictures/canvas.webp)

The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples/expenses). They show invented people and amounts and do not change when the example does. Select one to see it in full size.

## Try it

Open [the prototype](blueprint/index.html) from disk or from the [gallery](../README.md), inside a full checkout. No installation or network access is needed. Switch to **Prototype**.

1. **A manager's own claim.** Lia is a manager. The screen shows no button on Lia's own claim. Press **Send it past the screen**: the server refuses with `SELF_APPROVAL` and the claim still waits. Sign in as Bayu and approve it.
2. **A rejection with a reason.** Reject Nadia's claim. The reason is required, and Nadia reads it after reloading the list.
3. **The answer gets lost.** Approve Ari's claim. The phone says that the result is unknown. Send it again: one approval is stored, with the time of the first request.
4. **Two managers, one claim.** Let Bayu reject the claim that Lia is reading. Lia's approval is refused, and Lia sees Bayu's decision.

**Restart scenario** or a reload brings back the five claims.

## Size

17 files with about 900 lines, without the generated `data.js`. Rantang has 15 files and about 540 lines. The specification covers one list and one decision.

Left out on purpose: writing a claim, receipts, paying out, categories, budgets, reports, a service, a mock over HTTP and a typed client. [Raka](../raka-pos/README.md) shows the last three.

## What is simulated

- People and roles are chosen in the side panel. There is no sign-in.
- One mock in the page handles one request at a time. “At once” is a chosen order.
- The clock moves on by one minute with every decision.
- There is no server, no HTTP and no stored data. Nothing is paid out.

## Files

| Path | Holds |
|---|---|
| [spec/](spec/PRD.md) | The specification, started with [the command line](../../docs/CLI.md) and filled in |
| [blueprint/views.js](blueprint/views.js), [product.css](blueprint/product.css) | Six components, six screens, two phones and four scenarios |
| [blueprint/mock.js](blueprint/mock.js) | Five claims, the rules and the seven tests |
| [check.mjs](check.mjs) | Runs the tests, compares contract and mock, and walks every scenario to its last step |

`blueprint/data.js` is generated. After an edit in `spec/`, build and check:

```sh
node studio/build.mjs examples/expenses
node examples/expenses/check.mjs
```

## Verification on 25 December 2026

| Check | Result |
|---|---|
| `node examples/expenses/check.mjs` | 7 tests, 4 scenarios, 9 contract answers and 24 linked IDs passed |
| Eleven rules broken in the mock on purpose, one at a time | Ten were noticed. A field that the contract does not know got through, so TC-06 now sends one, and all eleven are noticed |
| [Interaction regression](../../scripts/studio_regression.html) in hosted Chromium, frames of 360, 390, 768, 1440 and 720 × 450 px | 470 of 470 checks passed when run alone. In a longer run with Lereng and Rantang, 4 of 1375 failed because the browser window lost the keyboard |
| Both themes at 1440 px, by eye | Text, states and focus marks are readable |
| A rejection with real Tab, Enter and letter keys in the dark theme | Focus went from the claim to the reason and on to the decision. The reason came out backwards. That is fixed, and the regression now types letter by letter |

**Still open:** overlapping requests against a service, HTTP, a real touch screen, screen readers, Safari and Firefox.

## Where the toolkit did not fit

The project was set up in an empty folder with `node karsa/cli init`, filled in there and then moved here. The templates for requirements, rules, architecture, design, contract and tests needed no change.

| Gap | Now |
|---|---|
| The Fixture column of the trace table accepted only files inside `spec/`. A project on the studio keeps its records in `blueprint/mock.js`, so Rantang and Lereng leave the column out | The [trace check](../../docs/TRACEABILITY.md) accepts files of `blueprint/` beside `spec/` |
| The starter pack named a home for a mock over HTTP, but none for the mock of a prototype | [Its table](../../templates/README.md) names `blueprint/mock.js` |
| Cancel stood below the panel with the reason, not inside it. Closing the panel then moved focus to the title instead of the button that had opened it | [The studio page](../../studio/README.md#keyboard-focus-and-messages) says that the buttons of a panel belong inside it |
| A reason typed with a real keyboard came out backwards. The studio put the caret back in one-line fields only, and no earlier example had a longer field | `studio/studio.js` keeps the caret and the scroll position in every text field |
| A project on the studio cannot run its tests over HTTP without writing the mock a second time | `node studio/mock.mjs` serves the mock of the page over HTTP, see [one mock](../../studio/README.md#one-mock-in-the-page-and-over-http) |

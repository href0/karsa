# Lereng · target blueprint

[Studio](studio/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

Lereng is a fictional shop that rents mountain gear. The blueprint shows what a finished run of this toolkit should produce before anyone writes application code: one canvas that holds the brief, rules, tokens, components, screens, API contract, tests and work packages. The owner approved it on 25 December 2026 as [the target result](../../docs/DECISIONS.md).

It was written by hand while following the skills. The canvas, inspector and prototype stage come from the shared [studio](../../studio/README.md), which was split out of this page. Everything about gear rental stays here. The interface and specification are in Indonesian, the working language of the product.

## What it looks like

**The race for the last tent, played in the prototype.** The counter stores the tent for Galih. Laras presses **Pesan sekarang** too late and is refused, moves to 28 December and gets a ticket. The yellow spot marks the button that is pressed next and was added to the pictures.

![Animation of the Lereng prototype in five steps: the counter saves the last tent, the renter orders, reads that the tent is gone, takes other dates and receives a pickup ticket](pictures/race.gif)

**The renter, on a phone.**

| 1. Choose | 2. Check | 3. Pick up |
|---|---|---|
| ![Renter phone with a calendar, 26 to 28 December chosen, and six kinds of gear with the number that is left](pictures/choose.webp) | ![Renter phone with the dates, three kinds of gear, rent, deposit and the total of Rp520.000](pictures/check.webp) | ![Renter phone with an orange pickup ticket, code L-0408, dates, gear and the cash to bring](pictures/ticket.webp) |
| Dates first. The list then counts what is free on those nights. | Rent and deposit stay apart. Money is paid at the counter. | The ticket holds the code and the cash to bring. |

**When it goes wrong, and at night.**

| Someone was faster | The answer got lost | Dark theme |
|---|---|---|
| ![Renter phone that says the tent is gone for these dates and offers three ways to go on](pictures/refused.webp) | ![Renter phone with a warning that no answer came and a button to try again](pictures/lost.webp) | ![The choose screen of the renter in the dark theme](pictures/choose-dark.webp) |
| Nothing was stored or charged. Three ways out keep the rest of the order. | Trying again with the same key cannot book twice. | Same tokens, second theme. |

**The counter, on a desktop.** Each row is one real tent or bag. Dimas is one day late.

![Rental board with two weeks, sixteen units in rows and coloured bars for each booking](pictures/board.webp)

**A new rental.** The dashed bars show which units Galih gets before anything is stored.

![Rental board with the form for a new rental on the right and two dashed bars for the units it would take](pictures/new-rental.webp)

**Handing over.** Rini ticks each unit. The money is already in.

![Handover screen with three units to check and the money received](pictures/handover.webp)

**A deduction that staff may not make.** Up to Rp100.000 Rini decides alone. For Rp150.000 the owner has to sign in, and the deposit stays untouched until then.

![Return screen with a damage deduction of Rp150.000 that is refused and two ways to go on](pictures/denied.webp)

**The board in the dark theme.**

![The rental board in the dark theme](pictures/board-dark.webp)

**The same screens on the canvas.** Rules, tokens, contract and tests stand on the same canvas, one click away on the left.

![Lereng studio with the six counter screens on the canvas, arrows between them and the list of all sections on the left](pictures/canvas.webp)

The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples/lereng). They show invented people and bookings and do not change when the example does. Select one to see it in full size.

## Try it

Open `studio/index.html` from disk or from the [local gallery](../README.md), inside a full checkout. No installation or network access is needed.

1. Select a booking bar on the first screen. Change `action.primary` in the inspector and watch every screen follow. **Urungkan** restores it.
2. Search for `BR-03` and open it. Only the screens, operations, tests and components that depend on the rule stay visible.
3. Switch to **Prototipe** and play **Rebutan tenda terakhir**. The counter books the last tent first, so the phone receives a 409 and offers new dates.
4. Play **Potongan perlu pemilik**. A clerk cannot charge Rp150.000 for damage. The deposit stays unchanged until the owner signs in.

5. Open **Komponen** in the contents list. The twelve components stand in four families. Select one and press **Coba**: type a low amount into `CMP-02`, or press the button of `CMP-01` and watch it wait. **Ulangi dari awal** brings the example back. The prototype keeps its own data.

**Ulangi skenario** resets the prototype. Reloading the page resets everything.

## Scope

| Included | Left out |
|---|---|
| Availability, booking, payment, handover, return and deposit | Online payment, delivery, several branches, seasonal prices |
| Nine screens, two of them for recovery | Password reset, account management, tablet layouts |
| Seven operations in OpenAPI 3.0.3 | A deployed service or stored customer data |

The key rule is that gear and money have separate states. Returned gear never settles a deposit by itself.

## One source

Screens, prototype, contract examples, tests and the files in `spec/` read the same data in `studio/data.js` and the same mock in `studio/mock.js`. Edit those files, then refresh the specification. `studio/project.js` hands the result to the shared studio. A new project works the other way around: it writes the files and [the studio reads them](../../studio/README.md#fill-it-for-a-new-project).

```sh
node examples/lereng/check.mjs --write
node examples/lereng/check.mjs
```

The check runs the eleven acceptance tests, resolves every linked ID, checks that each scenario can start, looks for double-booked units, measures contrast in both themes and compares `spec/` with the generated text. `python3 scripts/check.py` runs it as well.

## What is simulated

Roles are chosen in the side panel and carry no security. The mock keeps state in the page, runs one request at a time and never uses HTTP. Names, prices and dates are synthetic. The business day is fixed at 25 December 2026 until you advance it.

## Verification on 25 December 2026

| Check | Result |
|---|---|
| Acceptance tests against the in-page mock | 11 of 11 passed |
| `@redocly/cli` 1 with the minimal ruleset | Contract is valid |
| 17 example responses against the schemas with Ajv | All matched |
| Four scenarios, canvas, inspector and keyboard-only checkout in Chromium 159 | Passed |
| Widths of 360, 400, 700, 1024, 1280 and 1920 px | No horizontal overflow |
| [Interaction regression](../../scripts/studio_regression.html) in hosted Chromium, frames of 360, 390, 768, 1440 and 720 × 450 px | Passed, with Rantang 905 of 905 checks |

Touch was tried with one rental scenario on a real phone, device and browser not known. Still open: screen readers, Safari and Firefox, two truly concurrent bookings and real authentication. Three product questions wait for an owner in the [requirements](spec/PRD.md).

The table describes the page before the shared studio was split out. After the split, every canvas, inspector and prototype state was compared with that version and the markup did not change in any way a reader can see.

The product's fonts and icons keep their own licenses in [studio/fonts](studio/fonts/) and [icons-license.txt](studio/icons-license.txt). The studio's own are in [the shared folder](../../studio/README.md#license).

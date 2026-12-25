# Clinic booking · worked specification

[Study](index.html) · [Product](PRD.md) · [Domain](DOMAIN.md) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Contract](openapi.yaml) · [Tests](TESTS.md) · [Trace table](TRACEABILITY.md)

An invented clinic in Makassar offers times with a few seats each. Two visitors want the last one. The example shows that the [starter pack](../../templates/README.md) also works for a schedule, without products, prices or payments.

It holds no medical records and takes no real appointments. No field asks for a reason, a symptom or any other health information. All people, times and rules are invented.

## What it looks like

**Two people ask for the last seat at 09:30.** Ayu gets it. Bima reads that nothing was booked and gets the nearest open times. The front desk shows what is stored.

![Clinic booking page with a confirmation for Ayu, a refusal with three other times for Bima and the bookings at the front desk](pictures/last-seat.webp)

**Bima goes on.**

| 1. Refused | 2. Booked |
|---|---|
| ![Bima's phone: the last seat was just taken, three open times are offered](pictures/refused.webp) | ![Bima's phone: booked at 09:45 in room B](pictures/second-choice.webp) |
| Three open times, the nearest first. | One tap on 09:45, then **Book this time**. |

**The answer to Ayu got lost.**

| 1. Not sure | 2. Checked |
|---|---|
| ![Ayu's phone: it is not known whether the booking was saved, with a button to check](pictures/lost.webp) | ![Ayu's phone: the clinic holds this booking](pictures/checked.webp) |
| The page does not guess. It asks Ayu to check. | The clinic holds the booking. Nothing was booked twice. |

The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples/clinic-booking). They show invented people and times and do not change when the example does. Select one to see it in full size.

## Reproduce the conflict

Open `index.html` from disk or from the [gallery](../README.md). It needs no network and no installation. Keep the `examples` folder together, because the page loads its font from the Raka studio.

1. Press **Send both requests for 09:30**. Ayu holds the seat. Bima reads that the last seat was just taken and that nothing was booked.
2. On Bima's phone press **09:45 · Room B**, then **Book this time**. Bima holds 09:45. The front desk shows both bookings.
3. Press **Reset**, set **Reaches the clinic first** to Bima and send again. Now Bima wins and Ayu chooses.
4. Press **Reset**, tick **Lose the next answer to a phone** and press **Book this time** for Ayu. Ayu does not know the result. **Check my bookings** shows that the seat is held.
5. At the front desk press **+** as Receptionist. The server refuses. Switch to Manager and it works.

Ayu's phone is set to Jakarta. It shows 09:30 WITA with 08:30 WIB beside it.

## Files

| File | Holds |
|---|---|
| [fixtures.js](fixtures.js) | The invented clinic day |
| [mock.js](mock.js) | The rules, as one in-page server |
| [client.js](client.js) | Time display, nearest open times and refusal texts |
| [check.mjs](check.mjs) | Ten acceptance tests, contract examples against real answers, IDs, texts and contrast |

```sh
node examples/clinic-booking/check.mjs
```

`python3 scripts/check.py` runs it as well.

## What is simulated

The page and the tests share one mock, as [ADR-008](../../docs/DECISIONS.md) allows. It runs one request at a time, so "at once" means a chosen order. There is no HTTP, sign-in or stored data. The [architecture](ARCHITECTURE.md#proposed-storage) describes a real race and a trial on a database.

## Verification on 25 December 2026

| Check | Result |
|---|---|
| `node examples/clinic-booking/check.mjs` | 10 tests, 29 contract examples and 12 contrast pairs passed |
| Thirteen rules broken in the mock on purpose, one at a time | All noticed by a test |
| Contract examples against their schemas with Python jsonschema 4.26 | 32 valid, including parameters. Three wrong values refused |
| Storage design on PostgreSQL 16.16 with parallel connections | One winner out of twenty. See [the trial](ARCHITECTURE.md#proposed-storage) |
| Study in a hosted Chromium at 1440 and 500 px wide | Both winners, the offered alternative, a lost answer, a refused seat change and a late cancellation behaved as described. No sideways scrolling |
| Bima holds 10:00 and then loses 09:30, in the same browser at 1440 px | Only 07:00 is offered. 09:45 is open, but it would overlap |
| Focus in the same browser | It moves to the refusal. Tab and Enter choose 09:45 and lead to Book this time |
| [Gallery regression](../../scripts/gallery_regression.html) at 360, 768 and 1440 px | No sideways scrolling. At 360 px the page was 33 px too wide before #20 |

**Still open:** requests at the same moment against a service, HTTP behavior, the manager's seat change in a browser, 200% zoom, screen readers, touch devices, Safari and Firefox.

## Where the starter pack did not fit

The files were filled from a clean copy of `templates/` for #9. Eight places needed a change of form. Each was then compared with [Raka](../raka-pos/README.md) and [Lereng](../lereng/README.md), and the templates changed. None of the eight is open.

| Gap | Also seen in | Template now |
|---|---|---|
| Error mapping did not say which command runs a check | Lereng checks the amount before the state in one command and after it in another | A Command column. One sentence replaces the Stored state column, because no refusal in the three examples changes stored data |
| Time and calendar was one sentence | Raka and Lereng count days in Asia/Jakarta | Five questions, and a table with one moment in several zones |
| Critical path had no row for the person who came second | Raka, where two people could both take cash for one order | A row for that person's answer, and recovery split into refused and no response |
| A test had one actor and one action | Lereng, last tent | Several actors and an order in a test block, and a table for short tests |
| Component IDs had no home without an earlier interface | Lereng added the same section | A Components section in DESIGN.md |
| One record scope per row, although it differs by role | Not in Raka. Lereng has a money limit per role | One sentence: write "own only" in the cell. The role matrix here became shorter |
| No place for a state that changes with time alone | Overdue in Lereng and Raka | One sentence: put its formula in the data dictionary |
| Last accepted and first refused did not fit a visibility rule | Lereng, privacy rule | One sentence: give an allowed and a refused example |

## Next step

Decide the [open decisions](PRD.md#open-decisions) before using this for a real clinic. For a service, start with createBooking and run TC-03 on two connections.

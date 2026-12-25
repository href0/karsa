# Clinic booking · worked specification

[Study](index.html) · [Product](PRD.md) · [Domain](DOMAIN.md) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Contract](openapi.yaml) · [Tests](TESTS.md) · [Trace table](TRACEABILITY.md)

An invented clinic in Makassar offers times with a few seats each. Two visitors want the last one. The example shows that the [starter pack](../../templates/README.md) also works for a schedule, without products, prices or payments.

It holds no medical records and takes no real appointments. No field asks for a reason, a symptom or any other health information. All people, times and rules are invented.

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
| Focus in the same browser | It moves to the refusal. Tab and Enter choose 09:45 and lead to Book this time |

**Still open:** requests at the same moment against a service, HTTP behavior, the manager's seat change in a browser, 360 px, 200% zoom, screen readers, touch devices, Safari and Firefox.

## Where the starter pack did not fit

The files were filled from a clean copy of `templates/`. These points needed a change of form. The templates are unchanged, because #9 does not ask for it.

| Template | Gap | What this example does |
|---|---|---|
| DOMAIN.md, error mapping | One list for all commands. Conflicts here belong to one command each, so a single order does not say which check applies where | Adds a Command column. Drops Stored state, because it was the same in every row but the last |
| DOMAIN.md, role matrix | One record scope per row. Here the scope differs by role: a visitor sees their own, the desk sees all | Two rows for one operation |
| DOMAIN.md, lifecycles | No place for a state that is derived and changes by itself when time passes, such as OPEN to CLOSED | Puts it in the data dictionary |
| DOMAIN.md, time and calendar | One sentence of prompts. A schedule needs who sends, stores and shows a time, and one moment in every zone | Two small tables |
| ARCHITECTURE.md, critical path | Follows a repeated command. The costly case here is two different people, so the loser's answer has no row | Adds a row per outcome |
| TESTS.md | One actor and one action per test. A race has two actors and an order | Two actors in one test, and a table for the short tests |
| DESIGN.md | Refers to component IDs, but only COMPONENTS.md defines them, and that file is for an existing interface | Adds a Components section |
| PRD.md, business rules | Last accepted and first refused fit limits. They do not fit a visibility rule | Leaves the first cell empty |

## Next step

Decide the [open decisions](PRD.md#open-decisions) before using this for a real clinic. For a service, start with createBooking and run TC-03 on two connections.

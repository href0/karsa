# Gallery

Open [index.html](index.html) from disk or start the local server in the [quickstart](../README.md). Search by a word such as “lost answer”, or choose a domain, a role and a level. The address keeps the search, so you can share it or come back to it. Keep the whole checkout together, because the examples share the [studio](../studio/README.md).

| Example | Domain | Level | Try |
|---|---|---|---|
| [Lereng](lereng/README.md) | Rental | Blueprint | Race for the last tent, then trace one rule across the canvas. It shows the intended end result and was written by hand |
| [Kos Beres](kos-beres/README.md) | Housing | Tested service | Approve a cost that has just changed. Agents made this project from a short brief with Karsa, and it is kept as it came out |
| [Team expenses](expenses/README.md) | Workplace | Blueprint | Let a manager approve their own claim, and repeat a decision whose answer got lost |
| [Rantang](rantang/README.md) | Workplace | Blueprint | Change a lunch choice one minute too late. The smallest complete project |
| [Clinic booking](clinic-booking/README.md) | Health care | Specification | Let two people ask for the last seat and book the nearest alternative |
| [Raka POS](raka-pos/README.md) | Shop | Tested service | Dispatch a credit order and collect payment |

## What they look like

One picture each. The page of an example has the rest: its main screens in order, what happens when a request is refused or an answer gets lost, and the dark theme. The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples), and do not change when an example does.

**[Lereng](lereng/README.md#what-it-looks-like).** The counter sees which tent, bag or stove is where for two weeks. Dimas is one day late.

[![Rental board of Lereng with two weeks, sixteen units in rows and coloured bars for each booking](lereng/pictures/board.webp)](lereng/README.md#what-it-looks-like)

**[Kos Beres](kos-beres/README.md#what-it-looks-like).** The owner Wati approved Rp750.000 just after the manager had raised the estimate. The approval is refused, and Wati reads the new amount first.

[![Kos Beres prototype with the phones of a tenant, a manager, an owner and a technician, and the steps of the scenario on the right](kos-beres/pictures/changed-estimate.webp)](kos-beres/README.md#what-it-looks-like)

**[Team expenses](expenses/README.md#what-it-looks-like).** The manager Lia has two claims to decide. Lia's own claim stands apart, for another manager.

[![Team expenses prototype with a claimant's phone that lists three claims and a manager's phone with two claims to decide](expenses/pictures/prototype.webp)](expenses/README.md#what-it-looks-like)

**[Rantang](rantang/README.md#what-it-looks-like).** Four screens are the whole product. The arrow is the change that came too late.

[![Rantang studio with four phone screens on the canvas and an arrow for the refused change](rantang/pictures/canvas.webp)](rantang/README.md#what-it-looks-like)

**[Clinic booking](clinic-booking/README.md#what-it-looks-like).** Ayu got the last seat at 09:30. Bima reads that nothing was booked and gets the nearest open times.

[![Clinic booking page with a confirmation for Ayu, a refusal with three other times for Bima and the bookings at the front desk](clinic-booking/pictures/last-seat.webp)](clinic-booking/README.md#what-it-looks-like)

**[Raka POS](raka-pos/README.md#what-it-looks-like).** The cashier's catalogue with a filled cart.

[![Raka POS cashier screen in the dark theme with six products and a cart of three products for Rp164.500](raka-pos/pictures/cashier.webp)](raka-pos/README.md#what-it-looks-like)

## Levels

| Level | Meaning |
|---|---|
| Study | One page to try. No specification and no service. |
| Specification | Requirements, rules, contract and tests, with a page to try. No service. |
| Blueprint | The specification on one canvas with drawn screens and a prototype. No service. |
| Tested service | The specification with a mock over HTTP, a reference service and a typed client, for local tests only. |

No example is a study any more. The word stays for a first idea that gets a page before its specification.

Everything is invented and simulated. Each card lists what a visitor could take for real, and how to start over. Reloading the page always brings the first state back.

## Add an example

1. Set it up like any project, with [the command line](../docs/CLI.md) or [the studio's steps](../studio/README.md#fill-it-for-a-new-project). Put its folder here and load the studio from the repository root, as Rantang does.
2. Describe it in [gallery.js](gallery.js): domain, roles, level, what it shows, one refused request, how to start over and at least three things that are simulated. Add its row above.
3. Run `node scripts/check_gallery.mjs`. It reads the folder and fails when the level, the listed files, the roles or the error code do not match, or when a folder is not in the gallery. `python3 scripts/check.py` runs it as well.

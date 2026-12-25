# Gallery

Open [index.html](index.html) from disk or start the local server in the [quickstart](../README.md). Search by a word such as “lost answer”, or choose a domain, a role and a level. The address keeps the search, so you can share it or come back to it. Keep the whole checkout together, because the examples share the [studio](../studio/README.md).

| Example | Domain | Level | Try |
|---|---|---|---|
| [Lereng](lereng/README.md) | Rental | Blueprint | Race for the last tent, then trace one rule across the canvas. It shows the intended end result and was written by hand |
| [Team expenses](expenses/README.md) | Workplace | Blueprint | Let a manager approve their own claim, and repeat a decision whose answer got lost |
| [Rantang](rantang/README.md) | Workplace | Blueprint | Change a lunch choice one minute too late. The smallest complete project |
| [Clinic booking](clinic-booking/README.md) | Health care | Specification | Let two people ask for the last seat and book the nearest alternative |
| [Raka POS](raka-pos/README.md) | Shop | Tested service | Dispatch a credit order and collect payment |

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

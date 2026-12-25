# Lereng · target blueprint

[Studio](studio/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

Lereng is a fictional shop that rents mountain gear. The blueprint shows what a finished run of this toolkit should produce before anyone writes application code: one canvas that holds the brief, rules, tokens, components, screens, API contract, tests and work packages. The owner approved it on 25 December 2026 as [the target result](../../docs/DECISIONS.md).

It was written by hand while following the skills. The canvas, inspector and prototype stage come from the shared [studio](../../studio/README.md), which was split out of this page. Everything about gear rental stays here. The interface and specification are in Indonesian, the working language of the product.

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

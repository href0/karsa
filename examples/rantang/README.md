# Rantang · small blueprint

[Studio](blueprint/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

Rantang collects the lunch choices of one team before 10:00. It is the smallest complete project on the shared [studio](../../studio/README.md), in a domain that shares nothing with Lereng. Use it as the pattern for a new project. All names are synthetic.

## What it looks like

| 1. Choose | 2. One minute too late | 3. Order |
|---|---|---|
| ![Phone with three meals, pecel chosen, and a button to change the choice](pictures/choose.webp) | ![Phone that says choices closed at 10:00 and that soto ayam stays ordered](pictures/refused.webp) | ![Phone of the organiser with three portions, two soto ayam and one gudeg](pictures/kitchen.webp) |
| Dewi can change the choice until 10:00. | Dewi asked for pecel at 10:00. The server refuses and soto stays. | Bram gets a final list for the kitchen. |

| The answer got lost | Dark theme |
|---|---|
| ![Phone that says no answer came and asks to confirm the meal again](pictures/lost.webp) | ![The choose screen in the dark theme](pictures/choose-dark.webp) |
| The screen admits that it does not know. Confirming again stores one choice. | Same tokens, second theme. |

**All screens on the canvas.**

![Rantang studio with four phone screens on the canvas and an arrow for the refused change](pictures/canvas.webp)

**The prototype.** The scenario on the right tells what to press. The log shows each answer of the mock.

![Rantang prototype with one phone, soto ayam chosen, and the scenario One minute too late on the right](pictures/prototype.webp)

The pictures were taken on 25 December 2026 in hosted Chromium, from commit [`f199bb8`](https://github.com/href0/karsa/tree/f199bb8/examples/rantang). They show invented people and do not change when the example does. Select one to see it in full size.

## Try it

Open `blueprint/index.html` from disk. No installation or network access is needed.

1. Search for `BR-02` and open it. Only the screens, the operation, tests and components that depend on closing time stay visible. Escape brings the earlier view back.
2. Switch to **Prototype** and play **One minute too late**. Pick another meal, move the clock to 10:00 and confirm. The answer is a refusal and the earlier choice stays.
3. Turn on **Lose the next response**, then confirm twice. The list holds one choice.

## What was written by hand

| Written | Holds |
|---|---|
| `spec/` | The specification, copied from [templates](../../templates/) and filled in |
| `blueprint/views.js`, `product.css` | Three screens, three components and one phone |
| `blueprint/mock.js` | Fixed data, the closing rule and three tests |

`blueprint/data.js` is generated from `spec/`. After an edit there, run the build and then the check.

```sh
node studio/build.mjs examples/rantang
node examples/rantang/check.mjs
```

The check fails on stale data, an unknown or unlinked ID, weak contrast, a failing test, or a contract example that differs from what the mock answers. `python3 scripts/check.py` runs it as well.

## What is simulated

Names stand in for a sign-in and protect nothing. The mock keeps state in the page and handles one request at a time. Reloading resets it.

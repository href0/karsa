# Rantang · small blueprint

[Studio](blueprint/index.html) · [Requirements](spec/PRD.md) · [Rules](spec/DOMAIN.md) · [Design](spec/DESIGN.md) · [Contract](spec/openapi.yaml) · [Trace table](spec/TRACEABILITY.md) · [Tests](spec/TESTS.md) · [Handoff](spec/HANDOFF.md)

Rantang collects the lunch choices of one team before 10:00. It is the smallest complete project on the shared [studio](../../studio/README.md), in a domain that shares nothing with Lereng. Use it as the pattern for a new project. All names are synthetic.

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

# Contributing

Start with a focused issue or branch. State the user outcome, affected files and decisions needed. Include synthetic records only. Keep third-party notices with redistributed assets.

For a new skill include a short trigger, prerequisites, numbered procedure, output paths and a concrete stopping condition. Name the files it reads and writes, and give each written file a row in [the starter pack](templates/README.md#who-writes-what). `scripts/check_skills.py` compares both. For an example include a runnable path, scope, reset behavior, negative scenario and trace table.

For read-only review, reuse valid evidence for the exact revision and relevant scope; targeted deterministic checks resolve remaining gaps. For changes, targeted checks support iteration but do not replace the required full suite. Before a pull request run `npm ci --prefix tools/contract --ignore-scripts --no-bin-links` and `npm ci --prefix tools/typescript --ignore-scripts` once, then `python3 scripts/check.py`. When changing an API follow [the contract rules](docs/CONTRACTS.md) and [the trace rules](docs/TRACEABILITY.md) and update the examples. For visible changes record browser, viewport and interaction results. Include compatibility notes and any checks you could not run.

[A workflow](.github/workflows/check.yml) runs the same checks on every pull request and on main. It may only read the repository and uses no secrets.

| Job | Runs | Environment |
|---|---|---|
| Repository | `python3 scripts/check.py`: documents, skills, contracts, traces, mocks, command line | Ubuntu 24.04 with its Python 3.12, Node 20.20.2 and 22.24.0 |
| Browser | `scripts/studio_regression.html` in the light and the dark theme and `scripts/gallery_regression.html`, which changes the theme itself: focus, keyboard and layout from 360 to 1440 px | Ubuntu 24.04, Node 22.24.0, the Chrome that GitHub installs there |

Actions are pinned to a commit and npm packages by their lock files. Chrome is not pinned. The log names its version, so compare that first when a browser job fails without a related change. To run a page yourself, open it in a browser or use `node scripts/browser_check.mjs <chrome> studio_regression.html dark`. macOS, Windows, Safari, Firefox, touch and screen readers are not covered.

When adding a font, icon, image or copied code, keep its license text next to the file. Add its origin, version, license and copyright line to the [licensing inventory](docs/LICENSING.md) and [third-party notices](THIRD_PARTY_NOTICES.md) in the same change. Leave out material whose origin or license you cannot confirm.

Keep generated code separate from editorial changes. Do not introduce a new dependency without describing its purpose and how to reproduce the checks.

By contributing you agree that your work is released under the license of the folder it goes into: [MIT](LICENSE), or [MIT-0](templates/LICENSE) for `templates/`. Contribute only work that you have the right to license this way. Keep MIT text from the rest of Karsa out of `templates/` unless its author agrees to MIT-0.

When changing the [upstream adapter](docs/UPSTREAM.md), verify both targets from a clean checkout, review the exact npm pins and preserve [third-party notices](THIRD_PARTY_NOTICES.md). Exclude generated skill files from commits.

Native client integration checks are separate from structural/packaging checks and are relevant when skill discovery or linking behavior changes. With owner authorization, after such a change run `node scripts/try_agents.mjs claude=claude codex=codex` with the clients you have and update [the table](docs/AGENT_SUPPORT.md#what-was-tested) with their versions. It needs no sign-in. Name a client that you could not run. The scripted responder is not live model evidence; do not run it or model/agent evaluations as part of instruction-only stabilization without explicit authorization.

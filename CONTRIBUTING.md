# Contributing

Start with a focused issue or branch. State the user outcome, affected files and decisions needed. Include synthetic records only. Keep third-party notices with redistributed assets.

For a new skill include a short trigger, prerequisites, numbered procedure, output paths and a concrete stopping condition. For an example include a runnable path, scope, reset behavior, negative scenario and trace table.

Before a pull request run `python3 scripts/check.py`. When changing the API also validate the OpenAPI document and update the examples. For visible changes record browser, viewport and interaction results. Include compatibility notes and any checks you could not run.

When adding a font, icon, image or copied code, keep its license text next to the file. Add its origin, version, license and copyright line to the [licensing inventory](docs/LICENSING.md) and [third-party notices](THIRD_PARTY_NOTICES.md) in the same change. Leave out material whose origin or license you cannot confirm. Contribution terms for original work follow the owner's license choice in [issue #22](https://github.com/href0/karsa/issues/22).

Keep generated code separate from editorial changes. Do not introduce a new dependency without describing its purpose and how to reproduce the checks. The project owner has yet to select a project-wide license.

When changing the [upstream adapter](docs/UPSTREAM.md), verify both targets from a clean checkout, review the exact npm pins and preserve [third-party notices](THIRD_PARTY_NOTICES.md). Exclude generated skill files from commits.

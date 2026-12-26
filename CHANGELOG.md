# Changelog

Before 1.0 a minor version may change any interface. Each entry says what a project has to do. See [the release page](docs/RELEASE.md) for the policy.

## 0.1.0 · Foundation preview · 2026-12-26

The first release, on GitHub only. The name is temporary, so this is a pre-release.

### What it holds

- **Command line** — `init`, `check` and `remove` set up Karsa in a new or existing project from a checkout, update it and take it out again. Nothing is overwritten that belongs to the project. See [the command line](docs/CLI.md).
- **Skills** — 16 skills for Codex and Claude Code, from scope and requirements to contracts, mocks, prototypes, tests and handoff. Oracle and Invoker are the entry points.
- **Starter pack** — templates for the specification, the contract, fixtures, tests and the handoff with work packages per lane. See [the starter pack](templates/README.md).
- **Studio** — one canvas that shows a project's specification, screens, contract, tests and work packages, with a filter by ID. See [the studio](studio/README.md).
- **Checks** — contract, trace, mock and canvas checks for a project, and `scripts/check.py` with two browser pages on every pull request of this repository.
- **Gallery** — six invented example products with pictures of their screens. See [the gallery](examples/README.md).

### Evidence

Two cold trials took a new brief to work packages, one without the examples. Fresh frontend, backend and QA agents worked in parallel from the packages of the first trial, and fresh sessions resumed stale and interrupted work from the files. See the [release checklist](docs/RELEASE.md#release-checklist).

### Upgrade

From an earlier commit, follow [Upgrade a project](docs/RELEASE.md#upgrade-a-project). `check` may then ask for fields that an older project lacks: records in the stored shape, newer labels and lanes in HANDOFF.md, and reworded starter prompts.

### Not tested

macOS, Windows, Safari, Firefox, screen readers, Codex with a real model, and the newest starter files with a fresh agent. See [Not tested](docs/RELEASE.md#not-tested).

# Release 0.1.0

The first release of Karsa is a preview on GitHub. It is a tag and a release page, nothing more. Nothing is published to npm. See the [changelog](../CHANGELOG.md) for what it holds.

## Owner decision · 2026-12-26

- **GitHub first.** The owner chose a GitHub release over npm. The owner will try Karsa with other models and agents before anything is published to a registry.
- **Version 0.1.0, marked as a pre-release.** The name Karsa is temporary. A 0.x version keeps a rename cheap, and the first 1.0 waits for the final name and the npm decision.
- **Owner and maintainer** — Hermansyah ([@href0](https://github.com/href0)). The owner decides on the name, publication, the license and what counts as stable. Issues and pull requests on this repository are the only support channel.

## What may change

Before 1.0 any part may change in a minor version, such as 0.2.0. Every change that a project has to act on is listed in the [changelog](../CHANGELOG.md) with its steps. A patch version, such as 0.1.1, only fixes faults.

These are the interfaces that a project depends on. They are the candidates for 1.0, and a change to them is always written up:

| Interface | Where it is described |
|---|---|
| The commands `init`, `check` and `remove`, their options and [exit codes](CLI.md#exit-codes) | [Command line](CLI.md) |
| `karsa/manifest.json`, format 1 | [The manifest](CLI.md#the-manifest) |
| The fixed folders `spec/`, `blueprint/` and `karsa/` in a project | [What a project receives](CLI.md#what-a-project-receives) |
| The 16 skill names `karsa-*`, with Oracle and Invoker as entry points | [Skills](../skills/README.md) |
| The starter files and who writes them | [Starter pack](../templates/README.md) |
| The rules for contracts, fixtures and trace IDs | [Contracts](CONTRACTS.md), [traceability](TRACEABILITY.md) |

Everything else, such as the studio's look, the wording of messages and the examples, may change without notice. Scripts should use `--plain` and the exit codes, not the wording.

## Upgrade a project

A project set up by an earlier commit updates like this. The full steps, with a way back, are in [Update](CLI.md#update).

1. Commit the project, including `karsa/`.
2. Check out `v0.1.0` in the Karsa checkout, then run `node karsa/cli init <project> --dry-run` and `init`.
3. Run `node karsa/studio/build.mjs <project>`, then `check`. Run `npm ci --prefix <project>/karsa/tools/contract --ignore-scripts --no-bin-links` again if its lock file changed.

After the update `check` may ask for something that an older project does not have yet:

- **Fixtures** now hold records as a service stores them. `check` compares them through the mock when `provider-cases.json` starts from them, so a schema written only for `check` can go.
- **HANDOFF.md** may need a label of the newer starter file, a filled cell in the table that starts with "Lane", or a task list under each lane.
- **Starter prompts** that a newer starter file reworded are no longer recognized in an older specification. Look for them by hand.

The starter files of a project are never updated. `git diff karsa/templates` shows what is new.

## Roll back

- **A project** — revert the commit of the update. An older checkout with `init` also works, and marks newer files as `leftover`.
- **The release** — the tag and the release page can be deleted on GitHub. Nothing else was distributed, so no copy has to be withdrawn. A fault is fixed in 0.1.1 rather than by moving the tag.

## Release checklist

| Item | Evidence | Result |
|---|---|---|
| Repository checks | `python3 scripts/check.py` on Linux with Node 22.24, and the [workflow](../.github/workflows/check.yml) with Node 20.20 and 22.24 and the two browser pages | Passed on the release branch. The workflow has to pass on the merge commit before the tag |
| Quickstart from a clean clone | `init --dry-run`, `init` and `check` on a new folder, as in the [README](../README.md#start-your-own-project) | 136 files, `check` gives code 3 for the starter prompts, as documented |
| A new project from a brief to work packages | [Two cold trials](trials/new-project/README.md), the [second](trials/new-project/library.md) without the examples · #16 | Done 2026-12-25 |
| Parallel delivery | Fresh frontend, backend and QA agents worked from the first trial's packages and merged without a conflict · #16 | Done 2026-12-25 |
| A fresh session resumes the work | [Recovery trials](trials/recovery/README.md) · #17 | Done 2026-12-25 |
| Changed rule on the trial project | #15 | Done 2026-12-25 |
| Upgrade rehearsal | From 58c9fc0 to ad4c363, see [Update](CLI.md#update) · #21 | Done 2026-12-25. Not repeated for this tag |
| License | [MIT](../LICENSE), [MIT-0](../templates/LICENSE) for `templates/`, [third-party notices](../THIRD_PARTY_NOTICES.md) | In place |

## Not tested

The owner asked on 25 December 2026 for no further trial runs before this release, so these stay open:

- macOS and Windows. The command line was tested on Linux only.
- Safari, Firefox, screen readers and touch beyond one scenario on one phone.
- Codex with a real model. It was only checked that Codex lists the skills.
- The newest starter files, with one screen, one command and one refusal, have not been used by a fresh agent or seen in a real browser.
- A page with a server behind it in a real browser.
- Chrome is not pinned in the browser checks, and a failed check does not yet block a merge.

## Open risks

- **The name.** A rename after 0.1.0 touches skill names, the manifest's `tool` field and links. It is cheaper now than after 1.0.
- **Agents other than Claude Code.** All trials ran with hosted Claude Code.
- **The heroes.** In the [trials so far](SPECIALIST_TRIALS.md) Oracle and Invoker showed no visible gain over the functional skills.

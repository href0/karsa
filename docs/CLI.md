# Command line

One command sets up Karsa in a project of your own, runs again later to update it and can take it out again. It needs Node 20 or later and a checkout of this repository. Nothing is installed globally or published. Default init/update also provisions pinned UI UX Pro Max (Python 3.10+, npm and directory symlink support); use --no-upstream for nonvisual/offline setup. See [ADR-013](DECISIONS.md#adr-013--the-command-line-runs-from-a-checkout-and-copies-one-folder).

```sh
git clone https://github.com/href0/karsa.git
node karsa/cli init my-project --dry-run
node karsa/cli init my-project
node karsa/cli check my-project
```

`my-project` may be new, empty or in use. Keep the checkout outside it. The commands print plain sentences. `--plain` asks for them by name, so a script stays the same when another voice is added.

## What a project receives

| Path | Holds | Belongs to |
|---|---|---|
| `karsa/` | Skills, review rules, starter files, the guide to [parallel delivery](WORKFLOW.md), a copy of this command that can `check` and make its own project small, the [studio](../studio/README.md), the [contract](CONTRACTS.md) and [trace](TRACEABILITY.md) checks, the design adapter and three optional tools for projects with an HTTP server: the [client generator](CLIENT.md), the [provider tests](PROVIDER_TESTS.md) and the [journeys](JOURNEYS.md) | Karsa. Never edit it |
| `.claude/skills/karsa-*`, `.agents/skills/karsa-*` | One small file per skill, which leads to the steps in `karsa/skills/` | Karsa |
| `karsa/skills/ui-ux-pro-max`, `.agents/skills/ui-ux-pro-max`, `.claude/skills/ui-ux-pro-max` | One generated pinned upstream copy and two native aliases; separate from the 17 Karsa entries | Adapter-managed, see [upstream policy](UPSTREAM.md) |
| `spec/` | The [starter pack](../templates/README.md) without COMPONENTS.md, which is for an interface that already exists, and OPERATIONS.md, which replaces openapi.yaml when there is no HTTP API. With `--small`, only PRD.md, DESIGN.md, TESTS.md, TRACEABILITY.md and HANDOFF.md | The project |
| `blueprint/` | The canvas page and its drawings. Not with `--small` | The project |
| `AGENTS.md`, `CLAUDE.md` | A short start for agents. If you already have these files, the command shows the line to add | The project |

### A small setup

`init --small` is for a project that one person finishes in a few screens, such as a tool for five families. `spec/` receives PRD.md, DESIGN.md, TESTS.md, TRACEABILITY.md and HANDOFF.md, and there is no canvas. The toolkit in `karsa/` is the same, so every skill and check is there. When the project needs another starter, such as DOMAIN.md for roles and errors or OPERATIONS.md for its server functions, copy it from `karsa/templates/` into `spec/`. A starter that a small setup never delivered needs no line under "Omitted sections". The manifest records `"profile": "small"`, and later runs of `init` keep the project small.

A project that was set up in full and turns out small is made small by running `init --small` on it, from a checkout or with the project's own copy: `node karsa/cli/main.mjs init . --small` from the project folder. The copy does only this. It keeps every file of `karsa/` as the manifest records it, makes the small starters from its own `templates/`, runs no upstream step and stops with exit 1, writing nothing, while a file of `karsa/` differs from the manifest. The starters that a small setup does not deliver and the canvas go when they are still as delivered, and `--dry-run` lists them first. A starter that somebody changed is marked keep and stays, and so does one that a file that stays links to, such as `tokens.json` from a changed DESIGN.md. A starter that nobody changed takes the small version, whose links lead to `karsa/templates/`. The canvas goes as a whole or stays, and it stays once anyone changed its page, mock, styles or drawings. See [ADR-027](DECISIONS.md#adr-027--after-the-spec-the-owners-effort-calls-without-http-honest-check-results-and-a-small-setup), [ADR-029](DECISIONS.md#adr-029--the-spec-follows-the-approved-mockup-a-full-setup-can-be-made-small-and-assumed-values-are-marked) and [ADR-030](DECISIONS.md#adr-030--a-project-makes-itself-small-and-the-build-waits-on-decisions-that-change-it).

Skills are read from `skills/`; the assistant entry is wrapped like existing skills. Its nested role index and profiles are copied as managed files, not additional native entries. Links and commands inside copied files are adapted to their new place.

## What it never does

- **Overwrite your files.** A file that belongs to the project is created once. After that it is kept, whatever it holds. One that the command created and you delete stays deleted.
- **Overwrite a change.** A file of Karsa is replaced only while it is exactly what the last run wrote. Anything else is a conflict.
- **Overwrite on core conflict.** Core conflicts stop the run before the first write. Upstream provisioning follows core setup; failure reports retained core files and incomplete visual readiness.
- **Leave the project.** A folder on the way may be a link, but only to a folder of the same project. Each place is checked again right before it is written.
- **Delete, unless you run `remove`.** `init` marks files from an earlier version that are no longer used as `leftover`.

To solve a conflict, move or rename what is in the way. If you changed a file of Karsa, delete it and run `init` again to get the original back. If a run is interrupted, repeat it. Each file is either the old one, the new one or not there yet.

## Exit codes

| Code | `init`, `remove` | `check` |
|---|---|---|
| 0 | Done, or nothing to do, also when `remove` keeps files that you changed. With `--dry-run`: no conflict. Write permission is not tried | The setup is in order and the checks below found nothing open. What was not run is listed |
| 1 | `init` only: a conflict. Nothing was written | A file of Karsa is missing or changed |
| 2 | Could not run or finish: wrong arguments, no such folder, unreadable manifest, no permission, or upstream provisioning failed (core setup may remain; retry safely) | Same |
| 3 | – | The setup is in order. The specification has open points, or a check ran and failed |
| 4 | – | The setup is in order and the checks that ran found nothing open, but the contract check did not run because its packages are missing |

Dry-run never downloads or writes, and describes whether upstream would be provisioned. Explicit --no-upstream never installs or removes existing upstream. Ordinary check reports local readiness separately, without npm or installation; nonvisual specification exit semantics remain unchanged. For visual work, use the [upstream prerequisite](UPSTREAM.md); resolve local readiness failures by rerunning init or separately authorized pinned install. No automatic upgrade.

A new project gives code 3 until its starter prompts are filled in. `check` lists the prompts that are left, by the exact words of the starter files, also in `AGENTS.md`. Text in code spans and code blocks does not count, so write an address such as `/orders/<name>` as code. Then it runs three commands from the project's own copy, and you can run each by itself: the canvas build with `--check`, the trace check and the contract check. The canvas counts as not used, and is not built, when the project has `mockup.html` and the canvas files are still as delivered; its starter operations would only be noise then. The contract check needs `npm ci --prefix karsa/tools/contract --ignore-scripts --no-bin-links` once per clone. Without the packages it reports "not run", `check` names the command once and exits with 4 when nothing else is open. The trace check needs no package: the copy reads `openapi.yaml` with its own YAML reader, so a key given twice and a wrong link are found offline too. When its screens call server functions instead of HTTP, `spec/OPERATIONS.md` lists the operations and the trace check reads them from there, see [operations without HTTP](TRACEABILITY.md#operations-without-http). Three more things are read directly:

- **Fixtures.** `fixtures.json` holds records [as a service stores them](../studio/README.md#one-mock-in-the-page-and-over-http). One that also has the shape of a schema is compared when an entry under `valid` in `contract-cases.json` names it with `file` and `at`. All others are compared through the answers of the mock, when `provider-cases.json` starts from them with `$from`. Do not write a schema only to get a record compared. With neither, this is an open point. Without provider cases `check` lists the records that no entry names, and a list of test people can stay there.
- **Mockup approval.** Once the project has code of its own, `spec/DESIGN.md` needs a `Mockup approved:` line under Review that starts with a date (YYYY-MM-DD): the owner's approval of the [complete mockup](../skills/karsa-design-system/SKILL.md#complete-mockup), or their choice to build without it. Without one this is an open point. Code means a source file outside `karsa/`, `spec/`, `blueprint/`, `node_modules/` and hidden folders, other than `mockup.html`, `prototype.html` and `showcase.html` at the top. A project without `spec/DESIGN.md` is not asked. See [ADR-025](DECISIONS.md#adr-025--a-short-brief-goes-to-a-complete-mockup-first).
- **A built API contract.** Once `ARCHITECTURE.md` holds an ADR of the project's own, proposed or accepted, the code may already serve the API. Then an `openapi.yaml` that still holds starter prompts is an open point of the API contract, and the contract check does not run on it. When the project also has code of its own, the last sentence calls it a gap of the built project, not an early stage; without code it says that nothing is built yet and the contract comes next, with the first code. Write the operations that the code serves, or, without an HTTP API, copy `karsa/templates/OPERATIONS.md` to `spec/OPERATIONS.md`, list the operations there, delete the contract files and record them under "Omitted sections" in PRD.md. An ADR heading inside code does not count, and neither does the starter's `<Decision>`. See [the assistant](../skills/karsa-assistant/SKILL.md#the-api-contract-comes-with-the-code).
- **Handoff.** `HANDOFF.md` needs an answer behind each label at the top of the starter file. In the table that starts with "Lane" each cell is filled, and each lane has a heading with a list of tasks. A handoff without lanes passes, and `check` says that there are none. A lane named "–" or nothing is not a way to say so: `check` asks to delete the Lanes section instead and to record it under "Omitted sections" in PRD.md.

Ordinary `check` ends with what it did not run: the provider cases, the journeys, the canvas in a browser and your own code. Its last sentence tells open points apart from checks that did not run. **Code 0 means that these checks found nothing open. It does not mean that the content is right or that a lane can start.** Someone who has only the project runs the same command from its copy: `node karsa/cli/main.mjs check .`

The canvas build runs the scripts of `blueprint/`, so use `check` on projects you trust. It writes nothing.
## Structural checks and mock behavior

From an initialized **trusted** project with Node 20 or later, install the pinned packages once with `npm ci --prefix karsa/tools/contract --ignore-scripts --no-bin-links`. Complete the specification, build the canvas with `node karsa/studio/build.mjs .` and supply [provider cases](PROVIDER_TESTS.md). Then run:

```sh
node karsa/cli check . --full
```

Ordinary `check` still runs the canvas scripts but never starts the HTTP mock. Only `--full` additionally runs the project's mock API and cases. This executes code with your permissions. The worker is disposable, not a security sandbox. It needs a current toolkit copy, blueprint, OpenAPI contract and nonempty cases using `/test/reset`. It ignores configured server addresses, binds an OS-assigned loopback port and resets only that in-memory mock. No install, rebuild or specification edit is automatic.

After the usual structural details, a successful run ends like this (port varies):

```text
PASS Structure
PASS Mock listening on http://127.0.0.1:43127
PASS Provider cases · 2 passed
NOT TESTED Browser, real provider and journeys · outside this check
```

If a guard disappears, ordinary check can still exit 0. The full check exits 3 and reports differences such as:

```text
FAIL Provider cases · 1 of 2 failed
  TC-01 step 3: B takeItem: status 200 {"id":"1","name":"Slot","taken_by":"B"}, expected 409 TAKEN
NOT TESTED Browser, real provider and journeys · outside this check
```

Compare the named step with the rule in the mock, then rerun. Code 0 requires both structure and provider cases to pass. Codes 1 and 2 retain the meanings above. Code 3 also covers missing prerequisites, mock startup or provider errors, failed cases, interruption during mock verification and its 30-second total timeout. A skipped suite never passes. For longer suites use the separate provider command. Both modes print plain text, including with `--plain`.


## The manifest

`karsa/manifest.json` describes the setup. Commit it with the project.

| Field | Meaning |
|---|---|
| `format` | Version of this file, now 1. A higher one is refused |
| `tool`, `version`, `revision` | Name, version and commit of the checkout. `-dirty` marks a checkout that [differs from its commit](#which-files-of-the-checkout-are-used), null one without Git history |
| `skills` | Version of each skill: the first 12 digits of a hash over its files, so it changes exactly when the skill does |
| `studio` | The same for the studio |
| `files` | SHA-256 of each file as it was written, and its `kind`: `toolkit`, `project` or `leftover`. Line endings do not count |

## Which files of the checkout are used

- **In a Git checkout:** the files of the commit and new ones that nobody has committed yet, so that a new skill can be tried out. `init` names each file that differs from the commit before it writes anything, also with `--dry-run`. What Git ignores, by any ignore file or setting, is left out without a word.
- **In a copy without Git history,** such as a downloaded archive: every file in the copied folders, since nothing tells which ones belong there. `init` says so, and `revision` is null.
- **When there is a history but Git cannot read it,** for example because another user owns the folder or Git is not installed: nothing. `init` stops with code 2 and shows Git's answer, because it could not tell your ignored files apart.

## Update

Pull or check out the version you want in the checkout, then run `init --dry-run` and `init` on the project again. The starter files of the project are not updated. A starter file that the project never had is added, but nothing uses it yet. For example, `blueprint/mock.js` counts only once your `blueprint/index.html` loads it before `views.js`. An older checkout also replaces files, without a warning.

1. Commit the project first, including `karsa/`. That commit is the way back.
2. Run `init --dry-run`, then `init`. If a file of Karsa was changed, both stop with code 1 and nothing is written. Move your copy out of `karsa/`, for example with `mv karsa/rules/README.md docs/our-rules.md`, and run `init` again.
3. Run `node karsa/studio/build.mjs .`, then `check`. If `karsa/tools/contract/package-lock.json` changed, run its `npm ci` again first.
4. `git diff karsa/templates` shows what is new in the starter files. Take over what helps you.
5. To go back, revert the commit of the update, or run `git restore .` and delete the new files in `karsa/` if you have not committed it. An older checkout with `init` also works, but marks the newer files as `leftover`.

**Rehearsed on 25 December 2026** from 58c9fc0, the first version of the command, to ad4c363. The project held the files of [Rantang](../examples/rantang/README.md) with a changed requirement, style sheet and `AGENTS.md`, a skill and code of its own, starter files that it had deleted, and an edit in `karsa/rules/README.md`. The edit stopped the first run. After step 2 the update wrote 45 files, and every file of the project was the same byte for byte. `check` passed before and after, and reverting the commit gave the old project back.

## Remove

```sh
node karsa/cli remove my-project --dry-run
node karsa/cli remove my-project
```

The [manifest](#the-manifest) decides. `remove` deletes a file only if the manifest lists it, it lies in `karsa/` or in a skill folder of Karsa, and it is still exactly as it was written. Without a readable manifest it stops with code 2, so it does nothing in a checkout of Karsa or one folder too high.

- **Your files stay:** `AGENTS.md`, `CLAUDE.md`, `spec/`, `blueprint/` and your own skills, also one whose name starts with `karsa-`. The command lists the lines that still name Karsa, and you change them yourself.
- **What you changed or added stays too,** and each file or folder is named. That includes packages that `npm ci` or `uipro.py` installed. Then `karsa/` remains with its `.gitignore` until you delete it by hand.
- **The canvas stops working.** `blueprint/index.html` loads the studio from `karsa/`. The specification stays readable. `init` brings everything back, but creates starter files again that you had deleted.
- **After an interruption,** run it again. The manifest goes last.

An older or newer checkout can be used as well, because only the manifest counts.

## Limits

- After an update that rewords a starter file, `check` no longer recognizes the old prompt in a specification that was started before. It may also ask for a label or a task list that an older HANDOFF.md does not have.
- Tested on Linux with Node 20.20 and 22.24. macOS and Windows are untested.
- Historically Claude Code 2.1.358 and Codex CLI 0.180.0 listed all 16 skills of a new project; #95 adds the assistant and verifies packaging, not live invocation. See [agent support](AGENT_SUPPORT.md) for what was tested, and for removing Karsa again.
- `spec/`, `blueprint/` and `karsa/` have fixed names. If `spec/` already holds something else, such as Ruby tests, use a subfolder as the project. Agents then have to start there.
- On a file system without hard links, a run that is cut off can leave one unfinished new file.
- Formatters and linters of the project may need to skip `karsa/`, because a reformatted file counts as changed.
- The check of the design source, `python3 karsa/scripts/uipro.py`, needs Python 3.10 and npm. Its pins in `karsa/tools/uipro/` belong to the project, because `sync` updates them.

# Karsa in this project

This folder is a copy of [Karsa](https://github.com/href0/karsa), set up by its command line. It holds instructions for coding agents, starter files, checks and the canvas. **Do not edit it.** The next setup would stop at a changed file. Your own work lives outside it.

| Yours to edit | Holds |
|---|---|
| `spec/` | Requirements, rules, design, API contract, tests and the trace table. This is the source |
| `blueprint/` | The drawn screens. `blueprint/data.js` is generated from `spec/` |
| `AGENTS.md`, `CLAUDE.md` | Instructions for agents in this project |

For saved revision-linked work, if the project is not under version control yet, run `git init` and commit this setup when authorized. A portable prompt alone needs neither Git nor setup.

## Work with an agent

Start product consultation with [Main Assistant](../../skills/karsa-assistant/SKILL.md): call `/karsa-assistant` in Claude Code or `$karsa-assistant` in Codex. Selectively use its [role index](../../skills/karsa-assistant/ROLES.md), or call [Oracle](../../skills/karsa-oracle/SKILL.md), [Invoker](../../skills/karsa-invoker/SKILL.md) and any [functional skill](../../skills/README.md) directly. The small native files lead to the canonical toolkit skills. Advice alone needs no file edits. Use [portable export](../../skills/karsa-handoff/SKILL.md#portable-export) for one prompt for later; an approved brief can bypass intake. A short brief goes to [Invoker](../../skills/karsa-invoker/SKILL.md#short-brief), which shows a [complete mockup](../../skills/karsa-design-system/SKILL.md#complete-mockup) in `mockup.html` for approval before any of the steps below or any code.

### Short path for a small project

When a complete blueprint is requested, one feature needs about a quarter of the text in this folder. For shallower outcomes, stop at the requested depth; step 8 is for requested saved handoff or work packages; planning itself is optional and only when requested. Read [the review rules](../../rules/README.md) once, then for each step only its skills and the starter file that you are about to fill.

| Step | Read | Write |
|---|---|---|
| 1. Scope and rules | [oracle](../../skills/karsa-oracle/SKILL.md), [product](../../skills/karsa-product/SKILL.md) | `PRD.md` |
| 2. States, roles, errors | [domain](../../skills/karsa-domain/SKILL.md) | `DOMAIN.md` |
| 3. Languages, storage, folders, limits | [architecture](../../skills/karsa-architecture/SKILL.md) | `ARCHITECTURE.md` |
| 4. API | [contract](../../skills/karsa-contract/SKILL.md) | `openapi.yaml`, `contract-cases.json`, then its copy `openapi.accepted.yaml` |
| 5. Look | [invoker](../../skills/karsa-invoker/SKILL.md), [design-system](../../skills/karsa-design-system/SKILL.md) | `DESIGN.md`, `tokens.json` |
| 6. Mock and prototype | [mock](../../skills/karsa-mock/SKILL.md), [prototype](../../skills/karsa-prototype/SKILL.md), [the Prototype part](../../studio/README.md#prototype) of the studio guide | `fixtures.json`, `blueprint/mock.js`, `blueprint/views.js` |
| 7. Tests and links | [testing](../../skills/karsa-testing/SKILL.md) | `TESTS.md`, `TRACEABILITY.md` |
| 8. Work packages | [planning](../../skills/karsa-planning/SKILL.md), [handoff](../../skills/karsa-handoff/SKILL.md) | `HANDOFF.md` |

For saved specification work, after each applicable step run `node studio/build.mjs .`, then `node cli/main.mjs check .`. The open prompts of that step are gone, except for an operation or a test that a later step names, such as `<TC>`. A complete, applicable specification with its required prompts filled or omitted can pass the check; unresolved work stays explicit.

Without a browser, the look, the layout, keyboard focus and the scenarios stay unproven. The build only shows that every board can be drawn. State “never seen in a browser” in the review result or, for an authorized saved handoff, behind “Not checked” in `HANDOFF.md`.

A full setup that turns out small is made small from this folder with `node karsa/cli/main.mjs init . --small --dry-run`, then without `--dry-run` once the owner agrees. A project set up with `init --small` has only PRD.md, DESIGN.md, TESTS.md, TRACEABILITY.md and HANDOFF.md, and no canvas. Skip the steps above whose files it lacks, and copy a starter from [templates/](../../templates/) into `spec/` only when the project needs it, such as DOMAIN.md for roles and errors. When the screens call server functions instead of HTTP, step 4 writes [OPERATIONS.md](../../templates/OPERATIONS.md) instead of the three contract files.

Delete what does not apply, by [the list of what can be left out](../../templates/README.md#what-can-be-left-out). Open a guide in `docs/` only when a skill sends you there for something that you are doing. Before changing a rule, list what it touches and keep its ID.

To split the work, follow [parallel delivery](../../docs/WORKFLOW.md). Someone who receives one lane starts at its section in `spec/HANDOFF.md`.

### Without skill discovery

Any agent that can read files, and you yourself, can follow the same steps. Ask it to read `AGENTS.md`, then this file, and name the file instead of the skill: "Read `skills/karsa-assistant/SKILL.md` and follow it for my requested outcome." Links in a skill start at its own folder. For saved continuation use `skills/karsa-handoff/SKILL.md`, and start the next session with the same file and the words "resume from `spec/HANDOFF.md`". [Agent support](../../docs/AGENT_SUPPORT.md) lists what was tested with which agent.

## Commands

Run them from the project folder. Node 20 or later is needed. The first command runs the others that only read and says what it did not run. The contract check needs the packages of the third line. Without them `check` still reads `spec/openapi.yaml` and checks the links, names that line and exits with 4 when nothing else is open. Copy the contract to `spec/openapi.accepted.yaml` only after the contract check passed.

```sh
node cli/main.mjs check .                                  # setup, prompts, canvas, links, contract, handoff
node studio/build.mjs .                                    # fill the canvas after a change in spec/
npm ci --prefix tools/contract --ignore-scripts --no-bin-links   # once per clone
node tools/trace/trace.mjs check spec                      # links between IDs
node tools/trace/trace.mjs impact BR-01 spec               # what a change of one ID touches
node tools/contract/contract.mjs check spec                # API contract and its examples
node studio/mock.mjs .                                     # the mock of the prototype, over HTTP
```

A new project reports open points until the starter prompts in angle brackets are filled in or removed.

**The tools for an HTTP server are optional.** A blueprint is complete without them.

- `node tools/provider/provider.mjs spec --url <address>` replays the same cases on the mock and on a service. See [the provider tests](../../docs/PROVIDER_TESTS.md).
- `node tools/client/client.mjs spec client` writes a typed client for the screens. See [the typed client](../../docs/CLIENT.md).
- `node tools/journey/journey.mjs spec` follows the screens on both servers and compares them. See [journeys](../../docs/JOURNEYS.md).

Default CLI init/update provisions pinned UI UX Pro Max and verifies both project-native paths; an explicit --no-upstream leaves readiness unverified. Before rendered visual work verify local readiness, read the canonical upstream skill and run or reuse task-specific search evidence via [karsa-upstream](../../skills/karsa-upstream/SKILL.md). No rendered fallback without explicit owner authorization. `python3 scripts/uipro.py install` repairs/reproduces the pin when authorized; freshness is separate, and sync requires explicit upgrade authorization. See [the upstream policy](../../docs/UPSTREAM.md).

## Update or remove

Run `init` again from a newer Karsa checkout. It replaces files here that nobody changed and leaves your own files alone. `manifest.json` records the version and a hash of every file. Commit it with the rest.

To take Karsa out, run `remove` from a Karsa checkout, first with `--dry-run`: `node <checkout>/cli remove .` It deletes only files that the manifest lists and nobody changed. Your own files and skills stay. The canvas in `blueprint/` needs this folder and stops working. Do not delete `karsa-*` folders by pattern, because a skill of your own can have such a name. See [the command line](../../docs/CLI.md#remove).

## License

This folder is under the [MIT license](../../LICENSE). Fonts, icons and UI UX Pro Max keep their own notices, in [the icon notice](../../studio/icons-license.txt), [the font notices](../../studio/fonts/) and [the upstream notice](../../licenses/ui-ux-pro-max-MIT.txt). Files that came from [templates/](../../templates/) are under [MIT-0](../../templates/LICENSE), so your `spec/` and `blueprint/` need no notice.

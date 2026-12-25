# Karsa in this project

This folder is a copy of [Karsa](https://github.com/href0/karsa), set up by its command line. It holds instructions for coding agents, starter files, checks and the canvas. **Do not edit it.** The next setup would stop at a changed file. Your own work lives outside it.

| Yours to edit | Holds |
|---|---|
| `spec/` | Requirements, rules, design, API contract, tests and the trace table. This is the source |
| `blueprint/` | The drawn screens. `blueprint/data.js` is generated from `spec/` |
| `AGENTS.md`, `CLAUDE.md` | Instructions for agents in this project |

## Work with an agent

Start with a hero. [Oracle](../../skills/karsa-oracle/SKILL.md) scopes an idea and writes requirements and business rules. [Invoker](../../skills/karsa-invoker/SKILL.md) covers visual direction, tokens, components and the component gallery. Call `/karsa-oracle` in Claude Code or `$karsa-oracle` in Codex. For all other work use a [functional skill](../../skills/README.md).

1. Read the skill from `skills/`. The small files in `.claude/skills/` and `.agents/skills/` only lead there.
2. Follow the [review rules](../../rules/README.md). Each fact has [one home](../../templates/README.md#who-writes-what) in `spec/`.
3. Before changing a rule, list what it touches. Keep IDs stable.
4. Run the checks below and report what they say.
5. To split the work, follow [parallel delivery](../../docs/WORKFLOW.md). Someone who receives one lane starts at its section in `spec/HANDOFF.md`.

### Without skill discovery

For any other agent, a chat with access to the files, or an agent that does not know the skill names:

1. Ask it to read `AGENTS.md`, then this file.
2. Name the file instead of the skill: "Read `skills/karsa-oracle/SKILL.md` and follow it. Scope a booking tool for two rooms." Links in that file start at its own folder.
3. Go on with the skill for the next file. [The starter pack](../../templates/README.md#who-writes-what) lists which skill writes which file.
4. End with `skills/karsa-handoff/SKILL.md`, and start the next session with the same file and the words "resume from `spec/HANDOFF.md`".

You can do the same steps yourself. They are plain Markdown. [Agent support](../../docs/AGENT_SUPPORT.md) lists what was tested with which agent.

## Commands

Run them from the project folder. Node 20 or later is needed. The first command runs the others that only read and says what it did not run. The contract and the links need the packages of the third line.

```sh
node cli/main.mjs check .                                  # setup, prompts, canvas, links, contract, handoff
node studio/build.mjs .                                    # fill the canvas after a change in spec/
npm ci --prefix tools/contract --ignore-scripts            # once per clone
node tools/trace/trace.mjs check spec                      # links between IDs
node tools/trace/trace.mjs impact BR-01 spec               # what a change of one ID touches
node tools/contract/contract.mjs check spec                # API contract and its examples
```

**The next three tools are optional.** A blueprint is complete without them. They need an HTTP server, a mock or a service.

Once a mock or a service runs, `node tools/provider/provider.mjs spec --url <its address>` replays the same cases on it. Write them as [the provider tests](../../docs/PROVIDER_TESTS.md) describe.

For screens that call the API, `node tools/client/client.mjs spec client` writes a typed client from the contract. See [the typed client](../../docs/CLIENT.md). `node tools/journey/journey.mjs spec` follows them on the mock and the service and compares both. See [journeys](../../docs/JOURNEYS.md).

A new project reports open points until the starter prompts in angle brackets are filled in. Remove sections and files that do not apply, as [the starter pack](../../templates/README.md#what-can-be-left-out) explains.

Visual work can use UI UX Pro Max, which is not part of this copy. `python3 scripts/uipro.py install` downloads the pinned release from npm. See [the upstream policy](../../docs/UPSTREAM.md).

## Update or remove

Run `init` again from a newer Karsa checkout. It replaces files here that nobody changed and leaves your own files alone. `manifest.json` records the version and a hash of every file. Commit it with the rest.

To take Karsa out, run `remove` from a Karsa checkout, first with `--dry-run`: `node <checkout>/cli remove .` It deletes only files that the manifest lists and nobody changed. Your own files and skills stay. The canvas in `blueprint/` needs this folder and stops working. Do not delete `karsa-*` folders by pattern, because a skill of your own can have such a name. See [the command line](../../docs/CLI.md#remove).

## License

This folder is under the [MIT license](../../LICENSE). Fonts, icons and UI UX Pro Max keep their own notices, in [the icon notice](../../studio/icons-license.txt), [the font notice](../../studio/fonts/geist-license.txt) and [the upstream notice](../../licenses/ui-ux-pro-max-MIT.txt). Files that came from [templates/](../../templates/) are under [MIT-0](../../templates/LICENSE), so your `spec/` and `blueprint/` need no notice.

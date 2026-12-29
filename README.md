# Karsa

**Plan a feature once. Build the client and server in parallel.**

Karsa is a repository of instructions, reusable specifications and worked examples for developers and coding agents. Start with a user decision, make the interface visible, then agree on what travels over the wire.

**0.1.0 · Foundation preview**  |  [Release notes](docs/RELEASE.md)  ·  [Gallery](examples/README.md)  ·  [Skills](skills/README.md)  ·  [Roadmap](docs/ROADMAP.md)  ·  [Contribute](CONTRIBUTING.md)

[![Animation of a prototype in five steps: the counter of a gear shop saves the last tent, a renter orders the same tent on a phone, is refused, takes other dates and receives a ticket](examples/lereng/pictures/race.gif)](examples/lereng/README.md#what-it-looks-like)

Two people want the last tent. The prototype plays the refusal and the way out before anyone writes the application. It comes from [Lereng](examples/lereng/README.md), one of six invented products in [the gallery](examples/README.md#what-they-look-like), each with pictures of its screens.

## Start with the Main Assistant

Consult before setting up a project or inside an existing one. Call `$karsa-assistant` in Codex or `/karsa-assistant` in Claude Code, or ask the agent to read [the assistant skill](skills/karsa-assistant/SKILL.md) from accessible source files. It selects relevant expertise without requiring hero knowledge or a full blueprint. A short consultation can end with an inline recommendation or brief; no init, repository creation or files are required. Use [discovery](skills/karsa-discovery/SKILL.md) directly if you only need to clarify the scope.

The [role index](skills/karsa-assistant/ROLES.md) maps ten professional responsibilities to canonical procedures. Oracle and Invoker remain directly callable, as do [functional skills](skills/README.md). The other eight are selectable by natural-language request through the assistant, not extra native commands. [Prior trials](docs/SPECIALIST_TRIALS.md) found no visible gain from the two hero entries; the concept remains and live assistant behavior is not yet established. No public identity or licensing decision is implied.

## Start your own project

1. Clone this repository next to your project and set the project up. It may be new or in use. Your own files are never overwritten.

   ```sh
   git clone https://github.com/href0/karsa.git
   node karsa/cli init my-project --dry-run
   node karsa/cli init my-project
   ```

2. Start Codex or Claude Code in the project and ask the Main Assistant for your intended outcome. Direct skill calls remain available.
3. Walk through a realistic failure as well as the happy path. Review design, permissions and API examples together.
4. Open `blueprint/index.html` to see the specification on the [studio canvas](studio/README.md) and draw the screens there.
5. Record the agreed revision in the handoff. Split work using the [parallel delivery guide](docs/WORKFLOW.md).

Skills are Markdown instructions read by an agent. [The command line](docs/CLI.md) copies them with the templates, the studio and the checks, and updates them later. It runs from this checkout and is not published. Default init provisions the pinned design reference in an isolated staging directory; use --no-upstream only for nonvisual/offline setup. No automatic upgrade.

## Design upstream and credit

Karsa builds on [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) by **Next Level Builder** for visual direction, typography, color and interaction guidance. Karsa adds component review, interactive prototypes and a shared specification for frontend, backend and QA. Read the [vision](docs/VISION.md), [references](docs/REFERENCES.md) and [decisions](docs/DECISIONS.md).

UI UX Pro Max is distributed under the [MIT license](licenses/ui-ux-pro-max-MIT.txt), copyright (c) 2024 Next Level Builder. See [third-party notices](THIRD_PARTY_NOTICES.md) for attribution and licensing boundaries.

## Codex and Claude Code

Both tools use the same [skills](skills/README.md), [review rules](rules/README.md) and [instructions](AGENTS.md) through repository symlinks. Start in a Git checkout with symlink support. See [setup and verification](docs/AGENT_SETUP.md) for this repository and [agent support](docs/AGENT_SUPPORT.md) for your own project, with what was tested in which version.

### Set up design recommendations

From the repository root, with Python 3.10+, Node 20+ and npm, run

```sh
python3 scripts/uipro.py install
python3 scripts/uipro.py check
```

The [adapter](docs/UPSTREAM.md) stages both official npm CLI templates and installs one shared pinned copy, with local native aliases in initialized projects. Local check works offline; freshness is a separate command. Run `$karsa-upstream` in Codex or `/karsa-upstream` in Claude Code before rendered visual work. Without valid task-specific evidence, stop affected visual output unless the owner explicitly authorizes fallback. Restart a session if native registration changed.

## Resume development

Start with [agent instructions](AGENTS.md), [the current checkpoint](docs/HANDOFF.md) and [tracking issue #1](https://github.com/href0/karsa/issues/1). The [delivery plan](docs/PLAN.md) maps dependencies and verification. [Project instructions](docs/PROJECT_INSTRUCTIONS.md) provide a short prompt for a fresh session.

## See where this is heading

[Lereng](examples/lereng/README.md) is a hand-built blueprint of the intended result. One canvas holds the brief, rules, components, nine screens, API contract and tests of a gear rental shop. Open [the studio](examples/lereng/studio/index.html) from a local checkout, change a design token, then play the race for the last tent.

![Lereng studio with two counter screens on a canvas and an inspector on the right](examples/lereng/preview.jpg)

## Put your project on a canvas

The [studio](studio/README.md) is that canvas for any project. It reads the Markdown, OpenAPI and token files you already write from the [templates](templates/) and opens from disk. [Rantang](examples/rantang/README.md), a team lunch list, is the smallest complete example. [Team expenses](examples/expenses/README.md) adds a second phone, a denied self-approval and a safe repeat. Search all examples in [the gallery](examples/README.md).

## Try Raka POS

A cashier records a sale on credit. The warehouse ships it before the owner collects payment. Follow one order through [business rules](examples/raka-pos/PRD.md), [screens](examples/raka-pos/DESIGN.md), [OpenAPI](examples/raka-pos/openapi.yaml) and [acceptance checks](examples/raka-pos/TESTS.md).

```sh
git clone https://github.com/href0/karsa.git
cd karsa
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local gallery](http://127.0.0.1:8000/examples/). Select Raka POS, choose **Simpan draft**, then **Bayar → Tempo**. Switch **Kasir** to **Gudang** to ship the order. Switch to **Pemilik** to collect payment under **Piutang**. The Indonesian prototype resets on reload. It uses local demo data independently of the HTTP mock.

## Verify the example

Use Python 3.10+ and Node 20+. The mock and the reference service use the Python standard library. The checks need a few pinned npm packages and TypeScript, installed once per clone.

```sh
npm ci --prefix tools/contract --ignore-scripts --no-bin-links
npm ci --prefix tools/typescript --ignore-scripts
python3 scripts/check.py
python3 scripts/mock.py
```

In another shell run `curl -H 'X-Demo-Role: cashier' http://127.0.0.1:4010/orders/1049`. See [contract exercises](examples/raka-pos/README.md) for write operations and for the reference service that passes the same tests as the mock. Use [the contract rules](docs/CONTRACTS.md) to validate your own API and [provider tests](docs/PROVIDER_TESTS.md) to check any server of it. [The typed client](docs/CLIENT.md) connects screens to it before a service exists, and [journeys](docs/JOURNEYS.md) compare the same screens on the mock and the service. [The trace rules](docs/TRACEABILITY.md) show how to list what one changed rule touches.

[Product requirements](docs/PRD.md) · [Architecture](docs/ARCHITECTURE.md) · [Design principles](docs/DESIGN.md) · [Review rules](rules/README.md) · [Session handoff](docs/HANDOFF.md)

## License

Karsa is released under the [MIT license](LICENSE). Files in [templates](templates/) use [MIT-0](templates/LICENSE), so you can copy and change them without keeping a notice. Karsa's license puts no conditions on what you write with the skills, unless you copy a substantial part of Karsa's own MIT files into it.

Bundled fonts and icons keep their own licenses. See [third-party notices](THIRD_PARTY_NOTICES.md) and [what each license covers](docs/LICENSING.md).

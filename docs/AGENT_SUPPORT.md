# Agent support

How coding agents find, call and lose the Karsa skills in a project, how to work without that, and what was tested. For work on Karsa itself see [agent setup](AGENT_SETUP.md).

Karsa supports **Claude Code** and **Codex CLI**. For an installed project use [the command line](CLI.md). Before init, use an accessible checkout, an already available skill or the explicit files below; no global discovery is promised. Nothing below changes your personal settings.

## Find

| | Claude Code | Codex CLI |
|---|---|---|
| Reads | `.claude/skills/karsa-*/SKILL.md` and `CLAUDE.md`, which includes `AGENTS.md` | `.agents/skills/karsa-*/SKILL.md` and `AGENTS.md` |
| Start it | In the project folder or below it | In the project folder. Below it only inside a Git repository |
| What the model sees at the start | Name and description of each skill | **Only the names**, since [version 0.176.0](https://learn.chatgpt.com/docs/build-skills) |
| Look yourself | Type `/karsa` | Type `$karsa`, or run `codex debug prompt-input hello` |

Each of the 17 Karsa entries leads to the steps in `karsa/skills/`. Default init also provisions the separately licensed UI UX Pro Max pin with project-local relative directory aliases in both native skill folders. They resolve to the same canonical upstream skill and scripts; no duplicate datasets. If a skill does not show up, restart in the project folder and use the canonical paths. Structural readiness is not proof of client discovery.

## Call

Name the skill at the start of your message and add the task:

| Claude Code | Codex CLI |
|---|---|
| `/karsa-assistant Help me scope my idea` | `$karsa-assistant Help me scope my idea` |

The [Main Assistant](../skills/karsa-assistant/SKILL.md) is the default for product consultation. Oracle and Invoker remain direct native calls, and any [functional skill](../skills/README.md) can be called by name. Ask the activated assistant to use a role such as Bane for regression. The other eight roles have profiles, not native commands. For a short intake, name the problem and ask for advice only; the discovery procedure can finish with a brief in chat without init or any file edits. For portable handoff, paste the approved brief or relevant decisions and the requested task. Examples (when native discovery is available):

| Claude Code | Codex CLI |
|---|---|
| `/karsa-handoff Export one prompt for a mobile mockup from this approved brief; do not render or write files.` | `$karsa-handoff Export one prompt for a mobile mockup from this approved brief; do not render or write files.` |

With an existing approved brief, skip discovery unless a material blocker remains. A direct functional call such as `/karsa-product` or `$karsa-product` with an agreed scope remains a documented supported entry, without first invoking the assistant. Auto-selection remains unverified; do not rely on it. To show Codex descriptions for one session, start it with `codex --disable omit_skill_descriptions`.

## Work without skill discovery

- Before init or in the Karsa checkout, ask the agent to read `skills/karsa-assistant/SKILL.md` from the accessible checkout or GitHub revision. No project setup or global install is necessary.
- In an initialized project, read the project's instructions and `karsa/skills/karsa-assistant/SKILL.md`. Existing user instructions are not overwritten by setup; explicitly open the file when necessary.
- Follow relative links from the canonical file: the [role index](../skills/karsa-assistant/ROLES.md), one selected profile and applicable procedure. Direct calls can instead open the canonical skill file by path: for discovery, use [karsa-discovery](../skills/karsa-discovery/SKILL.md) from the checkout, or `karsa/skills/karsa-discovery/SKILL.md` in an initialized project. With no filesystem, supply the accessible assistant, index, selected profile/procedure and relevant rules as text; flag missing evidence.
- For saved work, use the [handoff procedure](../skills/karsa-handoff/SKILL.md) and the target project's checkpoint. For portable export, say “Read `skills/karsa-handoff/SKILL.md` from the accessible checkout (or `karsa/skills/karsa-handoff/SKILL.md` in this initialized project). Use Portable export with the approved brief below; return one prompt only and do not execute it.” If neither file nor skill is available, paste the self-contained exported prompt as plain text; no setup or hidden chat access required. For advice or prompt-only work no file or init is required.

## Remove

Use `remove` of [the command line](CLI.md#remove), from a checkout of Karsa. The first line only shows what would go:

```sh
node karsa/cli remove my-project --dry-run
node karsa/cli remove my-project
```

It removes the validated generated upstream copy and exact managed relative aliases, then deletes what the core setup wrote and nobody changed. Modified/unmanaged upstream content is preserved. Your own skills stay, also one whose name starts with `karsa-`, and so does every file of Karsa that you edited. It names those files, and packages that were installed later. Then it lists each line in `AGENTS.md`, `CLAUDE.md`, `spec/` and `blueprint/` that still mentions Karsa.

These four are never changed. In `AGENTS.md`, delete the lines about Karsa yourself and keep your own text around them. `spec/` stays readable without Karsa. The canvas in `blueprint/` does not open any more. Start a new session afterwards.

### Without Node or a checkout

Run these lines in the folder of your project. They move everything into a new folder, `karsa-removed/`, and delete nothing.

```sh
(
  set -e
  test -f karsa/manifest.json || { echo "No project with Karsa here. Nothing was moved."; exit 1; }
  mkdir karsa-removed karsa-removed/claude karsa-removed/agents
  for skill in karsa/skills/karsa-*/; do
    name=$(basename "$skill")
    for agent in claude agents; do
      if test -d ".$agent/skills/$name"; then mv ".$agent/skills/$name" "karsa-removed/$agent/"; fi
    done
  done
  for agent in claude agents; do
    entry=".$agent/skills/ui-ux-pro-max"
    if test -L "$entry" && test "$(readlink "$entry")" = "../../karsa/skills/ui-ux-pro-max"; then
      mv "$entry" "karsa-removed/$agent/"
    fi
  done
  mv karsa karsa-removed/
  grep -rnsE 'karsa/|karsa-' AGENTS.md CLAUDE.md spec blueprint || true
)
```

- **Your own skills stay**, also one whose name starts with `karsa-`. Only names from `karsa/skills/` are moved.
- **A checkout of Karsa is left alone.** It has no `manifest.json`, so the lines stop there.
- **Your changes to a file of Karsa** are in `karsa-removed/`, with every file you added to its folders. Take out what you want to keep, then delete `karsa-removed/`. If that folder exists already, the lines stop before they move anything.

The archived upstream aliases retain their original relative targets for restoration; they need not resolve inside the archive. The last line lists what still mentions Karsa. What is said above about your own files holds here too.

### Hide a single skill

| Agent | How |
|---|---|
| Claude Code | `{"skillOverrides": {"karsa-audit": "off"}}` in the project's `.claude/settings.json` |
| Codex CLI | Only in your personal configuration. The same entry in the project's `.codex/config.toml` had no effect |

Do not delete the files of a single skill. `check` reports them as missing, and the next `init` creates them again.

## What was tested

Historical 16-entry baseline only, all on 2026-12-25 on Linux, in a cloud computer, with projects set up from this repository.

| Case | Claude Code 2.1.358 | Codex CLI 0.180.0 |
|---|---|---|
| Finds all 16 skills in the project folder | Yes, with descriptions | Yes, names only |
| Finds them in `spec/` of a Git repository | Yes | Yes |
| Finds them in `spec/` without Git | Yes | **No** |
| Loads `AGENTS.md` | Yes | Yes |
| Loads the right skill for each of the 16 names | Yes | Yes |
| Reads the steps and writes `spec/PRD.md` and `spec/HANDOFF.md`, and a second session reads the note | Yes, with `--permission-mode acceptEdits` | Yes, with `--sandbox workspace-write` |
| Lists no Karsa skill after the removal, with `remove` and with the shell lines, and keeps the project's own skill and files | Yes | Yes |
| Finds and loads the skills in a clone of Karsa itself | Yes, and loads the review rules | Yes, and is told to read the review rules |
| Duration of all cases | About 10 s | About 20 s |
| **A real model follows the skills** | Not tested in the installed client. See the hosted run below | **Not tested** |

**In these cases a script answered in place of the model.** The clients were real and unchanged, but not signed in. The table shows what they find, send, read and write. It does not show that a model picks a skill or follows it well. For client/discovery changes, repeat this separately authorized scripted-client check; do not repeat it for instruction-only stabilization. It takes about half a minute and needs no account:

```sh
node scripts/try_agents.mjs claude=claude codex=codex
```

### A real run from discovery to handoff

Two new sessions of hosted Claude Code agents (client 2.1.358) worked on one new project, one after the other. The second knew only the files.

| | Session 1 · `/karsa-oracle` with a short brief | Session 2 · `/karsa-handoff` with two answers of the owner |
|---|---|---|
| Discovery | The agent's skill list did not hold the project's skills. Calling the name gave "Unknown skill" | Not tried. The agent opened the files directly |
| Way in | The links in `AGENTS.md` | The same |
| Result | Scope draft and six open decisions in PRD.md, no invented requirement IDs, a next action in HANDOFF.md | Matched the answers to two of the six decisions, recorded them, and stopped because the scope was not agreed yet |
| Checked by the agent | Trace, contract and canvas checks, with their failures explained | Twelve claims of the handoff against the files. One was out of date and corrected, one was not tested |
| Duration and tool calls | 138 s, 12 | 94 s, 10 |

So the way without discovery works for this agent, and the handoff carried the state. It is one run with one brief, prompted to log what it did, and not a measure of quality. The brief and the owner's answers were written for the test.

The run also showed four rough edges. All are dealt with since. The run was not repeated.

- `AGENTS.md` of a new project did not say what to do when a skill name is unknown.
- It sent open decisions to HANDOFF.md, while their home is PRD.md.
- The trace check cannot pass during discovery. Replacing the example requirement in PRD.md leaves its ID in the other starter files, so an honest first draft failed in more places than the untouched starter. It still does not pass, but it now says "not filled in yet" and ends with [its own exit code](TRACEABILITY.md#for-scripts) as long as nothing else is wrong.
- HANDOFF.md had lanes for frontend, backend and QA, but none for work that waits for its owner. It has a section for that now.

### #95 foundation evidence

The 17-entry inventory and ten profile paths are checked structurally and through managed packaging; see the #95 PR for exact results. The earlier scripted-client trial is not repeated under #95 because it substitutes a model. Native client invocation, automatic selection, consultation quality and usage savings remain unverified for the new entry. No global installation or client configuration change.

### Not tested

- Codex with a real model, and a signed-in installed Claude Code
- macOS, Windows and WSL. The files are plain and need no links. The shell lines for the removal are for a Unix shell and were run with Dash and Bash
- The menus behind `/` and `$`, the question whether to trust a folder, the desktop apps, editor extensions and the web versions of both clients
- Whether a model picks the right skill without being told its name
- Every other agent. Some read `AGENTS.md` or `.agents/skills`, but none was tried. Use the way without discovery
- Actual native invocation and model compliance for the #106 project-local upstream aliases. Deterministic path verification is not invocation evidence. The canonical path remains usable directly.

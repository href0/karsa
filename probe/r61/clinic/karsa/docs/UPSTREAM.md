# Upstream policy

[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) by Next Level Builder is Karsa's design reference. Karsa supports Codex and Claude Code only. Use Python 3.10+, Node 20+ and npm from the repository root. In a project set up with [the command line](https://github.com/href0/karsa/blob/main/docs/CLI.md) the same commands start with the toolkit folder. The agent links and `scripts/check.py` below exist in the Karsa repository only.

## Commands

| Command | Behavior |
|---|---|
| `python3 karsa/scripts/uipro.py check` | Compare a fresh public npm latest lookup with the locked release and local installation. Exit nonzero on missing, stale, modified or unverifiable state. |
| `python3 karsa/scripts/uipro.py sync` | Resolve npm latest, stage both agent templates, test design search, install one shared skill and refresh the tracked npm pins if necessary. |
| `python3 karsa/scripts/uipro.py install` | Reproduce the pinned CLI release with npm ci. This may need network access for uncached dependencies. No freshness claim. |

Latest means the npm latest tag of [ui-ux-pro-max-cli](https://www.npmjs.com/package/ui-ux-pro-max-cli) at check time. GitHub main can contain changes that have not shipped. The executable is called uipro. Avoid the older uipro-cli package. Running init or update alone uses the assets in the installed CLI and cannot establish freshness.

## How the adapter works

1. Read the exact dependency in [package.json](../tools/uipro/package.json) and integrity metadata in [package-lock.json](../tools/uipro/package-lock.json). Use isolated staging and disabled npm lifecycle scripts. The executable itself and its dependencies still run as code.
2. Run `uipro init --ai codex --offline` and `uipro init --ai claude --offline` in separate temporary projects. The offline flag selects bundled assets. No global install, Git submodule or personal configuration is needed.
3. Select only ui-ux-pro-max. Normalize the top heading and the equivalent .claude/skills/ path to .agents/skills/. Compare both trees before sharing. If they diverge, inspect the new templates. Keep the previous installation intact on validation failure.
4. Install into the ignored karsa/skills/ui-ux-pro-max directory. Both [agent links](https://github.com/href0/karsa/blob/main/docs/AGENT_SETUP.md) point to karsa/skills/. Keep the license in the generated folder. The local marker describes the package, integrity and installed content digest. It detects accidental edits. Use a clean pinned reinstall for independent reproduction.
5. Review changes to the npm manifest and lock together. Recheck [the upstream license](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/LICENSE) on upgrades. Commit reviewed pins and notices. Leave generated material untracked. Refresh other clones with install.

Do not run raw init in Karsa. The two agent directories share one target and the CLI can generate unrelated companion skills. Run just one sync at a time. If another tool has installed or edited the same directory, move it to a safe separate location after reviewing the changes. To roll back, restore the reviewed pin pair from the previous revision, then run install. To remove the generated copy, move only karsa/skills/ui-ux-pro-max outside the repository after checking its marker. Keep the agent links.

## Verification

Run the local checks and then try a design query.

```sh
python3 scripts/check.py
python3 karsa/scripts/uipro.py check
python3 -B karsa/skills/ui-ux-pro-max/scripts/search.py "wholesale POS cashier keyboard high density" --design-system -p "Raka POS"
```

Run [karsa-upstream](../skills/karsa-upstream/SKILL.md) once per visual task. In read-only or browser-only contexts report what was actually verified. A tracked lock alone does not establish that an agent ran the upstream search.

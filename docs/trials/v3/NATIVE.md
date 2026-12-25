# Run v3 natively

Steps for the owner's computer. They follow the [protocol](PROTOCOL.md). Each client gets its own work folder, plan and result folder. Do not mix them.

**On hold since 2026-12-25.** The owner chose hosted runs only. Native clients count as untested. The harness still evaluates 8b123bf, before the later changes to karsa-product and karsa-showcase.

## Before you start

- macOS, Linux or WSL with Git, Node and Python 3.9 or newer.
- Claude Code 2.1.259 or newer, signed in (`claude auth status`), or Codex CLI, signed in (`codex login status`). The flags were checked with Claude Code 2.1.358 and Codex CLI 0.180.0 without a sign-in. Both listed the Karsa skills in a runner copy. No signed-in run has been tried yet, so start with two runs.
- 40 runs per client use a lot of your plan. The hosted round used 6.77 million tokens including cached context, or about 170,000 per run.
- Do not open KEY.md or earlier results in the same client session. Runner copies already exclude them.

## Claude Code

```sh
git clone -b codex/blueprint-specialists https://github.com/href0/karsa karsa-v3
cd karsa-v3
python3 docs/trials/v3/trial.py prepare --client claude --work ~/karsa-v3-claude
python3 docs/trials/v3/trial.py native --work ~/karsa-v3-claude --model MODEL --limit 2
```

Replace MODEL with one exact model name and keep it for all 40 runs. Check that both runs say `done` and `skill discovered: True`. Then run the last command again without `--limit`, or with `--limit 8` to spread the work. It continues where it stopped. When it stops on a usage limit, run it again later.

## Codex

```sh
python3 docs/trials/v3/trial.py prepare --client codex --work ~/karsa-v3-codex
python3 docs/trials/v3/trial.py native --work ~/karsa-v3-codex --model MODEL --limit 2
```

Continue as above.

## Hand over the results

```sh
python3 docs/trials/v3/trial.py collect --work ~/karsa-v3-claude
python3 docs/trials/v3/trial.py collect --work ~/karsa-v3-codex
git add docs/trials/v3
git commit -m "Record native v3 runs (#31)"
git push
```

This writes anonymous texts and runs.json to `docs/trials/v3/8b123bf/claude-native` and `codex-native`. The harness masks your home folder and route names. Skim the texts before pushing, because the repository is public. Event logs, prompts and runner copies stay in the work folders. Keep them until the round is scored.

Then ask a new cloud session: "Continue href0/karsa issue #31 from GitHub. Score the native v3 runs with fresh blind reviewers." The reviewers must not see runs.json. `python3 docs/trials/v3/score.py FOLDER` applies the decision rule once scores.json is in place.

## What the runs may do

Claude Code runs may edit only their own copy and run `node` and `python3`. Anything else that needs approval is denied. Codex runs use the workspace-write sandbox without network. npm is set to offline. Neither uses a bypass mode. Your user-level Claude settings are not loaded, and Codex ignores your config.toml. Skills or an AGENTS.md installed for your whole Codex account can still be visible to both arms.

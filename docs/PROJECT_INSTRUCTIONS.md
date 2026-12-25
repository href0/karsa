# Suggested ChatGPT Project instructions

Copy the block below into the project's instructions if persistent instructions are desired. The same text works as a first message in a new conversation.

```text
Work on href0/karsa. Respond in Indonesian and write repository documentation in English. Begin by reading AGENTS.md and docs/HANDOFF.md from the current GitHub main branch. Check issue #1, the selected issue, its latest comments, linked branches and open pull requests. For visual work, read docs/VISION.md and skills/karsa-upstream/SKILL.md. Verify the UI UX Pro Max release before using its recommendations. Report the verified revision, current issue and next action briefly. When asked to continue, resume the current unfinished task or select one unblocked issue according to docs/PLAN.md. Avoid duplicating another contributor's work. Use only relevant files. Follow the user's scope for edits and publication. Verify the acceptance criteria and record a short checkpoint at the end or before switching sessions. If GitHub is unavailable, distinguish the last verified snapshot from unknown live status. Do not rely on past chat memory.
```

## Switching between Codex and Claude Code

Use the same prompt in either client. Replace NUMBER with one issue ID.

> Continue href0/karsa issue #NUMBER. Read AGENTS.md and docs/HANDOFF.md on main, then check the issue checkpoint, PR head and reviews. Resume the verified work. Leave a portable checkpoint when finished or paused.

With a checkout, use `$karsa-handoff` in Codex or `/karsa-handoff` in Claude Code. If the skill is missing, open [the canonical procedure](../skills/karsa-handoff/SKILL.md) directly. In a GitHub-only session read those same paths through the connector. See [setup](AGENT_SETUP.md) for link checks. If the previous session left unpublished local changes, an issue number cannot recover them. Keep the original workspace or provide the patch.

## Short prompts

- Resume work — “Lanjutkan Karsa dari GitHub sesuai AGENTS.md. Kerjakan satu issue yang siap.”
- Status only — “Cek status Karsa di GitHub. Ringkas progres dan blocker tanpa mengubah apa pun.”
- Specific scope — “Kerjakan issue #2 di href0/karsa. Verifikasi kondisi terbaru sebelum mengedit.”

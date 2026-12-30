---
name: karsa-upstream
description: Verify and use the pinned UI/UX Pro Max design reference before rendered design, component showcase, prototype or UI audit work in Codex and Claude Code.
---

# Verify the design source

## Inputs

Use the root of the project, [upstream policy](../../docs/UPSTREAM.md), the current task and its approved design constraints.

## Procedure

1. Before producing a rendered design, gallery, design system or other upstream-dependent visual output, verify local readiness with `python3 scripts/uipro.py check` or reuse valid evidence for the same local pin, digest, task and constraints. Default CLI init provisions the pin; it never upgrades to latest. For lightweight inline exploration, nonvisual work or read-only review, do not initialize or install by implication.
2. If missing, mismatched, modified, unmanaged or unusable, disclose the exact blocker and smallest recovery: rerun default init or use `python3 scripts/uipro.py install` with owner authorization outside init. Never overwrite unmanaged files. Do not produce a rendered visual or upstream-dependent output until ready, unless the owner explicitly authorizes independent/provisional fallback. A read-only review can report observed facts and limits without setup.
3. Remote freshness is independent: `python3 scripts/uipro.py freshness` is optional when recency matters. Unknown freshness, including DNS failure, does not block valid pinned local use. Only explicit owner authorization permits `python3 scripts/uipro.py sync`; inspect changed pins and notices. No registry lookup is required for nonvisual work or a focused revision with still-valid evidence.
4. Read the relevant canonical instructions in `skills/ui-ux-pro-max/SKILL.md`, then run `python3 -B skills/ui-ux-pro-max/scripts/search.py "product audience task constraints" --design-system -p "Project"` or reuse valid task-specific search evidence. If the search fails, readiness for that task is not established. Apply the [review procedure](../../docs/DESIGN_INTELLIGENCE.md); evaluate recommendations and limitations, reject irrelevant styles, and never silently replace accepted design decisions.
5. Report version, local verification time in UTC, query, relevant recommendations, decisions and limitations, including freshness unknown if not queried. Native paths are verified structurally; restart active sessions if registration changed. Do not claim live discovery or model compliance from filesystem evidence.

## Deliverables

Report source evidence and gaps inline unless authorized saved design work calls for DESIGN.md; follow its editor's ownership. The generated reference in `skills/ui-ux-pro-max/` is an output only of default provisioning or authorized installation/sync. The two pin files in `tools/uipro/` change only after an authorized upgrade.

## Completion check

For required visual work, both native paths resolve to one valid pinned source and relevant canonical instructions and task-specific search evidence were used, or explicit owner fallback authorization is recorded. Keep attribution and the upstream license with any redistributed substantial portion. No readiness or usage claim from a lock alone.

---
name: karsa-upstream
description: Check, install or refresh the UI/UX Pro Max design reference for Karsa before visual design, component showcase, prototype or UI audit work in Codex and Claude Code.
---

# Verify the design source

## Inputs

Use the root of the project, [upstream policy](../../docs/UPSTREAM.md), the current task and its approved design constraints.

## Procedure

1. At the start of a visual task run `python3 scripts/uipro.py check` once or reuse still-valid task-scoped evidence for the same locked/local version and check time. A changed source, pin or installation invalidates the relevant evidence. A read-only review reports stale, missing or unverifiable state without changing it. Skip registry work for unrelated backend or documentation tasks.
2. If it is missing, install with `python3 scripts/uipro.py install` only when needed and authorized; otherwise disclose the missing prerequisite. If it is outdated, say so and go on with it. Run `python3 scripts/uipro.py sync` only for an explicitly authorized upgrade, then inspect the changed pins and notices before committing. Never replace unmanaged files. Do not run an unscoped init in this checkout.
3. If the check cannot reach npm, report freshness as unknown. If installation fails or is not authorized, continue independent review using recorded decisions, flagging any source-dependent recommendation as blocked or provisional. Do not claim upstream usage without running it.
4. For upstream-based recommendations when the verified or pinned source is available, run `python3 -B skills/ui-ux-pro-max/scripts/search.py "product audience task constraints" --design-system -p "Project"` with a sanitized, descriptive query. Apply the [review procedure](../../docs/DESIGN_INTELLIGENCE.md). Never silently replace an accepted design.
5. Report version, verification time in UTC, query, relevant recommendations, decisions and any limitation. A fresh session may be needed to register a newly installed native skill. The search script works directly after install.

## Deliverables

Report source evidence and gaps inline unless authorized saved design work calls for DESIGN.md; follow its editor's ownership. The generated reference in `skills/ui-ux-pro-max/` is an output only of authorized installation or sync, and the two pin files in `tools/uipro/` change only after an authorized upgrade.

## Completion check

Both agent paths resolve to the same generated skill. Report either a verified npm release, an explicitly pinned run with unknown freshness, or a blocker. Keep attribution and the upstream license with any redistributed substantial portion.

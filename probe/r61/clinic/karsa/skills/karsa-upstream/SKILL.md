---
name: karsa-upstream
description: Check, install or refresh the UI/UX Pro Max design reference for Karsa before visual design, component showcase, prototype or UI audit work in Codex and Claude Code.
---

# Verify the design source

## Inputs

Use the Karsa repository root, [upstream policy](../../docs/UPSTREAM.md), the current task and its approved design constraints.

## Procedure

1. At the start of a visual task run `python3 karsa/scripts/uipro.py check` once. A read-only review may report a stale or missing installation without changing it. Skip registry work for unrelated backend or documentation tasks.
2. For an authorized setup or implementation, if missing or outdated run `python3 karsa/scripts/uipro.py sync`, then repeat the check. Never replace unmanaged files. Inspect changed pins and notices before committing. Do not run an unscoped init in this checkout.
3. If the check cannot reach npm, report freshness as unknown. For reproducible work use `python3 karsa/scripts/uipro.py install` with cached or accessible dependencies. If installation fails, continue independent review using recorded decisions. Do not claim upstream usage without running it.
4. For recommendations run `python3 -B karsa/skills/ui-ux-pro-max/scripts/search.py "product audience task constraints" --design-system -p "Project"` with a sanitized, descriptive query. Apply the [review procedure](../../docs/DESIGN_INTELLIGENCE.md). Never silently replace an accepted design.
5. Report version, verification time in UTC, query, relevant recommendations, decisions and any limitation. A fresh session may be needed to register a newly installed native skill. The search script works directly after install.

## Deliverables

The generated reference in `karsa/skills/ui-ux-pro-max/` and, after a sync, the two pin files in `karsa/tools/uipro/`. Record the version, the query and the decisions it changed in DESIGN.md of the target project. For a read-only review report them inline.

## Completion check

Both agent paths resolve to the same generated skill. Report either a verified npm release, an explicitly pinned run with unknown freshness, or a blocker. Keep attribution and the upstream license with any redistributed substantial portion.

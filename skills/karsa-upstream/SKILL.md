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
4. Read the relevant canonical instructions in `skills/ui-ux-pro-max/SKILL.md`, then query [from the brief](#query-from-the-brief) or reuse valid task-specific search evidence. If the search itself fails, readiness for that task is not established. Results that do not fit the product do not stop the visual work: after the second query take what fits, record the rest as rejected and continue with clearly labeled general guidance. Apply the [review procedure](../../docs/DESIGN_INTELLIGENCE.md); evaluate recommendations and limitations, reject irrelevant styles, and never silently replace accepted design decisions.
5. Report version, local verification time in UTC, query, relevant recommendations, decisions and limitations, including freshness unknown if not queried. Native paths are verified structurally; restart active sessions if registration changed. Do not claim live discovery or model compliance from filesystem evidence.

### Query from the brief

1. Before searching, derive four facts from the brief: product type, audience, platform and mood, such as "responsive web app for phone and desktop, parents of school children, calm and plain". The platform is a responsive web app from desktop to mobile unless the brief names one kind of device. Write the query in English with synthetic context only, never names or private data.
2. Run `python3 -B skills/ui-ux-pro-max/scripts/search.py "<facts>" --design-system -p "<Project>"`. Its pattern always comes from the landing-page table. For a landing page or marketing site use it as returned; for an app that people use every day record it as rejected and keep only its style, palette and type as candidates.
3. For an app, anchor on the closest product type that the dataset holds, by its exact name, never the user's own domain word: for example "Booking & Appointment App", "CRM & Client Management", "Inventory & Stock Management", "Invoice & Billing Tool", "Calendar & Scheduling App", "Personal Finance Tracker", "LMS (Learning Management System)" or "Logistics/Delivery" (all names are in `skills/ui-ux-pro-max/data/products.csv`). Run `search.py "<that name>" --domain product -n 1` and use its styles, dashboard style and palette focus, never its landing pattern.
4. Query `style`, `color` and `typography` each on its own with `"<product type> dashboard admin daily-use app, not landing page, <mood>"`, and `ux` with the main task and the platform, so the direction does not rest on the `--design-system` answer alone.
5. When the answers still target another kind of product after one rewrite, record "upstream gave no app pattern" and continue with clearly labeled general guidance.
6. Keep a direction record: each recommendation (pattern, style, palette, type, UX rules) as taken, adapted or rejected, with a one-line reason and its origin, upstream or the agent's own. Write it to the Direction record of DESIGN.md for saved work; otherwise put it beside the mockup.

## Deliverables

Report source evidence and gaps inline unless authorized saved design work calls for DESIGN.md; follow its editor's ownership. The generated reference in `skills/ui-ux-pro-max/` is an output only of default provisioning or authorized installation/sync. The two pin files in `tools/uipro/` change only after an authorized upgrade.

## Completion check

For required visual work, both native paths resolve to one valid pinned source and relevant canonical instructions and task-specific search evidence were used, with the query and a direction record that names what was taken, adapted or rejected, or explicit owner fallback authorization is recorded. Keep attribution and the upstream license with any redistributed substantial portion. No readiness or usage claim from a lock alone.

---
name: karsa-design-system
description: Propose a visual direction, a complete mockup or other reviewable preview, semantic tokens and reusable component behavior, refining from everyday feedback while keeping visual approval separate. Procedure behind karsa-invoker; also works directly.
---

# design system

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and applicable [review rules](../../rules/README.md). Direct use requires no assistant or Invoker activation, project setup or saved files. Treat unconfirmed details as assumptions and preserve earlier decisions unless current evidence or an explicit revision changes them.

For visual work, run or reuse [karsa-upstream](../karsa-upstream/SKILL.md) once per task alongside the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md), as a prerequisite to rendered previews or design-system output. Require valid local pin, canonical instructions and task-specific search evidence or explicit owner fallback authorization; unknown freshness alone is not a blocker.

## Inputs

Agreed actor, primary user tasks, concrete sample data, device and domain constraints, brand assets, rejected alternatives and unresolved questions (inline or from existing specification files). Preserve the user’s language and carry context forward without repeating intake, spawning agents or asking the user to switch skills.

## Procedure

1. Compare plausible directions against task frequency, information density, device, reading order and error cost, starting from the [upstream direction record](../karsa-upstream/SKILL.md#query-from-the-brief). Translate design language into user outcomes (such as seeing remaining budget first versus recording a transaction in one tap) instead of requiring the user to choose components, colors or layout systems before seeing a proposal. Reject irrelevant upstream suggestions with a short reason.
2. When the preferred direction is clear, render one recommended direction. Show two focused alternatives only when a consequential difference matters or the user asks, reusing the same content, sample data and scope; avoid multiple full prototypes to settle one choice. For a new product or a short brief the reviewable artifact is the [complete mockup](#complete-mockup); for a focused revision, deliver the lightest genuinely reviewable visual artifact that shows the change. State what the user can do and one trade-off. A text description alone does not count as a rendered mockup; if rendering or inspection is unavailable, report exactly what is missing and offer a portable next step without claiming approval.
3. Choose a direction with the reviewer or label it provisional; map semantic roles to color, type, spacing and shape when relevant. For saved design-system work, record flows and new components in DESIGN.md (or inventory an existing interface in COMPONENTS.md) with family, named variants, sizes and applicable states (enabled, focus, busy, empty, invalid, disabled). When a design system, reusable component set or token edit is in scope with a rendered preview, capture starting values (including local overrides), test one semantic token edit in a disposable copy across supported themes against affected and unaffected controls, then restore and verify starting values; skip this token check for lightweight mockups without a token system. Do not require a full design system, PRD or setup when a light visual preview answers the decision.
4. Keep appearance and behavior decisions separate. Record what was shown, revision (or stable artifact description), decision owner, accepted parts, requested changes and unreviewed parts (inline before setup, or in DESIGN.md when saved—no new approval engine or extra file). Before production code in a set-up project, write the owner's approval of the complete mockup as `Mockup approved:` in the Review of DESIGN.md: the date (YYYY-MM-DD), the owner and the mockup revision, or their explicit choice to build without it. `check` warns when code exists without it. Scoped praise (such as liking a color) accepts only that preference; silence, a passing build or asking to see the flow approves nothing beyond its scope and never authorizes production code. Stop at the reviewable artifact and targeted feedback for mockup-only requests; hand off task-level behavior and recovery to [prototype](../karsa-prototype/SKILL.md) only when interactive behavior is requested.
5. Apply feedback in everyday language as a focused change without altering unrelated rules or rebuilding from scratch. Explain what changed and what stayed fixed, reuse the same sample data, preserve unrelated approvals (such as chosen palette and unaffected components) and reopen only decisions affected by a rule or navigation change (tracing affected IDs when a specification exists). Show the updated result before seeking confirmation of the changed parts.
6. Evaluate hierarchy, readable spacing, contrast, meaningful labels, keyboard order, visible focus, target usability, narrow layout, zoom, non-color text cues, error prevention and recovery proportionally to the artifact. Record viewport and actual product width, clipping, unresolved gaps and checks not performed, distinguishing browser observations from design recommendations.

### Complete mockup

What the owner approves before anything real is built. It shows:

- **Screens.** Every screen that the brief or the PRD implies, for every role, including whoever runs or manages the group.
- **States.** For each screen the states a person can meet: realistic sample data, empty, refused (a rule or a deadline that has passed), offline or a lost answer, no permission or an unknown link, and calendar states such as a holiday or a weekend when dates matter. Mark a state that does not apply with its reason instead of leaving it out.
- **Direction.** One chosen direction throughout, with palette, type, spacing and shape taken from the direction record. A framework default palette (such as Tailwind blue `#2563EB`), the system font and white rounded cards with no stated reason are the generic look of an AI-made page; use them only where the direction record gives the reason.
- **Notes.** Under the mockup: the line of assumptions, what it covers, what is still missing, and the question for approval.

Deliver it as one standalone file, `mockup.html`, in the folder of the project or the current folder: no network, readable at 360 px on a phone. A recommended typeface that would need a font service is embedded in the file where its license allows, or replaced by a named substitute chosen for the direction and recorded as adapted, never by the system font by default. It has a list of the screens and states and a way to switch role. Writing this one file is part of showing the mockup and needs no separate permission, also before setup. Name its path in the reply and write nothing else until saved work is authorized. Where the environment shows an artifact inline, that artifact may replace the file. A project on the [studio](../../studio/README.md) may draw the screens in blueprint/views.js instead when the prototype is authorized.

## Deliverables

Before setup or for mockup-only review, deliver the complete mockup as mockup.html (or an inline artifact), named in the reply, or for a focused revision the lightest reviewable visual artifact, with a concise inline review record, without initialization or other file writes. For authorized saved design work, write or update applicable DESIGN.md, COMPONENTS.md and tokens.json only as their [authorized editor](../../docs/WORKFLOW.md#shared-files); otherwise propose contributions. Use the [starter files](../../templates/) when available, recording review status, viewport/width observations, gaps and design-source provenance in DESIGN.md. List changed paths and unresolved decisions.

## Completion check

For a new product the mockup covers every screen, role and listed state in one direction traced to the direction record. The reviewer can recognize their task in the reviewable visual artifact (or receives an explicit missing-renderer disclosure and portable next step), applicable components map to reusable primitives with non-color status labels, visual approval remains separate from behavior and production consent, and every unperformed check is explicit.

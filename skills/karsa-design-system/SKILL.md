---
name: karsa-design-system
description: Propose a visual direction, reviewable preview, semantic tokens and reusable component behavior, refining from everyday feedback while keeping visual approval separate. Procedure behind karsa-invoker; also works directly.
---

# design system

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and applicable [review rules](../../rules/README.md). Direct use requires no assistant or Invoker activation, project setup or saved files. Treat unconfirmed details as assumptions and preserve earlier decisions unless current evidence or an explicit revision changes them.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task (reusing Rubick’s design evidence when already collected). Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md), preserve upstream freshness, attribution and offline limits, and reject irrelevant upstream suggestions with a short reason.

## Inputs

Agreed actor, primary user tasks, concrete sample data, device and domain constraints, brand assets, rejected alternatives and unresolved questions (inline or from existing specification files). Preserve the user’s language and carry context forward without repeating intake, spawning agents or asking the user to switch skills.

## Procedure

1. Compare plausible directions against task frequency, information density, device, reading order and error cost. Translate design language into user outcomes (such as seeing remaining budget first versus recording a transaction in one tap) instead of requiring the user to pick components, colors or layout systems before seeing a proposal. Reject irrelevant upstream suggestions with a short reason.
2. If the preferred direction is clear, render one recommended direction. Show two focused alternatives only when a consequential difference matters or the user asks, reusing the same content, sample data and scope; avoid multiple full prototypes to settle one choice. Deliver the lightest genuinely reviewable visual artifact supported by the environment, describing what the user can do and one trade-off. A text description alone does not count as a rendered mockup; if rendering or inspection is unavailable, report exactly what is missing and offer a portable next step without claiming approval.
3. Choose a direction with the reviewer or label the choice provisional. Map semantic roles to color, type, spacing and shape. For saved specification work, write screen flows in DESIGN.md with what people see when done, list components of a new interface in DESIGN.md or inventory an existing interface by screen in COMPONENTS.md, giving each a family, named variants, sizes and applicable states (enabled, focus, busy, empty, invalid and disabled). Do not require a full design system, PRD or project setup when a light visual preview answers the current decision.
4. Keep appearance and behavior decisions separate. Record what was shown, revision (or stable artifact description), decision owner, accepted parts, requested changes and unreviewed parts (inline before setup, or in DESIGN.md when saved—no new approval engine or extra file). Scoped feedback such as liking a color accepts only that preference; silence, a passing build or asking to see the flow next never approves appearance, workflow behavior or production implementation. For a mockup-only request, stop at the reviewable artifact and targeted feedback; hand off task-level transitions and recovery to [prototype](../karsa-prototype/SKILL.md) only when interactive behavior is requested.
5. Apply feedback in everyday language as a focused change without altering unrelated rules or rebuilding from scratch. Explain what changed and what stayed fixed. Reuse the same concrete sample data, preserve unrelated approvals (such as chosen palette and unaffected components) and reopen only decisions affected by a rule or navigation change (tracing affected IDs when a specification exists). Show the updated result before seeking confirmation of the changed parts.
6. Evaluate hierarchy, readable spacing, contrast, meaningful labels, keyboard order, visible focus, target usability, narrow layout, zoom, text cues independent of color, error prevention and recovery. Record viewport and actual product width, clipping, unresolved gaps and checks not performed. Distinguish an observed browser check from a design recommendation.

## Deliverables

Before setup or for mockup-only review, deliver the lightest reviewable visual artifact and concise inline review record without project initialization or file writes. For authorized saved design work, write or update DESIGN.md, COMPONENTS.md and tokens.json in the target project using the relevant [starter files](../../templates/) when available, recording review status, viewport and width observations, gaps and design-source provenance in DESIGN.md. List changed paths and unresolved decisions.

## Completion check

The reviewer can recognize their task in the reviewable visual artifact (or has an explicit missing-renderer disclosure and portable next step), screen elements map to reusable components with non-color status labels, visual approval remains separate from behavior and production authorization, and every unobserved check is explicitly marked.

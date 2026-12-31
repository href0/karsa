# Working in this project

<What this project is, how to run it and how to test it>

## Specification

- Requirements, rules, design, the API contract and tests live in `spec/`. Screens are drawn in `blueprint/`.
- Read [the toolkit guide](../../cli/toolkit/README.md) before changing any of them, and follow [the review rules](../../rules/README.md).
- Start product consultation with [Main Assistant](../../skills/karsa-assistant/SKILL.md). Request a role by name through its [role index](../../skills/karsa-assistant/ROLES.md), or call [Oracle](../../skills/karsa-oracle/SKILL.md), [Invoker](../../skills/karsa-invoker/SKILL.md) or a [functional skill](../../skills/README.md) directly. Advice does not require editing the specification. A short brief gets a complete mockup in `mockup.html` first, and code waits for the owner's approval of it.
- If your tool does not list the `karsa-*` skills, open the linked files and follow them. Before rendered visual work or a design system/gallery, follow [upstream](../../skills/karsa-upstream/SKILL.md); local pinned readiness and task-specific evidence are required unless the owner explicitly authorizes fallback. No setup for advice or unrelated work.
- Keep open decisions and their answers in `spec/PRD.md`. Write an answer there in the same turn the owner gives it, without asking again, as [recording owner decisions](../../skills/karsa-assistant/SKILL.md#recording-owner-decisions) describes. Keep the state and next action in `spec/HANDOFF.md`. To continue earlier work, follow [Resume](../../skills/karsa-handoff/SKILL.md#resume).

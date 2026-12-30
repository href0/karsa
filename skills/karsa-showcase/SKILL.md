---
name: karsa-showcase
description: Build a browsable component gallery when reviewers need to inspect a visual system. Procedure behind karsa-invoker, the usual entry point. Also works on its own when named.
---

# showcase

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task as a prerequisite to rendering a gallery, including direct calls. Stop affected output if readiness/search is unavailable unless owner explicitly authorizes fallback. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Requested reviewable scope, available design tokens, component inventory and representative records (inline or saved).

## Procedure

1. For a requested gallery, give relevant components a family, variants, sizes and states. Use the component table of DESIGN.md or COMPONENTS.md when authorized saved inventory is in scope; reuse existing inventory otherwise. The shared studio groups and checks by these columns.
2. For an authorized gallery preview, render actual components side by side with every listed name, including disabled, invalid and pending controls. Show a realistic empty list, a refusal and a failure, each with a next step.
3. Let a reviewer try a component and start over on data of its own, never on the prototype's. In the shared studio add `try` to each component that has controls. Keep review controls distinct from product actions.
4. When a token changes, name the components that use it and at least one that does not.
5. When rendering/browser inspection is authorized and available, open the result locally and verify keyboard access, visible focus, a narrow width, readability and no broken asset paths. List every check that was not observed in a browser as unverified; stop at findings and disclose missing rendering for review-only or unsupported work.
6. Address a recommendation on approved tokens to their owner, not only to the person who proposed the change.

## Deliverables

Return the requested light reviewable gallery or findings without setup or writes when that is the scope. For authorized saved work, write or update DESIGN.md and tokens.json only when applicable and as their editor; otherwise propose changes. Draw the components in blueprint/views.js on the [shared studio](../../studio/README.md), or in showcase.html when the project does not use it, only with authorized ownership. Report missing rendering rather than claiming a gallery was reviewed. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A reviewer can locate a component, compare its states, reset the example and see which checks remain unverified.

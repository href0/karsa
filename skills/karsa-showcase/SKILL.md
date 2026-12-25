---
name: karsa-showcase
description: Build a browsable component gallery when reviewers need to inspect a visual system. Procedure behind karsa-invoker, the usual entry point. Also works on its own when named.
---

# showcase

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Design tokens, component inventory, representative records.

## Procedure

1. Give each component a family, its variants, sizes and states in the component table of DESIGN.md or COMPONENTS.md. The shared studio groups and checks the gallery by these columns.
2. Render actual components side by side with every listed name, including disabled, invalid and pending controls. Show a realistic empty list, a refusal and a failure, each with a next step.
3. Let a reviewer try a component and start over on data of its own, never on the prototype's. In the shared studio add `try` to each component that has controls. Keep review controls distinct from product actions.
4. When a token changes, name the components that use it and at least one that does not.
5. Open the result locally and verify keyboard access, visible focus, a narrow width, readability and no broken asset paths. List every check that was not observed in a browser as unverified.
6. Address a recommendation on approved tokens to their owner, not only to the person who proposed the change.

## Deliverables

Write or update DESIGN.md and tokens.json in the target project. Draw the components in blueprint/views.js on the [shared studio](../../studio/README.md), or in showcase.html when the project does not use it. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A reviewer can locate a component, compare its states, reset the example and see which checks remain unverified.

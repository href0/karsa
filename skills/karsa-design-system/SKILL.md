---
name: karsa-design-system
description: Define visual directions, semantic tokens and reusable component behavior for a product interface. Procedure behind karsa-invoker, the usual entry point. Also works on its own when named.
---

# design system

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Primary user tasks, device constraints and brand assets.

## Procedure

1. Compare two plausible directions against density, readability and task speed.
2. Choose a direction with the reviewer or label the choice provisional. Map semantic roles to color, type, spacing and shape.
3. Write the flows across the screens in DESIGN.md, each with what people see when it is done. List the components of a new interface in DESIGN.md. Inventory an existing interface by screen in COMPONENTS.md. Give each one a family, its named variants and sizes, and its states. Specify enabled, focus, busy, empty, invalid and disabled states where applicable.
4. Test long labels, zoom and keyboard order. Record unresolved accessibility gaps.

## Deliverables

Write or update DESIGN.md, COMPONENTS.md and tokens.json in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Screen elements map to reusable components and every status has a text label.

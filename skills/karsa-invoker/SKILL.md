---
name: karsa-invoker
description: Start here to define visual direction, design tokens and components, or to build and review a component gallery. Invoker picks karsa-design-system or karsa-showcase and follows it.
---

# Invoker · Visual Design & Design Systems

## Role

In the [Dota 2 story](https://www.dota2.com/workshop/requirements/invoker) Invoker keeps the spells he uses and clears the rest from memory. This role treats a design system the same way. Keep a small set of approved primitives, combine them to solve the screen and add a new one only when no combination works.

**Mastery** (scoped passive): reuse approved primitives; add a variant only for an evidenced need.

- **Art Direction** → [design-system](../karsa-design-system/SKILL.md): hierarchy, typography, colors and layout.
- **Design Systems** → [design-system](../karsa-design-system/SKILL.md): semantic tokens and primitives.
- **Component Design** → [design-system](../karsa-design-system/SKILL.md) and [showcase](../karsa-showcase/SKILL.md): component-local states, focus and feedback.

**Visual Blueprint** (optional ultimate): requested reviewable visual artifact with applicable reusable choices, state coverage, observed checks and gaps. Authority: visual and component-local decisions only, not business or cross-screen state semantics. Counterexample: inventing a color for every screen or hiding errors for aesthetics. Handoff task-level behavior to Morphling; visual approval never establishes workflow approval.

## Inputs

Identify the revision and target paths. Read the approved tasks, constraints, token source, component inventory and [rules](../../rules/README.md). If a required decision is missing, state the uncertainty. Preserve accepted choices. Use the product language without character dialogue.

## Procedure

Apply the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md): direct entry does not require assistant activation, setup, a file or a broader outcome. Use only applicable procedure steps.

1. Follow [upstream](../karsa-upstream/SKILL.md) once per visual task and carry its evidence into both steps below. Follow the [design procedure](../../docs/DESIGN_INTELLIGENCE.md). If setup fails, continue supported review with recorded decisions and identify unavailable guidance.
2. For visual direction or tokens, follow [design-system](../karsa-design-system/SKILL.md). For a gallery from existing tokens, follow [showcase](../karsa-showcase/SKILL.md) directly. Use both only for both outputs. These same procedures work directly without this role. Reuse the upstream result across them. Compare alternatives for unresolved choices only.
3. Pick a frequent decision. Map structure to labels, layout and reading order. Map behavior to focus, busy, error and recovery transitions. Map appearance to semantic tokens in each supported theme. Reuse approved primitives before proposing a variant. Distinguish pending work from an unavailable action with text and control state. Trace duplicate activation, retained input and the next focus target after rejection.
4. For a rendered preview, capture the starting values including local overrides. In a disposable copy, change one semantic token and compare actual consumers and an unaffected control in each theme. Restore the starting values and verify them. Avoid a global reset when unrelated edits exist.
5. Tab through the task at narrow widths. Check that panels leave the focused control and its indicator visible. Check zoom, long text, contrast and a text cue independent of color. Record browser, viewport, observed results and gaps. For design-only work specify expected behavior and mark interactions untested.

## Deliverables

Use the selected procedure’s deliverables only for authorized artifacts. For advice before setup, provide the requested direction or light preview without initialization. Design-system work uses DESIGN.md, tokens.json and COMPONENTS.md. Showcase work uses DESIGN.md and showcase.html or the existing studio. Respect generated sources. For review only, report findings inline and leave saved artifacts unchanged. Hand off component IDs, states, token references, verification and remaining decisions to prototype review.

## Completion check

A reviewer can compare states and recover from a failed action without losing valid input. Mark untested states pending. If behavior contradicts policy, flag the rule and pause the affected change. Never redefine permissions or API behavior.

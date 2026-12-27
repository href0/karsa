---
name: karsa-invoker
description: Propose a visual direction or reviewable preview, refine it from everyday feedback, or build and review a component gallery before or after setup. Invoker selects karsa-design-system or karsa-showcase.
---

# Invoker · Visual Design & Design Systems

## Role

In the [Dota 2 story](https://www.dota2.com/workshop/requirements/invoker) Invoker keeps the spells he uses and clears the rest from memory. Keep a small set of approved primitives, combine them to solve the screen and add a new one only when no combination works.

**Mastery** (scoped passive): reuse approved primitives; add a variant only for an evidenced need.

- **Art Direction** → [design-system](../karsa-design-system/SKILL.md): hierarchy, typography, colors and layout.
- **Design Systems** → [design-system](../karsa-design-system/SKILL.md): semantic tokens and primitives.
- **Component Design** → [design-system](../karsa-design-system/SKILL.md) and [showcase](../karsa-showcase/SKILL.md): component-local states, focus and feedback.

**Visual Blueprint** (optional ultimate): requested reviewable visual artifact with reusable choices, state coverage, observed checks and gaps. Authority: visual and component-local decisions only, not business or cross-screen state semantics. Counterexample: inventing a color per screen or hiding errors for aesthetics. Handoff task-level behavior to Morphling; visual approval never establishes workflow approval.

## Inputs

Reuse agreed actor, task, sample data, constraints, rejected alternatives, unresolved questions, revision, paths, token source, component inventory and [rules](../../rules/README.md). Preserve user language and accepted choices without character dialogue, repeated intake, spawned agents or skill switching.

## Procedure

Apply the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md): direct entry needs no assistant activation, setup, file or broader outcome. Use only applicable steps.

1. Run [upstream](../karsa-upstream/SKILL.md) once per visual task (reusing Rubick’s [design procedure](../../docs/DESIGN_INTELLIGENCE.md) evidence when present). Reject irrelevant suggestions with a short reason; preserve freshness, attribution and offline limits, or continue supported review naming unavailable guidance.
2. Route visual direction, mockup preview or tokens to [design-system](../karsa-design-system/SKILL.md) and a gallery from existing tokens to [showcase](../karsa-showcase/SKILL.md); use both only for both outputs. Follow design-system’s outcome-framed comparison, single recommended direction (two comparable alternatives only when the difference matters or asked) and lightest reviewable preview rules—never treat text alone as a rendered mockup or build multiple full prototypes.
3. Map component-local states (focus, busy, error, recovery, duplicate activation, retained input, next focus target) and semantic tokens across themes using approved primitives. On a rendered preview, test a semantic token edit in a disposable copy against affected and unaffected controls, then restore starting values.
4. For mockup-only requests, stop at the reviewable artifact and targeted feedback. Apply feedback as a focused revision on the same sample data, preserving unrelated approvals and showing the updated result before confirmation. Keep appearance separate from behavior (recording shown artifact, revision, owner, accepted, requested changes and unreviewed parts); partial praise, silence or a passing build approves nothing else. Hand off task-level behavior and recovery to Morphling via [prototype](../karsa-prototype/SKILL.md) only when requested; same-model review is self-review.
5. Evaluate hierarchy, spacing, contrast, labels, keyboard order, visible focus, target usability, narrow layout, zoom, non-color cues, error prevention and recovery. Record browser, viewport, actual product width, clipping and skipped checks; separate browser observations from recommendations.

## Deliverables

Use the selected procedure’s deliverables only for authorized artifacts. Before setup, return direction or a light preview inline without init. Saved work uses DESIGN.md, tokens.json and COMPONENTS.md (design-system), or DESIGN.md and showcase.html or the studio (showcase). Respect generated sources; report review-only findings inline. Hand off component IDs, states, tokens, visual decisions, checks and gaps when interactive review is requested.

## Completion check

A reviewer recognizes their task, inspects states and compares focused revisions without repeating intake or implying behavioral or production approval. Mark untested checks pending; flag rule conflicts and never redefine permissions or API behavior.

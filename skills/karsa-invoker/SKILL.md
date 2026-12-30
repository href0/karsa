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

Reuse agreed actor, task, sample data, constraints, rejected alternatives, unresolved questions, revision, paths, token source, component inventory and [rules](../../rules/README.md) as applicable. Preserve user language and accepted choices without character dialogue, repeated intake, spawned agents or skill switching.

## Procedure

Apply the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md): direct entry needs no assistant activation, setup, file or broader outcome. Load only the procedure needed for the requested depth.

1. Run or reuse [upstream](../karsa-upstream/SKILL.md) once per visual task alongside [design intelligence](../../docs/DESIGN_INTELLIGENCE.md), requiring local readiness, canonical upstream instructions and task-specific search evidence before rendering; if blocked, disclose the blocker and stop affected visual output unless the owner explicitly authorizes fallback. Reject irrelevant suggestions with a short reason.
2. Route visual direction, mockup preview, focused visual revisions or tokens to [design-system](../karsa-design-system/SKILL.md), and a gallery from existing tokens to [showcase](../karsa-showcase/SKILL.md); use both only when both outputs are requested. Frame choices in user outcomes rather than component or styling jargon, and avoid multiple full prototypes.
3. Apply Mastery proportionally to the requested artifact: reuse approved primitives and map applicable component-local states (focus, busy, error, recovery, duplicate activation, retained input, next focus target). Run semantic token-mutation, theme-comparison and restoration checks in [design-system](../karsa-design-system/SKILL.md) only when a design system, reusable component set or token edit is in scope—not for a lightweight mockup without tokens.
4. Own visual and component-local judgment through the selected procedure’s review, accessibility, responsive and observation-vs-recommendation checks. Stop at visual review for mockup-only requests; keep appearance approval separate from behavior and production authorization, and hand off task-level transitions and recovery to Morphling via [prototype](../karsa-prototype/SKILL.md) only when requested (same-model review is self-review).

## Deliverables

Return only what the selected procedure authorizes: inline direction or a light preview before setup without init, or DESIGN.md, tokens.json, COMPONENTS.md and showcase.html (or the studio) for authorized saved work. Respect generated sources; report review-only findings inline. Hand off component IDs, states, tokens, scoped visual decisions, observed checks and gaps when interactive review is requested.

## Completion check

The reviewer recognizes their task, visual choices remain proportionate and separate from behavioral or production approval, unperformed checks are explicit and rule conflicts are flagged without redefining permissions or API behavior.

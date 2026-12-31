---
name: karsa-invoker
description: Turn a short brief into a complete mockup for approval before anything is built, refine a visual direction from everyday feedback, or build a component gallery, before or after setup. Invoker selects karsa-design-system or karsa-showcase.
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

Reuse agreed actor, task, sample data, constraints, rejected alternatives, open questions, revision, paths, token source, component inventory and [rules](../../rules/README.md). Preserve user language and accepted choices without character dialogue, repeated intake, spawned agents or skill switching.

## Procedure

Apply the [shared boundaries](../karsa-assistant/SKILL.md): direct entry needs no assistant, setup or broader outcome. Load only the procedure the requested depth needs.

### Short brief

A short or layperson brief is enough. Do not open with questions. The first reply holds at most one line of assumptions that change the screens, the [query and direction record](../karsa-upstream/SKILL.md#query-from-the-brief), and the [complete mockup](../karsa-design-system/SKILL.md#complete-mockup) with a request for visual approval. Remaining questions, [hard limits](../karsa-discovery/SKILL.md#procedure) included, follow the mockup. Use [Oracle](../karsa-oracle/SKILL.md) only when the owner asks to discuss, or a missing answer would change the screens. Production code waits for the [approval](../karsa-assistant/SKILL.md).

### Steps

1. Run or reuse [upstream](../karsa-upstream/SKILL.md) once per visual task with [design intelligence](../../docs/DESIGN_INTELLIGENCE.md): local readiness, canonical instructions and task-specific search evidence before rendering. If blocked, disclose it and stop affected visual output unless the owner authorizes fallback. Reject irrelevant suggestions with a short reason.
2. Route direction, the complete mockup, focused revisions or tokens to [design-system](../karsa-design-system/SKILL.md), and a gallery from existing tokens to [showcase](../karsa-showcase/SKILL.md); both only when both are requested. Frame choices in user outcomes; avoid multiple full prototypes.
3. Apply Mastery proportionally: reuse approved primitives and map component-local states (focus, busy, error, recovery, duplicate activation, retained input, next focus target). Run the token-mutation, theme and restoration checks of [design-system](../karsa-design-system/SKILL.md) only when a design system, reusable component set or token edit is in scope.
4. Own visual and component-local judgment through the selected procedure's checks. Stop at visual review for mockup-only requests; appearance approval is not behavior or production approval. Hand task-level transitions and recovery to Morphling via [prototype](../karsa-prototype/SKILL.md) only when requested (same-model review is self-review).

## Deliverables

Return only what the selected procedure authorizes: the complete mockup as `mockup.html` or an inline artifact, named in the reply; inline direction or a light preview without init; or DESIGN.md, tokens.json, COMPONENTS.md and showcase.html (or the studio) for authorized saved work. Report review-only findings inline. For interactive review hand off component IDs, states, tokens, scoped visual decisions, checks and gaps.

## Completion check

A short brief gets the complete mockup in the first reply, not a list of questions. The reviewer recognizes their task, visual choices stay proportionate and separate from behavioral or production approval, unperformed checks are explicit and rule conflicts are flagged without redefining permissions or API behavior.

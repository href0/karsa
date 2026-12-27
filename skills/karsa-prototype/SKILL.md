---
name: karsa-prototype
description: Demonstrate and review interactive task flows, refusals, conflicts and safe recovery separately from visual approval before production implementation. Procedure behind Morphling; also works directly.
---

# prototype

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and applicable [review rules](../../rules/README.md). Direct use requires no assistant or Morphling activation. Run this procedure only when interactive task behavior is requested; mockup-only requests stop at [design-system](../karsa-design-system/SKILL.md) or [invoker](../karsa-invoker/SKILL.md).

Preserve existing visual decisions and [karsa-upstream](../karsa-upstream/SKILL.md) / [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) evidence when already collected; run upstream once only if this visual task has not checked it yet, keeping existing freshness, attribution and offline limits.

## Inputs

Agreed actor, task, concrete sample data, constraints, accepted visual direction and component decisions, rejected alternatives and unresolved questions—inline or from DESIGN.md, DOMAIN.md, accepted contract or mock and synthetic fixtures as applicable. Preserve the user’s language and carry the conversation forward without repeating intake, spawning agents or asking the user to switch skills.

## Procedure

1. Start from the most frequent or requested interactive task using the agreed visual decisions, role, sample data, identifiers and values across screens. Reuse accepted contract or mock procedures only when needed; avoid multiple full prototypes to settle one choice. Recalculate derived totals after edits.
2. Demonstrate the primary path, a meaningful refusal or conflict (such as a record changed elsewhere or permission denial) and safe recovery, retaining valid user input where applicable. Show pending and uncertain outcomes honestly and never show proof or saved confirmation before the action is confirmed. Explain any unsupported behavior.
3. Keep appearance and behavior decisions separate. Treat prior visual approval as leaving behavior open until demonstrated and confirmed. Record what flow was shown, revision (or stable artifact description), decision owner, accepted behavior, requested changes, unreviewed parts and simulation limits (inline before setup, or in DESIGN.md when saved—no new approval engine or extra file). Silence, passing checks or asking to see the next step never approves behavior or authorizes production implementation; same-model verification is self-review.
4. Apply feedback as a focused change on the same sample data, explaining what changed and what stayed fixed. When a business rule, confirmation policy or navigation change arrives, reopen only the affected flow, states and tests (tracing affected IDs where a specification exists), while preserving unrelated approvals such as chosen palette and unaffected components. Show the updated result before seeking confirmation of the changed parts.
5. Run the scenario from a fresh state and record the expected result, reset method and any existing deterministic prototype checks run. Evaluate hierarchy, readable spacing, contrast, meaningful labels, keyboard order, visible focus, target usability, narrow layout, zoom, error prevention and recovery; record viewport and actual product width, clipping and checks not performed, distinguishing browser observations from design recommendations. If rendering or inspection is unavailable, report exactly what is missing and offer a portable next step without claiming approval. State the limits of simulation clearly (not proof of production integration, real authentication, concurrency or persistence).
6. When the screens should call a mock or a service, write the client from the accepted contract and handle a lost answer as [the typed client](../../docs/CLIENT.md) describes. Keep a source inside the page so the review still works offline.

## Deliverables

Deliver the lightest reviewable interactive artifact at the requested depth (or an accurately labeled non-executable walkthrough and portable next step when rendering is unavailable). For authorized saved prototype work in a project, write or update DESIGN.md and build the flow in blueprint/views.js on the [shared studio](../../studio/README.md), or in prototype.html when the project does not use it; a generated client goes to client/api.js and client/api.d.ts. Use the relevant [starter files](../../templates/) when available. List changed paths, simulation limits and unresolved decisions. Stop before production implementation.

## Completion check

The flow is reproducible without private data or live transactions, demonstrates primary path, refusal or conflict and safe recovery with retained input and honest pending or confirmation states, keeps behavioral approval separate from visual approval and production consent, and explicitly names observed checks, missing checks and simulation limits.

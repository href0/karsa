---
name: karsa-prototype
description: Demonstrate and review interactive task flows, refusals, conflicts and safe recovery separately from visual approval before production implementation. Procedure behind the prototype role of karsa-assistant; also works directly.
---

# prototype

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and applicable [review rules](../../rules/README.md). Direct use requires no assistant or Morphling activation. Run only when interactive task behavior is requested; mockup-only requests stop at visual review ([design-system](../karsa-design-system/SKILL.md) or [invoker](../karsa-invoker/SKILL.md)).

Preserve existing visual decisions and [karsa-upstream](../karsa-upstream/SKILL.md) / [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) evidence when already collected; for new or revised rendered visual work require the same local readiness, canonical instructions and task-specific search evidence as direct visual calls, or explicit owner fallback authorization. Pure behavior review can reuse accepted appearance and report observed facts without setup. Unknown remote freshness is not a blocker.

## Inputs

Agreed actor, task, concrete sample data, constraints, accepted visual/component decisions, rejected alternatives and unresolved questions—inline or from DESIGN.md, DOMAIN.md, accepted contract or mock and synthetic fixtures as applicable. Preserve user language without repeating intake, spawning agents or skill switching.

## Procedure

1. Start from the primary or requested interactive task using agreed visual decisions, role, sample data and consistent IDs/values across screens. Reuse accepted contract or mock procedures only when needed; avoid multiple full prototypes to settle one choice. Recalculate derived totals after edits.
2. Demonstrate the primary path, a meaningful refusal or conflict (such as a record changed elsewhere or permission denial) and safe recovery, retaining valid input where applicable. Show pending and uncertain outcomes honestly and never show proof or saved confirmation before confirmed. Explain unsupported behavior.
3. Keep behavioral approval separate from prior appearance approval: treat behavior as open until demonstrated and confirmed. Record what flow was shown, revision (or artifact description), decision owner, accepted behavior, requested changes, unreviewed parts and simulation limits (inline before setup, or in DESIGN.md when saved—no new approval engine or extra file). Silence, passing checks or asking for the next step approves nothing else; same-model verification is self-review.
4. Apply feedback as a focused change on the same sample data, stating what changed and what stayed fixed. When a business rule, confirmation policy or navigation change arrives, reopen only the affected flow, states and tests (tracing affected IDs where a specification exists), preserving unrelated approvals such as palette and unaffected components. Show the updated result before seeking confirmation of the changed parts.
5. Run the scenario from a fresh state and record expected result, reset method and existing deterministic prototype checks. Verify task-level keyboard order, visible focus, narrow layout, error prevention and recovery (referring to [design-system’s visual and accessibility criteria](../karsa-design-system/SKILL.md#procedure) when layout or styling is also under review); record viewport, actual product width, clipping and checks not performed, distinguishing browser observations from design recommendations. If rendering or inspection is unavailable, report exactly what is missing and offer a portable next step without claiming approval. State simulation limits clearly (not proof of production integration, authentication, concurrency or persistence).
6. When screens call a mock or service, generate the client from the accepted contract and handle a lost answer per [the typed client](../../docs/CLIENT.md), keeping an in-page source so review still works offline.

## Deliverables

Deliver the lightest reviewable interactive artifact at requested depth (or an accurately labeled non-executable walkthrough and portable next step when rendering is unavailable). For authorized saved work, update DESIGN.md and build the flow in blueprint/views.js only within [authorized file ownership](../../docs/WORKFLOW.md#shared-files) on the [shared studio](../../studio/README.md) or prototype.html without it; generated client files go to client/api.js and client/api.d.ts. Use the [starter files](../../templates/) when available. List changed paths, simulation limits and unresolved decisions; stop before production implementation.

## Completion check

The flow reproduces primary path, refusal or conflict, safe recovery with retained input and honest pending/confirmation states without private data or live transactions; behavioral approval stays separate from visual approval and production consent, and checks performed, unperformed checks and simulation limits are explicit.

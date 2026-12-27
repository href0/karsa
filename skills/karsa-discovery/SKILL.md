---
name: karsa-discovery
description: Scope a personal problem, workflow or product through a short decision-driven conversation, before or after setup. Return an inline brief or an authorized saved scope. Can be called directly.
---

# discovery

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and applicable [review rules](../../rules/README.md). Direct use does not require assistant or Oracle activation.

## Inputs

The user's stated goal, requested outcome and delivery mode, existing answers or approved brief, available context and constraints. A project folder is optional.

## Procedure

1. Infer intent from context: a personal problem, internal workflow, client request, commercial idea, experiment or existing product. Ask about intent only if its answer changes the next decision; never present a mandatory category picker or technical questionnaire. Reuse approved context and go straight to the requested outcome if sufficient, including mockup-only, prototype-only and prompt-only requests.
2. Recover one recognizable real scenario from the person's account: who performs the task, what triggers it, the current workaround, the most costly friction or failure and an observable successful result. Use supplied facts first. Label gaps and illustrative sample data; do not invent a user's experience. Adapt the depth and vocabulary to the person and requested outcome.
3. For each remaining unknown, identify the next decision it affects and whether different answers would materially change the recommendation or commitment. Ask one focused question where possible, never more than three closely related per turn. Offer concrete choices when helpful, with room for another answer or uncertainty. Clarify core-flow decisions and costly commitments before dependent work; state reversible defaults for minor details. If the goal is vague, offer a concrete provisional direction for correction rather than an abstract questionnaire.
4. Recommend the smallest useful slice in ordinary language: explain why it fits the scenario, the strongest relevant downside, a viable alternative when it matters and what new information would change the advice. Challenge consequential risks, not taste. Distinguish user statements, observed evidence, inference, assumptions and proposed choices. A personal goal needs no market validation; do not introduce accounts, integrations or other scope without a reason. Detailed evidence research is outside this procedure.
5. If challenged, explain the rationale rather than reversing direction just to agree. Respect a feasible informed alternative and record the owner's reason; do not reopen settled choices without material new information or a scope change. If a choice violates accessibility, safety, feasibility or an approved rule, explain the concrete conflict, propose a safer feasible option and pause only dependent commitments. Do not infer approval from a question, silence or a proposal.
6. Stop asking once enough is known for the requested outcome. Summarize only material context; unknowns that do not block it may remain open or not needed. Preserve revised decisions, unaffected approvals and the next agreed action. Pass this context forward without another intake or requiring another hero. For agreed, requested requirements work, use [product](../karsa-product/SKILL.md); a consultation, visual direction or prompt-only request does not require that workflow.

## Deliverables

For discussion, give a concise inline brief: user, task and scenario, desired observable outcome, in-scope slice, exclusions, tentative defaults, open questions (with owner and affected decision when material), decisions and rationale, requested output and agreed next action. Separate proposals from explicit approvals and retain their revisions; keep unknowns visible, not fabricated. For prompt-only, carry the relevant context into the requested prompt rather than adding a separate brief.

Only when a saved scope is requested and the target project exists, write or update PRD.md using the relevant [starter files](../../templates/) when available. List changed paths and unresolved decisions; preserve existing accepted content. Do not initialize, create a repository, write files or start the requirements/trace workflow merely to complete discovery.

## Completion check

The actor can recognize an observable outcome and scope boundary at the requested depth; material blockers and reversible defaults are explicit. No further question is justified unless an answer changes the next decision. Stop at the authorized deliverable; no file is necessary for discussion-only completion.

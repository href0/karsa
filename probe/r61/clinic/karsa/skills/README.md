# Karsa skills

Read the relevant SKILL.md alongside the repository rules. These are project instructions. Select by task and use only the steps needed for that task. Copy the matching starter files from [templates](../templates/) to the target project. Keep handoffs in the project rather than in the skill directory. [Agent support](https://github.com/href0/karsa/blob/main/docs/AGENT_SUPPORT.md) explains how Claude Code and Codex find, call and lose the skills, and how to use them with any other agent.

## Start with a hero

Karsa builds its agent roles from Dota 2 lore, as recorded in [ADR-009](https://github.com/href0/karsa/blob/main/docs/DECISIONS.md). A hero is the entry point for its kind of work. It picks the procedure below that fits and keeps the decisions reviewable.

| Entry point | Use it to | Procedures behind it |
|---|---|---|
| [karsa-oracle](karsa-oracle/SKILL.md) | Scope a product idea, write or revise requirements and business rules | [karsa-discovery](karsa-discovery/SKILL.md), [karsa-product](karsa-product/SKILL.md) |
| [karsa-invoker](karsa-invoker/SKILL.md) | Define visual direction, tokens and components, build or review a component gallery | [karsa-design-system](karsa-design-system/SKILL.md), [karsa-showcase](karsa-showcase/SKILL.md) |

For all other work start with the functional skill below. You can also call any functional skill by name. See [hero roles](https://github.com/href0/karsa/blob/main/docs/SPECIALISTS.md) for authority and limits.

## Functional skills

- [karsa-upstream](karsa-upstream/SKILL.md) — Verify and synchronize UI UX Pro Max for Codex and Claude Code.
- [karsa-discovery](karsa-discovery/SKILL.md) — Turn a product idea into a scoped brief when the actor, problem or constraints are unclear.
- [karsa-product](karsa-product/SKILL.md) — Write or revise requirements, business rules and acceptance criteria for an agreed feature.
- [karsa-domain](karsa-domain/SKILL.md) — Model entities, independent state machines and permissions for workflows with multiple roles.
- [karsa-architecture](karsa-architecture/SKILL.md) — Plan boundaries, storage and system tradeoffs before splitting client and service work.
- [karsa-design-system](karsa-design-system/SKILL.md) — Define visual directions, semantic tokens and reusable component behavior for a product interface.
- [karsa-showcase](karsa-showcase/SKILL.md) — Build a browsable component gallery when reviewers need to inspect a visual system.
- [karsa-prototype](karsa-prototype/SKILL.md) — Create an interactive screen flow for review before production implementation.
- [karsa-contract](karsa-contract/SKILL.md) — Specify a REST contract and examples for independent frontend and backend delivery.
- [karsa-mock](karsa-mock/SKILL.md) — Implement a local mock from an API contract for frontend integration and regression exercises.
- [karsa-testing](karsa-testing/SKILL.md) — Build acceptance, negative and contract tests from a trace table.
- [karsa-planning](karsa-planning/SKILL.md) — Split an agreed feature into independent frontend, backend and QA assignments.
- [karsa-audit](karsa-audit/SKILL.md) — Review proposed changes for drift across requirements, mockups, API contracts and tests.
- [karsa-handoff](karsa-handoff/SKILL.md) — Prepare or resume a development session using repository context and recorded decisions.

Example sequence for a new checkout flow: Oracle for discovery and product, domain, Invoker for the design system alongside architecture, contract and prototype, mock, testing, planning, audit, handoff. Reuse an existing brief when it already answers the discovery questions. [The starter pack](../templates/README.md#who-writes-what) lists the files that each skill writes and who reads them next.

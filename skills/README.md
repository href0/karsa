# Karsa skills

Read the relevant SKILL.md alongside the repository rules. These are project instructions. Select by task and use only the steps needed for that task. Copy the matching starter files from [templates](../templates/) to the target project. Keep handoffs in the project rather than in the skill directory.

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

Example sequence for a new checkout flow: discovery, product, domain, design-system and architecture, contract and prototype, mock, testing, planning, audit, handoff. Reuse an existing brief when it already answers the discovery questions.

## Optional specialist roles

- [Oracle](karsa-oracle/SKILL.md) selects discovery or product work for consequential product choices.
- [Invoker](karsa-invoker/SKILL.md) selects design system or showcase work for component review.

These roles come from Dota 2 lore, which is the product concept recorded in [ADR-009](../docs/DECISIONS.md). Use [role boundaries](../docs/SPECIALISTS.md) for routing and the [trial protocol](../docs/SPECIALIST_TRIALS.md) to compare with direct use. There is no automatic dispatch. In hosted Claude Code the [v4 test](../docs/trials/v4/RESULTS.md) found no visible gain over the direct skills. Native clients are untested.

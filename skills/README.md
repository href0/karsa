# Karsa skills

Read the relevant SKILL.md alongside the repository rules. These are project instructions. Select by task and use only the steps needed for that task. Copy the matching starter files from [templates](../templates/) to the target project. Keep handoffs in the project rather than in the skill directory. [Agent support](../docs/AGENT_SUPPORT.md) explains how Claude Code and Codex find, call and lose the skills, and how to use them with any other agent.

## Start with the Main Assistant

Use [karsa-assistant](karsa-assistant/SKILL.md) for product consultation before or after setup, with the [role index](karsa-assistant/ROLES.md) for selective role loading. Ask for a specific role by name after activation, or call the relevant functional skill directly. Only Oracle and Invoker have native hero entries:

- [karsa-oracle](karsa-oracle/SKILL.md) — product discovery and strategy.
- [karsa-invoker](karsa-invoker/SKILL.md) — visual design and design systems.

17 canonical entries: one assistant, two direct hero entries and 14 functional skills. See [agent support](../docs/AGENT_SUPPORT.md) for discovery and file fallback. No additional runtime or native hero wrappers.

## Functional skills

- [karsa-upstream](karsa-upstream/SKILL.md) — Verify local UI UX Pro Max readiness and task evidence; default init provisions the pin, sync only as authorized.
- [karsa-discovery](karsa-discovery/SKILL.md) — Consult on unclear product intent, scenario or scope; return an inline brief or an authorized saved scope before or after setup.
- [karsa-product](karsa-product/SKILL.md) — Write or revise requirements, business rules and acceptance criteria for an agreed feature.
- [karsa-domain](karsa-domain/SKILL.md) — Model entities, independent state machines and permissions for workflows with multiple roles.
- [karsa-architecture](karsa-architecture/SKILL.md) — Plan boundaries, storage and system tradeoffs before splitting client and service work.
- [karsa-design-system](karsa-design-system/SKILL.md) — Propose a visual direction, reviewable preview, semantic tokens and reusable component behavior with focused feedback revisions and separate visual approval.
- [karsa-showcase](karsa-showcase/SKILL.md) — Build a browsable component gallery when reviewers need to inspect a visual system.
- [karsa-prototype](karsa-prototype/SKILL.md) — Demonstrate and review interactive task flows, refusals, conflicts and safe recovery separately from visual approval before production implementation.
- [karsa-contract](karsa-contract/SKILL.md) — Specify a REST contract and examples for independent frontend and backend delivery.
- [karsa-mock](karsa-mock/SKILL.md) — Implement a local mock from an API contract for frontend integration and regression exercises.
- [karsa-testing](karsa-testing/SKILL.md) — Build acceptance, negative and contract tests from a trace table.
- [karsa-planning](karsa-planning/SKILL.md) — Split an agreed feature into independent frontend, backend and QA assignments.
- [karsa-audit](karsa-audit/SKILL.md) — Review proposed changes for drift across requirements, mockups, API contracts and tests.
- [karsa-handoff](karsa-handoff/SKILL.md) — Prepare or resume a development session using repository context and recorded decisions.

Optional example sequence for a requested complete blueprint of a new checkout flow: Oracle for discovery and product, domain, Invoker for the design system alongside architecture, contract and prototype, mock, testing, planning, audit, handoff. Reuse an existing brief when it already answers the discovery questions. [The starter pack](../templates/README.md#who-writes-what) lists the files that each skill writes and who reads them next.

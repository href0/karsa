# Starter pack

[The command line](../docs/CLI.md) sets up a project with these files. By hand, copy the files needed for one feature into a project specification directory. Replace angle-bracket prompts, remove irrelevant sections and assign stable IDs. The sample health operation is a valid OpenAPI starting point. Replace it with the first real operation. See [Raka POS](../examples/raka-pos/README.md) for a worked example. These files are under [MIT-0](LICENSE). Copy them without keeping a notice.

List the components of a new interface in [DESIGN.md](DESIGN.md). Use the [component matrix](COMPONENTS.md) before changing an existing interface. It records each control, its states, keyboard order and focus, and keeps observed behavior apart from desired behavior.

Copy [blueprint/](blueprint/) and [the studio](../studio/README.md) as well to see all files on one canvas. The canvas is optional and reads the files as they are. The files in [project/](project/) are the first instructions for agents in a new project.

## Who writes what

Work from top to bottom. Each fact has one home. Other files refer to its ID.

| Output | File | Skill | Read next by |
|---|---|---|---|
| Outcome and scope | [PRD.md](PRD.md) | [karsa-discovery](../skills/karsa-discovery/SKILL.md) | product |
| Requirements, business rules, open decisions, omitted sections | [PRD.md](PRD.md) | [karsa-product](../skills/karsa-product/SKILL.md) | domain, testing |
| Role matrix, entities, ERD, data dictionary, lifecycles, calendar | [DOMAIN.md](DOMAIN.md) | [karsa-domain](../skills/karsa-domain/SKILL.md) | architecture, contract, prototype |
| Error mapping | [DOMAIN.md](DOMAIN.md) | [karsa-domain](../skills/karsa-domain/SKILL.md) | contract, mock, design-system |
| Non-functional requirements, paths, transaction boundaries, server-owned invariants | [ARCHITECTURE.md](ARCHITECTURE.md) | [karsa-architecture](../skills/karsa-architecture/SKILL.md) | contract, planning, testing |
| Critical path trace, production controls and mock behavior, ADR | [ARCHITECTURE.md](ARCHITECTURE.md) | [karsa-architecture](../skills/karsa-architecture/SKILL.md) | mock, planning, testing |
| Interface specification, components of a new interface | [DESIGN.md](DESIGN.md) | [karsa-design-system](../skills/karsa-design-system/SKILL.md) | showcase, prototype |
| Colors and sizes in light and dark, with contrast targets | [tokens.json](tokens.json) | [karsa-design-system](../skills/karsa-design-system/SKILL.md) | showcase, prototype |
| Component inventory and state matrix | [COMPONENTS.md](COMPONENTS.md) | [karsa-design-system](../skills/karsa-design-system/SKILL.md) | showcase, prototype |
| Operations, schemas, examples | [openapi.yaml](openapi.yaml) | [karsa-contract](../skills/karsa-contract/SKILL.md) | mock, planning, testing |
| Data that must match or be refused | [contract-cases.json](contract-cases.json), explained in [the contract rules](../docs/CONTRACTS.md) | [karsa-contract](../skills/karsa-contract/SKILL.md) | mock, testing |
| Accepted contract to compare a new version with | openapi.accepted.yaml, a copy that is made when a version is accepted | [karsa-contract](../skills/karsa-contract/SKILL.md) | audit |
| Local mock and its synthetic records | mock.py and fixtures.json, without a starter | [karsa-mock](../skills/karsa-mock/SKILL.md) | prototype, testing |
| Drawn components, screens and prototype | [blueprint/views.js](blueprint/views.js) | [karsa-showcase](../skills/karsa-showcase/SKILL.md) and [karsa-prototype](../skills/karsa-prototype/SKILL.md) | testing, planning |
| Component gallery of a project without the studio | showcase.html, without a starter | [karsa-showcase](../skills/karsa-showcase/SKILL.md) | prototype |
| Prototype of a project without the studio | prototype.html, without a starter | [karsa-prototype](../skills/karsa-prototype/SKILL.md) | testing, planning |
| Acceptance tests | [TESTS.md](TESTS.md) | [karsa-testing](../skills/karsa-testing/SKILL.md) | planning, audit |
| The same tests over HTTP for the mock and every service | provider-cases.json, without a starter, explained in [provider tests](../docs/PROVIDER_TESTS.md) | [karsa-testing](../skills/karsa-testing/SKILL.md) | mock, audit |
| Findings of a review | REVIEW.md, without a starter | [karsa-audit](../skills/karsa-audit/SKILL.md) | whoever made the change |
| Trace table, the only home of links between IDs | [TRACEABILITY.md](TRACEABILITY.md), explained in [the trace rules](../docs/TRACEABILITY.md) | Started by [karsa-product](../skills/karsa-product/SKILL.md). Each later skill fills its column | audit |
| Work lanes and next action | [HANDOFF.md](HANDOFF.md) | [karsa-planning](../skills/karsa-planning/SKILL.md) and [karsa-handoff](../skills/karsa-handoff/SKILL.md) | whoever resumes |

## What can be left out

Remove a section only when its condition holds, and record it under "Omitted sections" in PRD.md. A table, row or test block left out of a section that you keep needs no record. An unknown answer is no reason to omit. Keep the section and point to an open decision.

| Section | Leave out when | Keep even in a small scope when |
|---|---|---|
| Role matrix | Every caller may do everything and a single sentence says so | Any action is denied to anyone |
| ERD | One entity, or no stored data | A constraint spans two entities |
| Data dictionary | Nothing is stored or exchanged | A field holds money, a date, null or personal data |
| Lifecycle diagram | The record has no states, or one axis with two states. Keep the command table | Two axes can move separately |
| Reachable combinations | There is one state axis | Someone could read one status as proof of the other |
| Time and calendar | No rule compares dates or times | A deadline, a day end or a second time zone matters |
| Moments in several zones | One zone is used to store, send and show every time | The date in UTC can differ from the date a person sees |
| Error mapping | The feature only reads public data | Any request can be refused or repeated |
| Transaction boundaries, server-owned invariants | Nothing is written | One write changes two facts, or two people can act on one record |
| Critical path trace | No command costs money, stock or trust when it is repeated or when two people send it | A command cannot be undone, or two people can want the same thing |
| Non-functional requirements | Never. Reduce it to the rows that matter and mark the rest "Not set" | |
| Components in DESIGN.md | COMPONENTS.md assigns the IDs, or no interface changes | A screen refers to a component that has no ID yet |
| Test block | Its row in the table says everything | A test has two actors, an order or a lost answer |
| Production controls and mock behavior | There is no mock or prototype | Reviewers could take a simulation for a safeguard |
| ADR | No choice was made between real alternatives | A choice is costly to reverse |
| Business rules, open decisions | Never | |

If you leave out a whole file whose IDs the trace table still names, such as DESIGN.md or TESTS.md, record the file name here too. The [trace check](../docs/TRACEABILITY.md) fails otherwise, because a deleted file looks the same.

A single-screen change with no new data usually needs PRD.md, the affected DOMAIN.md rows and TRACEABILITY.md. A new write command needs all three specification files.

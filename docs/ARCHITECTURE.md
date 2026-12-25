# Karsa architecture

Karsa is file-based. Git records revisions. An agent or contributor applies a skill, renders output in a project directory and runs local checks. No hosted service is required.

```mermaid
flowchart TD
  Brief --> Discovery
  Discovery --> Rules[Domain rules]
  Rules --> Design[Design and prototype]
  Rules --> Contract[OpenAPI and fixtures]
  Design --> Review
  Contract --> Review
  Review --> Client[Client and mock]
  Review --> Service[Service and tests]
  Client --> Integration
  Service --> Integration
```

## Boundaries

| Area | Owns | Depends on |
|---|---|---|
| skills | Agent tasks, inputs, procedures and completion conditions | Rules and templates |
| rules | Cross-project review criteria | Documented engineering decisions |
| templates | Copyable starter files | Stable section names and identifiers |
| studio | Canvas, inspector, prototype stage and the readers for specification files | Template file names and identifiers, nothing from a product |
| examples | Product-specific decisions and runnable demonstrations | Explicitly versioned contracts |
| cli | Setup, update and check of another project | studio, templates, skills, rules and tools as they are here, see [the command line](CLI.md) |
| scripts | Local example validation and simulation | Python standard library and Node syntax checks |
| tools/contract | Generic validation and comparison of API contracts | Pinned npm packages, see [the contract rules](CONTRACTS.md) |
| tools/provider | Generic replay of the same cases on any server of a contract | tools/contract, see [provider tests](PROVIDER_TESTS.md) |
| tools/client | Writes a typed client from a contract, and serves a page and its API from one origin during development | tools/contract, and the runtime in templates/client, see [the typed client](CLIENT.md) |
| tools/journey | Follows the same journeys through a project's client on several servers and compares them | tools/provider, and the development server in tools/client, see [journeys](JOURNEYS.md) |
| tools/typescript | Pinned compiler that proves the generated types in this repository. It is not copied into projects | – |
| tools/trace | Generic check of links between IDs, and the impact of one change | tools/contract, see [the trace rules](TRACEABILITY.md) |

Product rules own intent. The API owns serialized types and operation names. Design owns presentation and interaction. The trace table connects these sources. If they disagree, document the conflict and update all affected artifacts together.

## Decisions

- ADR-001 · Use portable text and static HTML to keep reviews possible without a particular IDE.
- ADR-002 · Separate the standalone visual demo from the HTTP mock. Independent review works offline, but both implementations can drift. Use matching scenarios and add adapter tests before integrating a real client.
- ADR-003 · Scope the mock to one order lifecycle. It stores state in process memory and binds to loopback. Restarting resets it. No external services, persistent customer records or production credentials are involved.

A new example owns its own contract and data. Keep shared validation independent of its product vocabulary. Extract shared code when a second real use case demonstrates the need.

The [decision log](DECISIONS.md) extends this record with upstream distribution, shared agent discovery and licensing.

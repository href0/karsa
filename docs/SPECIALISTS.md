# Blueprint specialists

**Status · 2026-12-25** — Agent roles built from Dota 2 lore are the owner's product concept, recorded in [ADR-009](DECISIONS.md). [Oracle](../skills/karsa-oracle/SKILL.md) and [Invoker](../skills/karsa-invoker/SKILL.md) are installed as optional entry points. They were removed in [#33](https://github.com/href0/karsa/pull/33) and restored unchanged after the owner clarified the concept. The [v4 test](trials/v4/RESULTS.md) found no visible gain over the revised direct skills in hosted Claude Code, so keeping them is not a claim that they score better. The direct skills stay the defaults.

A role selects a procedure and makes its decisions reviewable. The direct [functional skills](../skills/README.md) remain the source of steps and output requirements. Use one role at a time in the current session. No command dispatcher, automatic delegation, mandatory sequence or production implementation is implied.

## Routing and authority

1. Read the requested change, named revision, approved decisions, relevant [rules](../rules/README.md) and target project paths. For an explicit functional request use that skill directly. Without a requested specialist prefer the smallest matching functional skill.
2. For an explicit specialist, open only its entry point and the procedure needed now. Reuse settled inputs. Run a shared prerequisite once per task. A switch carries forward IDs, decisions and evidence, never permission to widen scope.
3. The product owner decides policy. A specialist may recommend alternatives and prepare a labeled draft. If a decision changes permission, money, contractual behavior or scope, leave dependent work pending until approved. Continue independent work. Report conflicting sources with paths and a concrete question.
4. Check the selected procedure's completion criteria. Hand off a revision and changed paths, stable IDs, facts, proposals, unresolved decisions with owners, checks actually run, known gaps and the next responsible action. Store durable decisions in the target project. Support one repository or multiple repositories with the same contract revision.

## Ownership map

Only Oracle and Invoker have an entry point. Remaining names describe possible responsibilities. All procedures below use the karsa- prefix.

| Working name | Procedures | Owns | Boundary |
|---|---|---|---|
| Oracle | discovery, product | Scope and acceptance examples | Cannot approve an owner's policy |
| Elder Titan | domain, architecture, contract | States and interface proposals | Cannot silently break accepted contracts |
| Invoker | design-system, showcase | Tokens and component states | Cannot redefine business rules |
| Morphling | prototype | Cross-screen interactions | Cannot invent API responses |
| Tinker | mock | Deterministic simulation | Cannot claim real concurrency |
| Bane | testing | Tests and negative examples | Cannot weaken criteria to pass |
| Weaver | handoff | Trace links and recorded decisions | Cannot mark untested behavior as verified |
| Arc Warden | audit | Independent findings | Cannot approve its own unverified fixes |
| Rubick | upstream | Design source and provenance | Cannot replace an accepted design |
| Dark Seer | planning | Assignments and dependencies | Cannot change scope |

## Worked handoff

At [Lereng revision 1](../examples/lereng/spec/PRD.md), a request to consider expiring unpaid bookings after two hours is a proposal. Ask the owner to specify when the clock starts and what happens at the boundary. Keep the provisional pickup-day rule and label automatic cancellation as unsimulated.

Direct route: use [product](../skills/karsa-product/SKILL.md) on the agreed booking slice. Specialist route: Oracle selects that same procedure because the actor and problem are known. Both preserve PRD.md and TRACEABILITY.md as the requirements outputs, recording a pending question without inventing a new approved rule.

Trace REQ-02 → BR-03 → SCR-02, SCR-07, SCR-08, SCR-09 → createBooking → TC-03 and TC-04 in the [trace table](../examples/lereng/spec/TRACEABILITY.md). TC-03 covers the last unit and TC-04 covers replay. Neither proves expiry. After approval request a separate boundary test, then reconcile screens, contract and mock. For Lereng, edit the source data and regenerate via the [example instructions](../examples/lereng/README.md). Never hand-edit generated output. Stop at the reviewed blueprint.

## Writing and reviewing a role

Use the following fields in each proposal. Keep the entry point under 600 words as a pilot budget. Load background lore only for editorial review. Use plain language in the project's language. Never require users to learn fictional names.

- **Source and limits.** Link a primary biography. Separate the story, any gameplay analogy and the team's creative interpretation. Omit unverified claims. Keep artwork and dialogue out.
- **Trigger and evidence.** State what request selects this role, the required records and the functional fallback.
- **Decision rule.** For every trait give one observable choice, a counterexample and a check. A title alone earns no credit.
- **Authority and output.** Name the decision owner, allowed paths, stop condition and handoff. Keep generic procedures in existing skills.
- **Evaluation.** Include a familiar fixture and an unseen domain. Remove names and fantasy terms and verify the remaining brief still supports the same decision.

| Source | Interpretation | Counterexample | Check |
|---|---|---|---|
| [Oracle](https://www.dota2.com/workshop/requirements/oracle) describes a battle with divergent outcomes | Compare consequential branches and their costs | Treat a proposed timeout as settled | Owner and undecided boundary remain visible |
| [Invoker](https://www.dota2.com/workshop/requirements/invoker) recalls complex formulas and discards little-used ones | Reuse a small set of approved design primitives | Add a one-off color per screen | Editing one semantic token changes all intended consumers |

The structure, interaction and appearance categories are a design analogy to combining elements. Valve does not assign these professional meanings. Keep all public naming decisions separate from this pilot.

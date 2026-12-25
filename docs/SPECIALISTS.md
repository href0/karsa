# Hero roles

Karsa builds its agent roles from Dota 2 lore. This is the owner's product concept, recorded in [ADR-009](DECISIONS.md). The story gives a role its point of view. The rules on this page give it limits.

**Status · 2026-12-25** — [Oracle](../skills/karsa-oracle/SKILL.md) and [Invoker](../skills/karsa-invoker/SKILL.md) are the entry points for the work in their rows below. The [functional skills](../skills/README.md) stay behind them and hold the steps and output requirements. The [v4 test](trials/v4/RESULTS.md) found no visible gain from the two roles over the revised functional skills in hosted Claude Code. They are kept for the concept, not for a better score. The trial records call these roles specialists.

A role selects a procedure and makes its decisions reviewable. Use one role at a time in the current session. No command dispatcher, automatic delegation, mandatory sequence or production implementation is implied.

## Routing and authority

1. Read the requested change, named revision, approved decisions, relevant [rules](../rules/README.md) and target project paths. If the request names a functional skill, use it directly. Otherwise start with the hero whose row covers the work. Where that hero has no entry point yet, use the smallest matching functional skill.
2. Open only the hero's entry point and the procedure needed now. Reuse settled inputs. Run a shared prerequisite once per task. A switch carries forward IDs, decisions and evidence, never permission to widen scope.
3. The product owner decides policy. A role may recommend alternatives and prepare a labeled draft. If a decision changes permission, money, contractual behavior or scope, leave dependent work pending until approved. Continue independent work. Report conflicting sources with paths and a concrete question.
4. Check the selected procedure's completion criteria. Hand off a revision and changed paths, stable IDs, facts, proposals, unresolved decisions with owners, checks actually run, known gaps and the next responsible action. Store durable decisions in the target project. Support one repository or multiple repositories with the same contract revision.

## Ownership map

Only Oracle and Invoker have an entry point. The other eight are a map of possible responsibilities, and their work starts at the functional skill. All procedures below use the karsa- prefix.

| Hero | Procedures | Owns | Boundary |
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

Oracle selects [product](../skills/karsa-product/SKILL.md) on the agreed booking slice because the actor and problem are known. Calling karsa-product by name leads to the same procedure. Both preserve PRD.md and TRACEABILITY.md as the requirements outputs, recording a pending question without inventing a new approved rule.

Trace REQ-02 → BR-03 → SCR-02, SCR-07, SCR-08, SCR-09 → createBooking → TC-03 and TC-04 in the [trace table](../examples/lereng/spec/TRACEABILITY.md). TC-03 covers the last unit and TC-04 covers replay. Neither proves expiry. After approval request a separate boundary test, then reconcile screens, contract and mock. For Lereng, edit the source data and regenerate via the [example instructions](../examples/lereng/README.md). Never hand-edit generated output. Stop at the reviewed blueprint.

## Writing and reviewing a role

Use the following fields in each proposal. Keep the entry point under 600 words as a pilot budget. State in a sentence or two which part of the story the role takes and how that shapes its work. Keep the full biography for editorial review. Use plain language in the project's language. Always show the job next to the hero name, so nobody needs to know the game.

- **Source and limits.** Link a primary biography. Separate the story, any gameplay analogy and the team's creative interpretation. Omit unverified claims. Keep artwork and dialogue out.
- **Trigger and evidence.** State what request selects this role, the required records and the functional fallback.
- **Decision rule.** For every trait give one observable choice, a counterexample and a check. A title alone earns no credit.
- **Authority and output.** Name the decision owner, allowed paths, stop condition and handoff. Keep generic procedures in existing skills.
- **Evaluation.** Include a familiar fixture and an unseen domain. Remove names and fantasy terms and verify the remaining brief still supports the same decision. The story explains a rule and never replaces it.

| Source | Interpretation | Counterexample | Check |
|---|---|---|---|
| [Oracle](https://www.dota2.com/workshop/requirements/oracle) refuses to promise a victory, and the battle ends in divergent outcomes | Compare consequential branches and their costs | Treat a proposed timeout as settled | Owner and undecided boundary remain visible |
| [Invoker](https://www.dota2.com/workshop/requirements/invoker) recalls complex formulas and discards little-used ones | Reuse a small set of approved design primitives | Add a one-off color per screen | Editing one semantic token changes all intended consumers |

The structure, interaction and appearance categories are a design analogy to combining elements. Valve does not assign these professional meanings. The product name is a separate decision in [brand exploration](BRANDING.md). The use of hero names in released skills is an open question in the [licensing inventory](LICENSING.md#names-that-belong-to-others). Karsa claims no affiliation with Valve.

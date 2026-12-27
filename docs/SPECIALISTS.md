# Hero roles

Karsa builds its agent roles from Dota 2 lore. This is the owner's product concept, recorded in [ADR-009](DECISIONS.md). The story gives a role its point of view. The rules on this page give it limits.

**Status · #95 foundation:** [Main Assistant](../skills/karsa-assistant/SKILL.md) is the default product entry (ADR-023). The [canonical role index](../skills/karsa-assistant/ROLES.md) links all ten selectively readable profiles and their mapped functional procedures. Oracle and Invoker keep native direct entry; eight other roles are selected by name after assistant activation or through their mapped functional skills. One voice, one relevant responsibility at a time; no automatic delegation or independent review by role switching.

The [v4 test](trials/v4/RESULTS.md) found no visible gain from Oracle and Invoker over revised functional skills in hosted Claude Code. They are retained for the concept, not a better score. Static profile and packaging evidence does not establish model routing or quality.

## Worked handoff

At [Lereng revision 1](../examples/lereng/spec/PRD.md), a request to consider expiring unpaid bookings after two hours is a proposal. Ask the owner to specify when the clock starts and what happens at the boundary. Keep the provisional pickup-day rule and label automatic cancellation as unsimulated.

Oracle selects [product](../skills/karsa-product/SKILL.md) on the agreed booking slice because the actor and problem are known. Calling karsa-product by name leads to the same procedure. Both preserve PRD.md and TRACEABILITY.md as the requirements outputs, recording a pending question without inventing a new approved rule.

Trace REQ-02 → BR-03 → SCR-02, SCR-07, SCR-08, SCR-09 → createBooking → TC-03 and TC-04 in the [trace table](../examples/lereng/spec/TRACEABILITY.md). TC-03 covers the last unit and TC-04 covers replay. Neither proves expiry. After approval request a separate boundary test, then reconcile screens, contract and mock. For Lereng, edit the source data and regenerate via the [example instructions](../examples/lereng/README.md). Never hand-edit generated output. Stop at the reviewed blueprint.

## Writing and reviewing a role

Use the following fields in each proposal. Keep the entry point under 600 words as a pilot budget. State in a sentence or two which part of the story the role takes and how that shapes its work. Keep the full biography for editorial review. Use plain language in the project's language. Use a professional job title when attribution helps; hero names are optional. Nobody needs to know the game.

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

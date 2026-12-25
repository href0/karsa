---
name: karsa-prototype
description: Create an interactive screen flow for review before production implementation.
---

# prototype

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Screens and rules in DESIGN.md, the role matrix in DOMAIN.md and synthetic fixtures.

## Procedure

1. Start from the most frequent task and show its current role and data.
2. Use the same identifiers and values across screens. Recalculate derived totals after edits.
3. Simulate one conflict, one permission denial and a successful retry. Explain any unsupported behavior.
4. Run the scenario from a fresh state and record the expected result and reset method.
5. When the screens should call a mock or a service, write the client from the accepted contract and handle a lost answer as [the typed client](../../docs/CLIENT.md) describes. Keep a source inside the page, so the review still works offline.

## Deliverables

Write or update DESIGN.md in the target project. Build the flow in blueprint/views.js on the [shared studio](../../studio/README.md), or in prototype.html when the project does not use it. A generated client goes to client/api.js and client/api.d.ts. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

The flow is reproducible without private data or live transactions.

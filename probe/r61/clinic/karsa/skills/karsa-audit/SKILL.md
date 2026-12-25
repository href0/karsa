---
name: karsa-audit
description: Review proposed changes for drift across requirements, mockups, API contracts and tests.
---

# audit

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per task. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Current diff, previous baseline and linked specifications.

## Procedure

1. Run `node karsa/tools/trace/trace.mjs check <spec directory>`, then `impact <ID> <spec directory>` for each changed rule. Compare every listed screen, operation, fixture and test with the diff. The check finds broken links, not a changed meaning. See [the trace rules](../../docs/TRACEABILITY.md).
2. Reproduce the highest risk failure. Record expected and observed behavior with exact paths.
3. Separate blockers from improvements and rank findings by user impact.
4. Run available checks, list untested claims and recommend the smallest repair.

## Deliverables

Write or update REVIEW.md, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every finding has evidence, a severity and an actionable fix.

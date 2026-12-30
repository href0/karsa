---
name: karsa-audit
description: Review proposed changes for drift across requirements, mockups, API contracts and tests.
---

# audit

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

For visual work, first follow [karsa-upstream](../karsa-upstream/SKILL.md) once per applicable task; read-only audit reports observed facts and source gaps without setup. Upstream-dependent visual recommendations need evidence, and rendered fallback needs explicit owner authorization. Apply the [design review procedure](../../docs/DESIGN_INTELLIGENCE.md) and preserve approved decisions.

## Inputs

Requested review scope, available diff, baseline, linked specifications or supplied artifacts.

## Procedure

1. Inspect the relevant diff and existing revision-linked evidence. For an applicable specification, run `node tools/trace/trace.mjs check <spec directory>`, then `impact <ID> <spec directory>` for each changed rule when authorized and prerequisites exist. Compare every listed screen, operation, fixture and test with the diff. The check finds broken links, not a changed meaning. See [the trace rules](../../docs/TRACEABILITY.md).
2. Reproduce the highest-risk failure only when execution is requested or authorized, safe and supported by the available environment. Otherwise report the static evidence and unverified behavior. Record expected and observed behavior with exact paths.
3. Separate blockers from improvements and rank findings by user impact.
4. Run applicable authorized checks, reuse valid evidence, list untested claims and recommend the smallest repair.

## Deliverables

Report findings inline for read-only review. For authorized saved audit, write or update REVIEW.md, TRACEABILITY.md only as their editor; otherwise propose changes to their editor. Do not repair findings without authorization. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every finding has evidence, a severity and an actionable fix.

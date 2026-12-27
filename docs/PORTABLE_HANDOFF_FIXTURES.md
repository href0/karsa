# Portable handoff fixtures · #90

Three synthetic, manually authored acceptance fixtures for [portable export](../skills/karsa-handoff/SKILL.md#portable-export). All products, values, owner choices, revisions and artifacts below are invented, not real project references. The fenced text is the entire exported prompt in each case; review it in isolation against the input and expected boundary below. These are text inspections, not model calls, mockups, or conversation simulations.

## 1. Before init: personal expense capture

Input: personal expense recording takes too many taps in a spreadsheet. Owner wants fast mobile amount/category entry in Indonesian, declines research, requests only a prompt for one mockup later. No existing project. Suggested sample values are provisional.

```text
Create one reviewable mobile mockup (390 px, Indonesian UI) for personal expense capture. The person currently opens a spreadsheet to note each expense and wants fewer taps. Show quick amount and category entry together with one clear save action. Success: both fields and the action are visible without horizontal scrolling; the person can tell what is required and what an invalid amount would look like. Use Rp25.000 and Makanan as illustrative data, not accepted defaults or evidence of measured speed. The owner explicitly wants amount/category and no research. Recommend a single screen because speed matters; no account system, cloud sync, pricing study, backend or persistence. Use a local visual artifact only if authorized in this receiving session; if visual rendering is unavailable, state that and return a labeled visual direction. No Git, manifest, prior chat or attachment is needed. Stop at one mockup for visual review; do not claim behavior approval, initialize a project, create project files or implement production.
```

Inspection: the text names the user, trigger, friction, fields, mobile/language, provisional data, no-research decision, observable checks and single mockup stop. No external inputs or setup are prerequisites. Exporting this text in the original session is not authorization to render there.

## 2. Catering mockup approved, flow pending

Input: an internal ordering coordinator misses late quantity edits. Approved narrow-screen mockup v2 contains the order summary above a large 48 px update button; owner approved appearance only. The screenshot is not accessible in a new session; the user requests a prototype prompt for later. Quantity conflict recovery and cutoff policy remain unresolved.

```text
Prepare a reviewable interactive prototype for a catering coordinator editing quantities on a 390 px screen, in Indonesian. The goal is to avoid missing a late order edit. The owner approved appearance only of mockup v2: order summary above a prominent 48 px-high update button; retain that hierarchy and size. The original screenshot is not available here. Ask the user to attach the approved mockup v2 image for exact visual fidelity; without it, preserve the described hierarchy and size and label appearance provisional beyond those elements. No reset of accepted visual choices.

Behavior is NOT approved. Using synthetic order A with 3 portions, show changing to 4 and a confirmed success, plus a concurrent quantity conflict: retain the draft, show the newer quantity, and let the coordinator review and retry or cancel. Do not show success before confirmation. The cutoff policy is an open owner decision: do not encode a permanent cutoff or imply approval; prototype the independent conflict/recovery path with clearly labeled mock data. Check the narrow viewport, clear status, retained input and retry/cancel outcome; distinguish inspected results from untested behavior. No live messaging, persistence, service or production code. Stop at a prototype and separate behavioral review, with remaining policy/attachment gaps listed. Do not implement or publish.
```

Inspection: appearance approval survives independently from behavior (pending), artifact version and missing attachment are explicit, and safe prototype work does not depend on cutoff. The prompt specifies success/conflict/recovery, retained draft and honest mock boundaries; no production authorization.

## 3. Existing approved blueprint with changed policy

Input: fictional existing project Workshop Requests, branch main, revision aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa. Brief approved: workers submit requests, leads approve up to 2 units, larger requests go to manager, accepted layout and read-only history. Owner requests reconsideration of the limit, not a new limit. Policy owner operations lead has not answered. Scope is blueprint revision proposal, not implementation. Named paths and IDs are fictional fixtures.

```text
Review a proposed blueprint policy change for Workshop Requests on main at revision aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa in the supplied project checkout. Verify that revision and relevant canonical records before editing; if unavailable, ask for the specific files or return an inline gap report, not invented IDs. The accepted brief: workers submit workshop requests; shift leads approve up to 2 units, larger requests go to the manager. The submission layout and read-only history were separately approved for appearance and behavior and remain unchanged. The product owner requests reconsideration of the lead limit, but no replacement is approved. The operations lead owns the policy decision; keep the current 2-unit rule (BR-03) until confirmed.

Inspect spec/PRD.md (REQ-02, BR-03, OQ-04), spec/DESIGN.md (SCR-02 approval screen), spec/openapi.accepted.yaml (approveRequest), spec/TESTS.md (TC-03 and TC-04), and spec/TRACEABILITY.md. Use the current trace impact command if available to confirm affected IDs. Review which permission display, contract semantics, fixtures and negative boundary checks would change. Safe independent work: document a proposed decision and impact, checks still valid, and the next review for the affected approval screen/rule/tests. Do not change the frozen rule, accepted contract, unrelated submission/history designs or their approvals. Only their named editor may later apply an approved agreement change. No lane assignment, service implementation, new discovery, merge or publication. If provided references disagree, surface the mismatch rather than silently changing decisions. Stop at a reviewable blueprint revision proposal with the pending operations-lead decision, affected IDs, applicable verification results and explicit exclusions; implementation requires separate authorization.
```

Inspection: the named revision, essential current rule, owner, affected paths and IDs travel together. The accepted rule remains in force, safe work is scoped, approval/review impact and untouched decisions are explicit. It does not imply access to a hidden repository or authorize a silent rewrite.

## Integration review

Compare to the [four accepted #93 walkthroughs](https://github.com/href0/karsa/issues/93#issuecomment-8111637473): cases 1, 2 and 3 cover personal, internal and resume respectively. The commercial advice walkthrough remains governed by [decision-driven product evidence](../skills/karsa-discovery/SKILL.md#decision-driven-product-evidence); no research or prompt export is mandatory, and advice can stop without files. A requested prompt carries only material decision evidence and its limits. Client examples and explicit file fallback are in [agent support](AGENT_SUPPORT.md#call). Native discovery and actual comprehension by another model are not demonstrated by these written fixtures.

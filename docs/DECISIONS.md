# Decision log

The original architectural decisions are recorded in [architecture](ARCHITECTURE.md).

## ADR-004 · Design reference and distribution

Use UI UX Pro Max as the design reference and its versioned official npm CLI as the distribution channel. A Git submodule was considered. The CLI provides the actual agent templates and packaged data while a lock allows independent reproduction. GitHub main and npm latest may differ. Check freshness before design work and document offline runs.

## ADR-005 · Two clients, one copy

Support Codex and Claude Code through the existing shared skills directory. Stage both templates separately so incompatible changes fail visibly. Keep the normalized design skill and its license locally. Exclude unrelated companion skills. Never commit a second writable copy of the rules.

## ADR-006 · Attribution and licensing

Keep the upstream MIT notice and asset-specific licenses distinct. Third-party files keep their own terms.

On 25 December 2026 the owner chose the [MIT license](../LICENSE) for Karsa's original work and [MIT-0](../templates/LICENSE) for `templates/`, under [issue #22](https://github.com/href0/karsa/issues/22). Templates are made to be copied into other projects, so they carry no notice duty. Apache-2.0, MPL-2.0, AGPL-3.0, MIT for everything and no license were considered. See the [coverage table](LICENSING.md).

## ADR-007 · Lereng is the target reference

The owner approved the [Lereng blueprint](../examples/lereng/README.md) on 25 December 2026 as the intended result of the 1.0 plan and a likely public showcase. It was built by hand from the skills and proves no generator. Raka POS stays the tested 0.1 reference. A plan item is still delivered only when its own acceptance criteria pass on main.

## ADR-008 · A prototype may run the contract mock in the page

ADR-002 separates the Raka studio from its HTTP mock, so both can drift. In Lereng the screens, prototype, contract examples and tests share one in-page mock. A rule change becomes visible everywhere and the page still works offline. HTTP behavior, concurrent requests and real authorization stay untested. Reconsider when [#12](https://github.com/href0/karsa/issues/12) offers an adapter that can point the same screens at an HTTP mock or a provider. ADR-002 continues to apply to Raka.

## ADR-009 · Agent roles come from Dota 2 lore

The owner stated on 25 December 2026 that Karsa takes its philosophy from the world of Dota 2 and builds agent roles from its lore, and that this concept stays. It is a product decision and does not depend on a trial score. A trial can show that a role needs revision. Its result alone does not remove a role. Removal needs an explicit decision by the owner.

[#33](https://github.com/href0/karsa/pull/33) had removed the first two roles, Oracle and Invoker, after the [v4 test](trials/v4/RESULTS.md) found no visible gain over the revised direct skills. Both were restored after the owner clarified the concept. The finding still stands. It covers hosted Claude Code only, and this decision does not claim that the roles score better.

Unchanged here: the roles are optional, the direct skills are the defaults, the other eight names in the [ownership map](SPECIALISTS.md) have no skill, and Karsa remains the working name.

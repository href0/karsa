# Decision log

The original architectural decisions are recorded in [architecture](ARCHITECTURE.md).

## ADR-004 · Design reference and distribution

Use UI UX Pro Max as the design reference and its versioned official npm CLI as the distribution channel. A Git submodule was considered. The CLI provides the actual agent templates and packaged data while a lock allows independent reproduction. GitHub main and npm latest may differ. Check freshness before design work and document offline runs.

## ADR-005 · Two clients, one copy

Support Codex and Claude Code through the existing shared skills directory. Stage both templates separately so incompatible changes fail visibly. Keep the normalized design skill and its license locally. Exclude unrelated companion skills. Never commit a second writable copy of the rules.

## ADR-006 · Attribution and licensing

Keep the upstream MIT notice and asset-specific licenses distinct. The project owner still decides the license for original Karsa work under [issue #22](https://github.com/href0/karsa/issues/22).

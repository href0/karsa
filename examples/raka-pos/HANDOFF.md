# Raka handoff

## Work split

- Frontend owns the [order adapter](README.md#use-the-client) and screen state. Read `getOrder`, render errors inline and refresh after a conflict.
- Backend owns authenticated commands, durable orders, server-side pricing and atomic settlement. Start from the [invariants and transaction boundaries](ARCHITECTURE.md). Replace the mock identity selector before integration.
- QA owns fresh fixture setup, rejected writes and comparison against a test provider.

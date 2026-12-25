# Raka handoff

## Work split

- Frontend owns the [order adapter](README.md#use-the-client) and screen state. Read `getOrder`, render errors inline and refresh after a conflict.
- Backend owns authenticated commands, durable orders, server-side pricing and atomic settlement. Start from the [invariants and transaction boundaries](ARCHITECTURE.md) and the [reference service](service/server.py). Replace the test identities before integration.
- QA owns the [shared cases](provider-cases.json), the [journeys](client/journeys.mjs) and [what may differ between the servers](journeys.json). Each accepted difference names who answers for it.

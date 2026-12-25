# Raka POS · reference slice

[Studio](studio/index.html) · [Product](PRD.md) · [Domain](DOMAIN.md) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Tokens](TOKENS.md) · [Components](COMPONENTS.md) · [Contract](openapi.yaml) · [Tests](TESTS.md) · [Trace table](TRACEABILITY.md)

## Reproduce the lifecycle

Run `python3 scripts/mock.py` at the repository root. In another terminal run these commands in order. Restart the server to reset the one seeded draft. The service accepts synthetic roles on loopback for testing only.

```sh
order=http://127.0.0.1:4010/orders/1049
curl -H 'X-Demo-Role: cashier' "$order"
curl -H 'X-Demo-Role: cashier' -H 'Content-Type: application/json' \
  -d '{"method":"CREDIT","due_date":"2027-01-08"}' "$order/confirm"
curl -X POST -H 'X-Demo-Role: warehouse' "$order/ship"
curl -H 'X-Demo-Role: owner' -H 'Content-Type: application/json' \
  -d '{"method":"CASH","received":200000}' "$order/settle"
```

Expect SHIPPED and PAID with 35,500 IDR change. Repeat settlement to receive HTTP 409. A cashier attempting shipment receives 403.

The fixture fixes the business date at 25 December 2026 in Bandung. The standalone studio uses the browser calendar and a relative due date. It has its own data and never calls the server. The HTTP mock accepts requests from command-line tools or a same-origin development proxy. It has no browser CORS setup.

## Work split

- Frontend owns the order adapter and screen state. Read getOrder, render errors inline and refresh after a conflict.
- Backend owns authenticated commands, durable orders, server-side pricing and atomic settlement. Start from the [invariants and transaction boundaries](ARCHITECTURE.md). Replace the mock identity selector before integration.
- QA owns fresh fixture setup, rejected writes and comparison against a test provider.

Validate the contract, its examples, the [fixtures](fixtures.json) and the [cases that must fail](contract-cases.json) from the repository root. Install the pinned tools once per clone.

```sh
npm ci --prefix tools/contract --ignore-scripts
node tools/contract/contract.mjs check examples/raka-pos
```

[openapi.accepted.yaml](openapi.accepted.yaml) is version 0.2.0, the baseline for the client and the service. Change it only through [the contract rules](../../docs/CONTRACTS.md#accept-a-version). Provider verification is separate.

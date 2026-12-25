# Raka POS · reference slice

[Studio](studio/index.html) · [Client page](client/index.html) · [Product](PRD.md) · [Domain](DOMAIN.md) · [Architecture](ARCHITECTURE.md) · [Design](DESIGN.md) · [Tokens](TOKENS.md) · [Components](COMPONENTS.md) · [Contract](openapi.yaml) · [Tests](TESTS.md) · [Trace table](TRACEABILITY.md) · [Handoff](HANDOFF.md) · [All on one canvas](blueprint/index.html)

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

The fixture fixes the business date at 25 December 2026 in Bandung. The standalone studio uses the browser calendar and a relative due date. It has its own data and never calls the server. The HTTP mock accepts requests from command-line tools or a same-origin development proxy, see below. It has no browser CORS setup.

## Use the client

[client/index.html](client/index.html) shows order 1049 through the [typed client](../../docs/CLIENT.md) of the contract. Open it from disk and it runs on data inside the page, without a server. To run the same page against the mock, start both from the repository root and open <http://127.0.0.1:4020/client/?source=server>.

```sh
python3 scripts/mock.py
node tools/client/serve.mjs examples/raka-pos --api http://127.0.0.1:4010
```

The server is opt-in. Without `?source=server` the page keeps using its own data until you choose **Server lokal lewat /api**. For the [reference service](#mock-and-reference-service) use `--api http://127.0.0.1:4011`. The dashed box holds what a real screen would not have: a lost answer, a request that never arrives, a cut network and an owner on another device. What each result says to the cashier follows the [error mapping](DOMAIN.md#error-mapping).

| File in client/ | Holds |
|---|---|
| `api.js`, `api.d.ts` | Generated from [openapi.accepted.yaml](openapi.accepted.yaml). Never edit them |
| `order.js` | When a command fits an order, and the Indonesian texts |
| `offline.js` | The order inside the page. A test compares its answers with the mock and the service |
| `index.html`, `app.js`, `app.css` | One screen on the colors of [tokens.json](tokens.json) |
| `test.mjs` | The journeys on the data in the page, the mock and the service. With `--url` it uses a running server that has `POST /test/reset` |

After a new version of the contract is accepted, write the client again:

```sh
node tools/client/client.mjs examples/raka-pos examples/raka-pos/client --global RakaApi
```

## Mock and reference service

The [reference service](service/server.py) answers the same contract from a database, with commands that cannot half happen. It needs Python 3.10 or later and nothing else. It is a target for tests on this computer, not a base for a shop: its identities are test identities, and it listens on loopback only.

```sh
python3 examples/raka-pos/service/server.py                  # port 4011, temporary database
python3 examples/raka-pos/service/server.py --db orders.db   # keeps its orders, uses today's date, has no reset
```

Replay [the same cases](provider-cases.json) on either server. Only the address changes. See [provider tests](../../docs/PROVIDER_TESTS.md).

```sh
node tools/provider/provider.mjs examples/raka-pos --url http://127.0.0.1:4010
node tools/provider/provider.mjs examples/raka-pos --url http://127.0.0.1:4011
```

`python3 examples/raka-pos/service/test.py` starts both servers itself, replays the cases and shows that they fail on three services that are broken on purpose. It also compares every answer and stored order of both servers, which are the same wherever only one request runs at a time. What differs behind them is listed in [the architecture](ARCHITECTURE.md#production-controls-and-mock-behavior).

The [work split](HANDOFF.md) for frontend, backend and QA has its own file.

## The specification on one canvas

Open [the blueprint page](blueprint/index.html) from disk, inside a full checkout. It shows the files of this folder on the shared [studio](../../studio/README.md), where opening an ID such as BR-03 leaves only what depends on it lit. Screens and components are not drawn there. Their boards list what the files say, and the clickable POS stays in [studio/](studio/index.html). After an edit to a specification file run `node studio/build.mjs examples/raka-pos`.

Validate the contract, its examples, the [fixtures](fixtures.json) and the [cases that must fail](contract-cases.json) from the repository root. Install the pinned tools once per clone.

```sh
npm ci --prefix tools/contract --ignore-scripts
node tools/contract/contract.mjs check examples/raka-pos
```

[openapi.accepted.yaml](openapi.accepted.yaml) is version 0.2.0, the baseline for the client and the service. Change it only through [the contract rules](../../docs/CONTRACTS.md#accept-a-version).

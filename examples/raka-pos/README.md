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
| `journeys.mjs` | What people do at the page, step by step. The same file runs on the data in the page and on every server |
| `test.mjs` | The journeys on the data in the page, wrong answers, and the page's own data against the mock and the service. With `--url` it compares with a running server that has `POST /test/reset` |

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

## The same journey on both

The client page's own code follows [the journeys](client/journeys.mjs) on the mock and the service, and [the runner](../../docs/JOURNEYS.md) compares every answer, every text for the cashier and the stored order. Which servers these are stands in [journeys.json](journeys.json). The run starts both on free ports and stops them again, so there is nothing to set up or clean up.

```sh
node tools/journey/journey.mjs examples/raka-pos                        # both, only what differs
node tools/journey/journey.mjs examples/raka-pos --only TC-22 --show    # the whole checkout, a summary for each server
```

TC-22 is the journey to look at first. A draft of Rp164.500 is confirmed on credit and shipped. Rp164.499 is refused with 422, Rp200.000 is accepted with Rp35.500 change, and a second payment is refused with 409. The first payment stands.

To look at the page on either server yourself, start these in four terminals, or behind each other with `&`. Ctrl+C stops each one. The service then removes its temporary database, and nothing else is written.

```sh
python3 scripts/mock.py                                                        # port 4010
python3 examples/raka-pos/service/server.py                                    # port 4011
node tools/client/serve.mjs examples/raka-pos --api http://127.0.0.1:4010                # page on the mock, port 4020
node tools/client/serve.mjs examples/raka-pos --api http://127.0.0.1:4011 --port 4021    # page on the service
```

Open <http://127.0.0.1:4020/client/?source=server> and <http://127.0.0.1:4021/client/?source=server>. **Mulai dari awal** brings back the draft. The journeys can use the same running servers:

```sh
node tools/journey/journey.mjs examples/raka-pos --server mock=http://127.0.0.1:4010 --server service=http://127.0.0.1:4011
```

One difference can be seen through the contract, and it is recorded in journeys.json: how the two write the time of a payment. What differs behind the contract is in [the architecture](ARCHITECTURE.md#production-controls-and-mock-behavior).

The [work split](HANDOFF.md) for frontend, backend and QA has its own file.

## The specification on one canvas

Open [the blueprint page](blueprint/index.html) from disk, inside a full checkout. It shows the files of this folder on the shared [studio](../../studio/README.md), where opening an ID such as BR-03 leaves only what depends on it lit. Screens and components are not drawn there. Their boards list what the files say, and the clickable POS stays in [studio/](studio/index.html). After an edit to a specification file run `node studio/build.mjs examples/raka-pos`.

Validate the contract, its examples, the [fixtures](fixtures.json) and the [cases that must fail](contract-cases.json) from the repository root. Install the pinned tools once per clone.

```sh
npm ci --prefix tools/contract --ignore-scripts
node tools/contract/contract.mjs check examples/raka-pos
```

[openapi.accepted.yaml](openapi.accepted.yaml) is version 0.2.0, the baseline for the client and the service. Change it only through [the contract rules](../../docs/CONTRACTS.md#accept-a-version).

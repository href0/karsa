# One journey on several servers

A project's own client follows the same journeys on the mock, on a reference service and later on the real one. Only the address changes. Then the runner compares what happened, step by step. It applies to any project. The tool in `tools/journey/` knows no product. Raka POS is the worked example.

[Provider tests](PROVIDER_TESTS.md) ask each server whether it keeps the contract. Journeys ask whether the screens work on it, and in what the servers still differ.

## Run them

They use the packages of [the contract check](CONTRACTS.md#run-the-check), installed once per clone.

```sh
node tools/journey/journey.mjs path/to/your/spec
node tools/journey/journey.mjs path/to/your/spec --only TC-22 --show
node tools/journey/journey.mjs path/to/your/spec --server mock --server service=http://127.0.0.1:4011
```

**Setup and teardown belong to the run.** It starts each server of `journeys.json` on a free port, resets it before each journey and stops it at the end, however the run ends: after a failure, a forgotten `await`, Ctrl+C, a closed terminal or a kill. A server with an address is used as it is and keeps running. It then holds the records of the last journey.

| Option | Use |
|---|---|
| `--server` | Take only the servers named here. With `=address` it is one that already runs, under a known or a new name. The first server is the one that all others are compared with |
| `--only` | One journey, by its ID or its name |
| `--show` | A summary for each server: what the client told, each request with its status and amounts, and the stored records |
| `--json` | One object with the same records and all differences |

| Exit code | Meaning |
|---|---|
| 0 | Every journey passed, and every difference is a recorded one |
| 1 | A journey failed, a difference is new, or a recorded one is gone |
| 2 | The journeys could not run or finish: a mistake in the files, no server, no reset, packages missing, a server that ended early, a failure outside of the awaited steps, an interruption |

## What is compared

- **Each request of the client**: operation, path and body, then status, error code and every field of the answer. Amounts are shown in the unit that `x-unit` gives them. If one server accepts what the other refuses, only status and code are compared.
- **What the client told**: whatever a step hands over, such as the result and the text that a person reads.
- **The stored records at the end**, read from the server directly by the `read` entries of `provider-cases.json`.
- **The way itself.** If the client goes on differently on one server, the report names that point and does not compare the steps after it.

Independent of the comparison, each answer is held against `openapi.accepted.yaml`, or `openapi.yaml` if there is none. So two servers with the same mistake still fail.

## Write journeys.json

The file lies next to openapi.yaml. Reset, seeds and `read` come from [provider-cases.json](PROVIDER_TESTS.md#write-provider-casesjson).

```json
{
  "journeys": "client/journeys.mjs",
  "servers": {
    "mock": {"start": ["python3", "mock.py", "--port", "{port}"]},
    "service": {"url": "http://127.0.0.1:4011"}
  },
  "differences": [
    {
      "journey": "TC-22", "field": "paid_at", "between": ["mock", "service"],
      "values": ["2026-12-25T17:30:00+00:00", "2026-12-26T00:30:00+07:00"],
      "reason": "The same moment with another offset, which the contract allows.", "owner": "Backend"
    }
  ]
}
```

`start` is a command as a list of words. It runs in the folder of the specification, and `journeys` is a path from there too, such as `../web/client/journeys.mjs`. For the mock of the prototype write `["node", "../karsa/studio/mock.mjs", "..", "--port", "{port}"]`. Run journeys only for projects you trust. The program has to stay in the foreground and stop on SIGTERM. It gets five seconds to tidy up. Everything it started in its own process group is stopped with it.

**A difference is recorded, not hidden.** `field` is the end of the path that the report prints, such as `paid_at` for `body.paid_at` and `stored.order.paid_at`. The entry covers that field in that journey, between those two servers and with those two values. Leave `values` out only for a value that is new in every run, such as an ID that the server creates. `reason` says why both are right, and `owner` who removes the difference or answers for it. A difference that nobody can justify is a fault. Fix it instead.

## Write the journeys

```js
import { createClient } from "./api.js";

export default [
  {
    id: "TC-22", name: "Collect a debt once", seed: "credit",
    async run({ baseUrl, fetch, step }) {
      const api = createClient({ baseUrl, fetch, headers: () => ({ "X-Demo-Role": "owner" }) });
      const pay = () => api.settleOrder({ id: 1049, body: { method: "CASH", received: 200000 } });
      const first = await step("collect", pay, (answer) => answer.kind);
      if (first.body?.change !== 35500) throw new Error("expected 35500 change");
      await step("collect again", pay, (answer) => answer.code);
    },
  },
];
```

- Hand `baseUrl` and `fetch` to the [typed client](CLIENT.md) of the project, as its screens use it. Requests go through [the development server](CLIENT.md#one-origin-during-development), like those of a page.
- `step(name, run, tell)` runs something and returns its result. `tell` picks what is noted. Keep times and random values of the client out of it.
- Throw, for example with `node:assert`, when something is not as it must be. The comparison alone cannot tell which server is right.
- A journey does not learn which server it is on. If it needs to know, the client depends on more than the contract.
- To try a lost answer, wrap `fetch` in the journey. The runner then still sees what the server answered.

## Prove that they can fail

A comparison that finds nothing may be looking at nothing. Break a copy of one server, for example with a wrong amount or an accepted second payment, and run the journeys on it. [The Raka service tests](../examples/raka-pos/service/test.py) do this with four copies in every check.

## Limits

- Requests at the same time belong into [provider tests](PROVIDER_TESTS.md#prove-a-test-of-simultaneous-requests). Here their winner would be a difference by luck.
- Response headers, speed and what a server writes into its log are not compared.
- Starting and stopping servers was tried on Linux. On Windows the programs in `start` may have other names, and a stopped server may leave its temporary files.
- The client runs in Node. Focus, layout and the browser itself need a browser.
- Differences that no request can show, such as storage or what a restart leaves, belong into ARCHITECTURE.md.

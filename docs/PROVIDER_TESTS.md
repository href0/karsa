# Provider tests

One set of cases runs against every server of a contract: the mock, a reference service and later the real one. Only the address changes. They apply to any project. The tool in `tools/provider/` knows no product. The worked example is [Raka POS](../examples/raka-pos/README.md), in the Karsa repository. To follow a whole screen on two servers and compare them, see [journeys](JOURNEYS.md).

## Run the cases

In a trusted initialized project, run `node karsa/cli check . --full` for structural checks followed by these cases on a temporary studio mock. Use `/test/reset`. The command ignores configured service URLs and closes the mock automatically. The standalone runner below accepts a server you supply.

They use the packages of [the contract check](CONTRACTS.md#run-the-check), installed once per clone. Start a server, then replay the cases on it. [The mock of the prototype](../studio/README.md#one-mock-in-the-page-and-over-http) is one: `node studio/mock.mjs .` from the project folder.

```sh
node tools/provider/provider.mjs path/to/your/spec --url http://127.0.0.1:4010
node tools/provider/provider.mjs path/to/your/spec --url http://127.0.0.1:4011 --only TC-09 --show
```

Without `--url` the first server address in openapi.yaml is used. `--only` runs one case. `--show` prints every answer and the stored state after it. `--json` prints one object with the same record for each case.

| Exit code | Meaning |
|---|---|
| 0 | Every case passed |
| 1 | A case failed. The line names the step, the answer and what was expected |
| 2 | The cases could not run: a mistake in the case file, no server, no reset, packages missing |

## What every answer is checked for

- Its status and error code are in the contract for this operation, and its body matches the schema of that status. This holds even if the case does not mention it.
- **A refusal changes nothing.** The stored state is read before and after each step and must stay the same after a refusal and after a read.
- **A success is stored.** If the file has `returns`, the answer of a command must equal what is stored afterwards.
- What the case itself expects.

## Reset, for tests only

Each case starts from its own seed. The runner sends the seed to the address in `reset` with POST and a JSON body. The server replaces **all** its records with those of the seed, sets its clock if the seed holds a time, and answers with any 2xx status. What a seed looks like is up to the project, because only its own servers read it.

A reset deletes data, so build it to be absent wherever records matter. The runner stops before the first case when a server has none. The reset is not part of the contract, and clients never call it. Test identities, such as a header with a role, also stay out of a real service.

## Write provider-cases.json

The file lies next to openapi.yaml. Test IDs are defined in TESTS.md and linked by [the trace rules](TRACEABILITY.md). This is a shortened version of [the Raka cases](../examples/raka-pos/provider-cases.json).

```json
{
  "reset": "/test/reset",
  "identities": {"cashier": {"X-Demo-Role": "cashier"}, "owner": {"X-Demo-Role": "owner"}},
  "path": {"id": 1049},
  "read": {"order": {"call": "getOrder", "as": "owner"}},
  "returns": "order",
  "seeds": {
    "credit": {"orders": [{"$from": "fixtures.json#/order", "status": "SHIPPED", "payment": "CREDIT", "due_date": "2027-01-08"}]}
  },
  "cases": [
    {
      "id": "TC-09", "name": "Two people collect the same debt at the same time", "seed": "credit", "repeat": 10,
      "steps": [{
        "together": [
          {"call": "settleOrder", "as": "cashier", "body": {"method": "CASH", "received": 200000}},
          {"call": "settleOrder", "as": "owner", "body": {"method": "CASH", "received": 300000}}
        ],
        "outcomes": [{"status": 200}, {"status": 409, "code": "INVALID_STATE"}],
        "stored": {"order": {"payment": "PAID"}}
      }]
    }
  ]
}
```

| Field | Meaning |
|---|---|
| `identities` | Headers for each test identity. An empty object sends none. The mock wants the name of a person in `X-Demo-Role`. A step that needs one more header, such as its own `Idempotency-Key`, uses an identity of its own: `"ana, key 1": {"X-Demo-Role": "ana", "Idempotency-Key": "key-1"}` |
| `path` | Values for the path of every operation. A step can replace them |
| `read` | Requests that show the stored state, each with a name. They run before and after every step of every case. Status 404 means that the record is not there, and counts as null |
| `returns` | The entry of `read` that a successful command answers with. Leave it out if commands answer with something else. A step can name another entry, or null for none |
| `seeds` | Records to start from |
| `$from` | A record from a file of the specification. Other fields beside it replace its fields |
| `repeat` | Runs of the case, each from a new seed. Use it for requests at the same time |

A step has a request, the expected answer and optionally the stored state.

| Request | Answer | State |
|---|---|---|
| `call` with an operationId, `as`, `path`, `query`, and `body`. `raw` sends text as it is. `pad` fills the body with spaces up to a number of bytes | `status`, `code` for an error, `match` for the fields that matter | `stored`, by the names in `read`, with the fields that matter |

A field in `match` or `stored` that holds a list is compared as a whole. To check only the length, let the contract return a total.

**A case that creates a record** starts from a seed without it. The seed fixes the next ID, so add an entry to `read` for the record that will exist, with its own `path`. It is null before and in the other cases:

```json
"read": {"list": {"call": "listReports", "as": "owner"}, "new": {"call": "getReport", "as": "owner", "path": {"id": 102}}}
```

```json
{"call": "createReport", "as": "tenant", "body": {"text": "Leaking tap"}, "status": 201, "returns": "new", "stored": {"list": {"total": 2}}}
```

With `together`, two to six requests leave at the same moment on separate connections. `outcomes` lists the expected answers in any order, because either request may win.

The whole file is checked before the first request. An unknown field, identity, operation or status stops the run, since a misspelled expectation would never fail.

## Prove a test of simultaneous requests

Such a test can pass by luck, because two requests may miss each other by a moment. Show once that it can fail.

1. Add a pause between the check and the write of the service, in the test only. All cases must still pass.
2. Remove the lock or the transaction in a copy that only the test uses. The cases must now fail.
3. Look into the storage. One success and one conflict must leave one change.

[The Raka service tests](../examples/raka-pos/service/test.py) do this with three broken copies.

## Limits

- An ID that the server makes up at random cannot be used in a later step. Seed the record instead.
- Only JSON bodies are sent and read, so [files](CONTRACTS.md#photos-and-other-files) are outside. Response headers are not checked.
- Cases run one after another on one server, since each reset replaces everything. Start one server for each run.
- A single-threaded mock passes the cases with `together` without proving anything about a service.
- Load, response time and loss of power are outside these tests.

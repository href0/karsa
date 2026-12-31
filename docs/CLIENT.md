# Typed client

A client written from the API contract, so that screens can be built before the service exists. The same screens later talk to the service by a changed address. It applies to any project. The tool in `tools/client/` knows no product. The worked example is [Raka POS](../examples/raka-pos/README.md), in the Karsa repository.

## Write the client

It uses the packages of [the contract check](CONTRACTS.md#run-the-check), installed once per clone.

```sh
node tools/client/client.mjs path/to/your/spec path/to/your/client
node tools/client/client.mjs path/to/your/spec path/to/your/client --check
```

It writes `api.js` and its types `api.d.ts`, and nothing else. They need no package at run time and no build step. Commit them and never edit them. The same contract always gives the same bytes, so `--check` fails as soon as the contract, the generator or the files change without the others. Run it with the project's other checks.

- **Which contract** — `openapi.accepted.yaml` if there is one, otherwise `openapi.yaml`. A proposal reaches the client when it is [accepted](CONTRACTS.md#accept-a-version). To try one earlier, name the file instead of the directory.
- **Module or script** — `api.js` is an ES module. A page that opens from disk cannot load modules. For such a page add `--global ShopApi`, also to `--check`, and load the file with a script tag.

| Exit code | Meaning |
|---|---|
| 0 | Written, or up to date |
| 1 | `--check` found a missing or an old file |
| 2 | No client can be written. The message names the operation and the reason |

An operation that this client cannot do, such as a photo upload, is left out. The command names it with the reason, and so does the first part of both files. Call it with `fetch`. The other operations are written as usual. See [photos and other files](CONTRACTS.md#photos-and-other-files).

## Call an operation

```js
import { createClient } from "./api.js";

const api = createClient({ baseUrl: "/api", headers: () => ({ Authorization: `Bearer ${token}` }) });
const answer = await api.settleOrder({ id: 1049, body: { method: "CASH", received: 200000 } });

if (answer.kind === "ok") show(answer.body);
else if (answer.kind === "refused") explain(answer.code); // only codes that this status can return
else check(); // nobody knows whether it was stored
```

Path, query and header fields and the body are one object. A misspelled or missing field is a type error, and throws before anything is sent.

| `kind` | Means | Holds |
|---|---|---|
| `ok` | The server did it | `status`, `body` |
| `refused` | An error that the contract names. Nothing was changed | `status`, `code`, `body` |
| `unknown` | Time ran out, the network failed, the server redirected, or something answered that does not match the contract, such as the error page of a proxy | `reason`, and `status` if there was one |

The codes come from the descriptions and examples of the contract, by [the same rule](CONTRACTS.md#what-breaks-a-client) as the comparison of versions. Each answer is held against its types, down to the last nested field. A missing field, null where it is not allowed, a new value of an enum, a number sent as text, a fraction of a whole number or a date that cannot be read makes it `unknown`. Unknown extra fields are fine. Other limits of a field, such as a range or a pattern, stand next to it as a comment. The client does not check them, because the server decides them.

| Option | Use |
|---|---|
| `baseUrl` | Address in front of every path. Without it the first server of the contract |
| `headers` | Function that returns the sign-in or other headers. It runs again for each request |
| `timeout` | Milliseconds until an answer counts as lost, 10000 if left out |
| `fetch` | A replacement for `fetch`, such as a server inside the page for an offline demo |

## Follow a record

`follow()` handles what every screen with a command needs: one request at a time, a fresh record after a conflict, and no blind repeat after a lost answer.

```js
import { follow } from "./api.js";

const order = follow(() => api.getOrder({ id: 1049 }), { returns: true, is: (o) => o.id === 1049 });
order.subscribe(draw);
await order.refresh();
const { result } = await order.send("settle", () => api.settleOrder({ id: 1049, body }), { open: (o) => o.payment === "CREDIT" });
```

| Setting | Says |
|---|---|
| `open`, required | When the command fits the record. Take it from the lifecycle in DOMAIN.md. It has to turn false once the command is stored. If the command can lead back to the same state, such as assigning again, compare the version of the record too |
| `done` | When the record in a successful answer shows the command. Without it, that `open` is false is enough. Asked only with `returns` |
| `returns` | Every command answers with the whole record. Otherwise it is read again after a success |
| `is` | Which record is the followed one. An answer with another one counts as no answer |

A success that the record does not show is treated like a lost answer.

| `result` | What happened | What the screen does |
|---|---|---|
| `done` | Stored | Show the record |
| `refused` | The server said no. After 409 or 412 the record was read again | Keep the input and explain the code |
| `open` | The answer was lost or contradicted itself, the record was read, and the command is not stored | Keep the input and offer to send it again |
| `changed` | The same, but the record no longer fits the command. This one or somebody else's was stored | Show the record. Do not offer it again |
| `unknown` | The answer was lost and the record could not be read either | Let the person check. Until `refresh()` succeeds nothing else is sent |
| `busy` | Something else is on its way | Nothing. A second click sends nothing |

`state` holds `record`, `fresh`, `busy` and `doubt`. While `fresh` is false, say that the record may be old. The input belongs to the screen, so keep it in the form until `done`.

**This needs a server that refuses a repeat.** After `open` the first request can still arrive late. It does no harm when the second one then gets a conflict, as [the review rules](../rules/README.md) ask of financial commands. A command that creates a new record has no record to read. Give it a request key in the contract, and do not use `follow()` for it.

## One origin during development

A browser lets a page call another port only if that server allows it. The development server avoids the question. It gives out a folder and passes everything below `/api/` on, so the page and its API share one address. The mock and the service need no CORS rule, and another server is another flag.

```sh
node tools/client/serve.mjs path/to/your/pages --api http://127.0.0.1:4010
node tools/client/serve.mjs path/to/your/pages --api http://127.0.0.1:4011 --port 4021
```

Open the printed address and use `/api` as `baseUrl`. It listens on this computer only, refuses requests that come from other sites, hides files that start with a dot and does not give out anything above the folder. So generate the client into the folder of the pages, such as `web/client`. If the server behind it is down it answers 502, which the client treats as unknown. In production, serve both from one origin or agree on the allowed origins with the backend.

To show that a screen behaves the same on the mock and on the service, let [journeys](JOURNEYS.md) follow it on both.

## License of the output

The runtime inside `api.js` comes from [templates/client/](../templates/client/), which is under [MIT-0](../templates/LICENSE) like all templates. A client in your project needs no notice.

## Limits

- OpenAPI 3.0 with JSON, as [the contract check](CONTRACTS.md#limits) reads it. An operation with other content, a cookie parameter, a redirect or an unusual way to write a parameter is left out.
- `nullable` and `properties` need a `type` next to them, otherwise the generator stops. To allow null for a reference, write `nullable: true` into the schema that is referred to, and reach it through `allOf`, `oneOf` or `anyOf`.
- A leap second in a date-time, such as 23:59:60Z, counts as unreadable, because a browser cannot read it.
- `readOnly` and `writeOnly` are not applied. Use two schemas.
- Ranges, lengths and patterns of an answer are not checked, and neither are rules between fields, such as a paid order without a collector. [Contract cases](CONTRACTS.md) and [provider tests](PROVIDER_TESTS.md) cover those.
- No cache, no automatic repeat and no offline queue. Each of them is a decision of the product.

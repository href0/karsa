# API contract rules

These rules let a client and a server be built apart from the same file. They apply to any project. The worked example is [Raka POS](../examples/raka-pos/README.md), in the Karsa repository.

## Files

| File, side by side | Holds | Needed |
|---|---|---|
| `openapi.yaml` | The contract being worked on, OpenAPI 3.0 | Always |
| `contract-cases.json` | Data that must match a schema, data that must be refused, and edits that must count as breaking | Recommended. Start from [the template](../templates/contract-cases.json) |
| `openapi.accepted.yaml` | A copy of the last version that dependent work may build on | As soon as a client or server depends on it |

Product data and product rules stay in these files. The tool in `tools/contract/` knows no product.

## Run the check

Node 20+ is required. Install the pinned packages once per clone, and again when the lock changes. The YAML reader is stored in `tools/contract/vendor/yaml`, so the [trace check](TRACEABILITY.md) reads `openapi.yaml` without them. Its files are those of the browser build of the pinned yaml package, byte for byte, and [the tests](../tools/contract/test.mjs) compare them.

```sh
npm ci --prefix tools/contract --ignore-scripts --no-bin-links
node tools/contract/contract.mjs check path/to/your/spec
node tools/contract/contract.mjs compare old.yaml new.yaml
```

`check` takes files or directories and looks for every `openapi.yaml` below them. It fails when any of these is not true:

- The document matches the official OpenAPI 3.0 schema, and each operation has its own operationId.
- Each JSON request and response has an example, and every example matches its schema.
- A response whose description is only a list of codes, such as `INVALID_STATE, NOT_FOUND`, uses codes the schema knows and one of them in its example.
- The data under `valid` matches. Each entry under `invalid` fails with exactly the stated error and no other. Each edit under `breaking` is reported by the stated rule.
- The version number fits the change since `openapi.accepted.yaml`.

In the Karsa repository `python3 scripts/check.py` runs it for the examples and templates, together with [the tests of the rules](../tools/contract/test.mjs).

### Entries in contract-cases.json

| Section | Fields |
|---|---|
| `valid` | `name`, `schema`, and the data as `value`, or as `file` with a pointer in `at` |
| `invalid` | The same, and `error` with the field and the failed keyword, such as `/due_date required` |
| `breaking` | `name`, `rule` from the table below, and `set` with pointers into openapi.yaml and their new values. null removes the entry |

`schema` is a name under components/schemas or an inline schema.

## What breaks a client

A request may only become more permissive. A response may only promise the same or more. The rule name is the one the tool prints and `contract-cases.json` uses.

| Rule | Request | Response |
|---|---|---|
| `required` | Breaking: a field becomes required, or a new required field | Breaking: a field may now be missing. Making it required is safe |
| `property` | Breaking: a field or parameter is removed. A new optional field is safe | Breaking: a field is removed. A new field is safe, because clients must ignore fields they do not know |
| `enum` | Breaking: a value is no longer accepted. A new value is safe | Breaking: a new value can be returned. Dropping a value is safe |
| `nullable` | Breaking: null is no longer accepted | Breaking: null can now be returned |
| `money` | Breaking: the unit in `x-unit` changes or disappears. Writing it down for the first time is safe | Same |
| `date` | Breaking: a date becomes a timestamp, or the reverse | Same |
| `type`, `range` | Breaking: another type or a tighter limit | Breaking: another type or a looser limit |
| `error` | – | Breaking: an operation gets a new status or a status gets a new code. Dropping an error is safe |
| `operation` | Breaking: path, method or operationId changes, or the sign-in a client uses today is no longer enough. The scheme itself is compared, not its name. Another way to sign in, or none, is safe | Breaking: a success status is removed |
| `server` | Breaking: the path in the server address changes, such as /v1 to /v2 | – |
| `other` | Every remaining difference, such as pattern, allOf, a default, the way a parameter is written, callbacks and links. Treat it as breaking until someone has reviewed it | Same |

These changes are never breaking by themselves, but they need a new version: another host in the server address, `deprecated`, extensions other than `x-unit`, and an additional optional parameter, media type or response header. The path belongs to the contract because a client adds it to every call. The host is a setting that each installation chooses, for example a local mock. Announce a move of a production host separately.

- **Missing and null are different.** Prefer a required field that may be null over an optional one, and say in its description what null means.
- **Money** is an integer in the smallest unit the business uses. Name it in `x-unit`, for example IDR for whole rupiah. Never change the unit of an existing field. Add a new field.
- **Dates** use `format: date` for a calendar day and `format: date-time` with an offset for a moment. Say who decides the business day.
- **Errors** carry a stable code. Text for people belongs to the client. Name every code a status can return in its description or show it in an example, because the comparison reads them there. State the order of the checks, so that two servers give the same answer.
- **`additionalProperties: false`** in a response catches mistakes in examples and fixtures. A running client must still ignore unknown fields.

The tool never stays silent about a difference it does not know. It reports it as `other` or asks for a new version. Only these are left out, and `compare` says so when they are all that differs:

- Text: description, summary, title, tags, externalDocs, the info section and the description of a sign-in right.
- Examples, except for new error codes in them.
- Components that no operation uses, and the OpenAPI patch version.

The tool compares structure. It cannot see a changed meaning behind the same schema, such as a new rounding rule, a different order of checks or a business rule in a description. Treat such a change as breaking and raise the version by hand.

## Photos and other files

Decide this before writing the operation. The contract check accepts any content type, but the tools behind it speak JSON only: [the typed client](CLIENT.md) leaves out an operation with another body or answer, and [the provider tests](PROVIDER_TESTS.md) cannot send one. The recommended way keeps every business command in JSON:

1. **Upload on its own.** One operation takes the bytes as `image/jpeg` or another exact type and answers with JSON, such as `{"photo_id": "p-7"}`. State the largest size and the codes for a file that is too large or of another type.
2. **Refer to it.** The command that follows, such as creating a report, carries `photo_id`. It can be repeated safely without sending the file again. Say when a file that nobody refers to is deleted.
3. **Download by address.** One operation answers with the image itself, so a page shows it with `<img src>`.

Screens send the upload with a plain `fetch(url, { method: "POST", body: file })`. [The mock](../studio/README.md#one-mock-in-the-page-and-over-http) learns type and size of the file, and can answer with a sample image. Test the upload in the service's own tests.

Base64 inside JSON works with every tool, but it is a third larger and has to fit into memory. Use it for small images only, such as a signature.

## Version numbers

| Change since the accepted version | From 1.0.0 | Below 1.0.0 |
|---|---|---|
| Breaking | 1.4.2 → 2.0.0 | 0.4.2 → 0.5.0 |
| Compatible | 1.4.2 → 1.5.0 | 0.4.2 → 0.4.3 |
| Text and examples only, no new error code | Not needed | Not needed |

## Accept a version

1. Edit `openapi.yaml` and raise its version. Update the fixtures, mock, tests and trace table in the same change.
2. Run `compare` with the accepted file and put the list of breaking changes in the pull request. Run [`impact`](TRACEABILITY.md#what-the-impact-report-shows) for each operation in it, because a new value of a field reaches every screen that reads it.
3. Agree on it with whoever builds the client and the server.
4. Run the check first. Copy `openapi.yaml` over `openapi.accepted.yaml` only when it passed, then run it again. A contract that the check never read is not accepted, so without the packages the accepted file stays as it was. A changed accepted file in a diff means a new baseline, so review it as a decision.

While both files differ, the lower version stays the baseline and the higher one is a proposal.

## Deliver a breaking version

Merging both lanes is not enough. For a while old and new programs run side by side, and [the typed client](CLIENT.md) refuses a whole answer for one value that it does not know. One record with a new state can then hide a whole list. Compare in both directions before you choose the order.

| Command | Says | If it lists something |
|---|---|---|
| `compare old.yaml new.yaml` | What stops a client that is still old on the new server | Until every client is new, the server must not return a new value, must keep a removed field or operation, and must still accept an old request. A page that is open in a browser stays old until it is loaded again |
| `compare new.yaml old.yaml` | What stops a new client on a server that is still old. It also ends with a version that went back, which is expected here | The server goes first |

If both list something, the server goes first in a form that serves old and new clients. It returns the new value, drops what was removed and refuses old requests only after the clients have followed, so it needs a switch or a second release for that. Write down as well how stored records get back to the old version, and from which moment something is lost on that way. [Kos Beres](https://github.com/href0/karsa/tree/main/examples/kos-beres/changes/2-close-without-repair) is a worked example.

## Limits

Only OpenAPI 3.0 is supported. References to other files and recursive schemas stop the check with a message. A renamed path parameter counts as a removed operation. [The typed client](CLIENT.md) is written from the same file. A matching contract says nothing about a running server. [Provider tests](PROVIDER_TESTS.md) cover that.

# Traceability rules

These rules let a person or a script see what a business change touches, and fail a review when a screen, operation or test was left behind. They apply to any project. The tool in `tools/trace/` knows no product.

## Run the check

It needs no package. It reads `openapi.yaml` with the YAML reader stored in `tools/contract`, so a key given twice or a missing operationId is found offline too. When the packages of [the contract check](CONTRACTS.md#run-the-check) are installed, it also checks the file against the OpenAPI schema before it reads the operations. Without them it says so in a note, and the contract check does that part. Both commands only read.

```sh
node tools/trace/trace.mjs check path/to/your/spec
node tools/trace/trace.mjs impact BR-02 path/to/your/spec
```

`check` takes directories and treats every directory below them that holds TRACEABILITY.md or PRD.md as one specification. `impact` takes any ID or operationId and one specification. In the Karsa repository `python3 scripts/check.py` runs the check for the examples, together with [the tests of the rules](../tools/trace/test.mjs).

## One home for each ID

An ID is a kind, a hyphen and a number. It keeps its meaning. When a requirement ends, retire its number and never give it to something else. `BR-2` and `BR-02` are two different IDs.

| ID | Defined in | Must be in the trace table |
|---|---|---|
| `REQ` requirement | PRD.md | Yes |
| `BR` business rule | PRD.md, or DOMAIN.md if the project keeps all its rules there | Yes |
| `SCR` screen | DESIGN.md | Yes |
| operationId | openapi.yaml, or OPERATIONS.md when there is no HTTP API | Yes |
| `TC` test | TESTS.md | Yes |
| `OQ` open decision | PRD.md | No |
| `CMP` component | DESIGN.md for a new interface, COMPONENTS.md for an existing one | No |
| `CF` finding | COMPONENTS.md | No |
| `NFR`, `INV`, `ADR` | ARCHITECTURE.md | No |

An ID is defined where it opens a table row, a heading, or a list item followed by `·`, a colon or a dash. Everywhere else it is a reference. In its home file a heading may give the details of a row, and a later table with other columns may add details to IDs that are already defined. It counts as such a table when at least half of its IDs are known, and an unknown ID in it is reported as missing, or as a duplicate when another file defines it. Put such tables below the rows that define their IDs.

Any other prefix, such as `STU-01`, is not checked.

## Operations without HTTP

Some screens call the server without HTTP, such as the server functions of a hosted script. Such a project keeps its operations in [OPERATIONS.md](../templates/OPERATIONS.md) instead of `openapi.yaml`, `contract-cases.json` and `fixtures.json`. The first column of its table is the operation name, exactly as the code calls it, and the other columns give what it does, who calls it, its input, its success, its error codes and its rules. The trace check reads the names from there, so a renamed or missing operation is found in the trace table, DESIGN.md and every other operation column, as with a contract. A specification holds one of the two files, never both. Nothing compares the inputs and answers with the code, so name each refusal in a test. The contract check and the tools for an HTTP server do not apply.

## Allowed links

TRACEABILITY.md is the only place that decides which IDs belong together. All other files hold the meaning.

- A row links **exactly one requirement** to the rules, screens, operations, fixtures and tests that serve it. Everything in one row counts as linked. Use a second row when a rule touches fewer things than the rest.
- A cell holds IDs separated by commas, a range such as `TC-01 to TC-03`, or – when nothing applies. A cell whose IDs do not exist yet holds only a prompt, such as `<TC>`. Text belongs in other columns, such as Owner or Evidence.
- The tool recognizes columns by the IDs in them, so headers may be in any language. Two depend on their header: Operation, or a word that starts with the same three letters, and Fixture.
- A fixture is a path inside the specification. After `#` comes a JSON pointer for a .json file, or a text that must occur in any other file, such as `fixtures.json#/order` or `fixtures.js#A-0930`. A project on the [studio](../studio/README.md) keeps its mock beside `spec/`. Name its records as `../blueprint/mock.js#C-204`.
- A second table lists IDs that are **left out on purpose**, each with a reason.
- Other files may repeat a link, such as the Rule column in PRD.md. The trace table must then hold it too. It may hold more.

## What the check reports

Each problem names the affected IDs and every file and line where they appear.

| Word | Meaning |
|---|---|
| `missing` | An ID, operation or fixture is named but defined nowhere, or its home file is gone |
| `orphan` | An ID is defined, but no row links it to anything and no reason is given |
| `duplicate` | One ID is defined twice or in two files |
| `mismatch` | A home file links two IDs that the trace table does not link, or an ID is both linked and left out |
| `unreadable` | A cell holds something else than IDs, or the contract cannot be read |
| `unfilled` | Not wrong, but not done. The trace table still holds a starter prompt, or an ID has no link yet while the table or its own entry holds one. The sample contract counts as an entry until its title is changed. A prompt is words in angle brackets, such as `<role>`. Comparisons such as `< 5`, addresses, HTML tags and text in backticks are not |

A specification with only `unfilled` entries is still being written, for example during discovery. The check names every place and ends with its own exit code, never with 0. As soon as one other problem exists, the check fails as before, and a finished table turns each missing link into `orphan`.

A requirement or rule without a test is a note and not a failure. The person who reviews decides whether it needs one.

**Small scopes stay small.** A column, row or section may be absent. If a whole home file is absent while the table still names its IDs, record the file under "Omitted sections" in PRD.md, as [the starter pack](../templates/README.md#what-can-be-left-out) asks. The check then trusts the trace table for those IDs and says so. Without that record it fails, because a deleted file looks the same.

## What the impact report shows

- Requirements, screens, operations, tests and fixtures from every row with that ID, and other rules in those rows.
- For an ID that is in no row, such as an open decision, the IDs that its own entry names. Run `impact` for each of them.
- Entries of contract-cases.json whose schema is used by those operations.
- Every other line in the specification directory that names the ID, code included. The copy of the files that the [studio](../studio/README.md) builds is skipped.

Follow the list, then run the check again. The list is complete only when the check passes, and the command says so when it does not.

## For scripts

Add `--json` to either command for one JSON object on standard output.

| Exit code | Meaning |
|---|---|
| 0 | In order |
| 1 | The specification has problems, or the ID is unknown |
| 2 | The command could not run: wrong arguments, no such directory, or no specification in it |
| 3 | Nothing is wrong, but starter prompts are left. Treat it as a failure for work that should be finished |

`check` returns `ok` and `specs`, each with `spec`, `ok`, `count`, `problems` (`kind`, `ids`, `at`, `message`) and `notes`. `impact` returns `ok`, `exists`, `id`, `title`, `at`, `leftOut`, `rows`, `affected` with one list per kind, `named`, `fixtures`, `contractData`, `mentions` and `problems`. With exit code 2 the object holds `ok` and `error`. The words in the table above are stable. Sentences in `message` may change.

## Limits

- The tool compares IDs. It cannot see that a rule was reworded while its screens stayed the same. Run `impact` for every rule you change.
- A test counts as present when TESTS.md defines it. Whether it runs and passes is for the project's own test command.
- A state or a field has no ID. A new value of one can reach more screens than the rule behind it. [The contract comparison](CONTRACTS.md#accept-a-version) names every operation that returns it, so run `impact` for those too.
- Links are direct. A rule that shares an operation with your rule is not listed, unless they share a row.
- A stale operation name inside a sentence is not found. Tables with an Operation column are checked.
- Only .md files are read for definitions and missing IDs, and tables need a `|` at the start of each line. Text in code blocks and comments is skipped.
- A reference inside a link to another project is skipped. Other text that names a foreign ID is read as a reference to your own.
- OpenAPI has the limits of [the contract check](CONTRACTS.md#limits).

# Operations

Use this file instead of openapi.yaml when the screens call the server without HTTP, such as server functions of a hosted script, a desktop backend or a queue. Copy it to the specification and delete openapi.yaml, contract-cases.json and fixtures.json there. Keep one of the two files, never both. The [trace check](https://github.com/href0/karsa/blob/main/docs/TRACEABILITY.md#operations-without-http) reads the first column as the operation names and checks every link to them. Nothing checks the inputs and answers against the code, so a test names each refusal.

Write the name exactly as the code calls it. Errors use the codes of the error mapping in [DOMAIN.md](DOMAIN.md#error-mapping). Without DOMAIN.md, the Errors column is where the codes are defined.

| Operation | Does | Called by | Input | Success | Errors | Rules |
|---|---|---|---|---|---|---|
| <operationName> | <one sentence> | <role or trigger> | <fields with their types and limits> | <what it returns or changes> | <code: when, for each refusal> | <BR IDs> |

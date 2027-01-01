---
name: karsa-contract
description: Specify a REST contract and examples for independent frontend and backend delivery.
---

# contract

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Commands, data constraints and error cases, inline or from DOMAIN.md. When code that serves HTTP is being written, also that code: the contract comes with it in the same turn, without a separate request, as [the assistant](../karsa-assistant/SKILL.md#the-api-contract-comes-with-the-code) says. Its operations, fields and errors are those the code serves.

## Procedure

1. When the screens call the server without HTTP, such as the server functions of a hosted script, list each operation with its input, success and error codes in OPERATIONS.md from the [starter files](../../templates/OPERATIONS.md) instead of the steps below, and name each refusal in a test. See [operations without HTTP](../../docs/TRACEABILITY.md#operations-without-http). Otherwise map each external command to a stable operationId, HTTP method and route. When a requirement holds a photo or another file, first read [how to handle files](../../docs/CONTRACTS.md#photos-and-other-files). The typed client and the provider tests speak JSON only.
2. Define required fields, units, nullable values, success responses and typed errors. Include retry and authorization semantics.
3. Provide valid examples and one invalid case per command; save in contract-cases.json when authorized. With an applicable saved specification, authorization and prerequisites, check them against the schemas with `node tools/contract/contract.mjs check <spec directory>`.
4. Identify breaking changes and choose the version with [the contract rules](../../docs/CONTRACTS.md). For authorized saved work, copy the agreed (not merely proposed) contract to openapi.accepted.yaml before dependent work starts, and only after `node tools/contract/contract.mjs check <spec directory>` ran and passed. When it did not run, such as without its packages or a network, leave openapi.accepted.yaml as it was and tell the owner in the reply that the contract was not checked, with the command that installs the packages. A contract that nobody checked is not accepted.

## Deliverables

Return the requested contract advice inline or write or update openapi.yaml, contract-cases.json, openapi.accepted.yaml, or OPERATIONS.md instead of the first three, and TRACEABILITY.md for authorized saved work as their editor; otherwise propose contributions. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A consumer can construct a request and handle each documented outcome without guessing.

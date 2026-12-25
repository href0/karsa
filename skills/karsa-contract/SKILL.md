---
name: karsa-contract
description: Specify a REST contract and examples for independent frontend and backend delivery.
---

# contract

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Commands, data constraints and error cases from DOMAIN.md.

## Procedure

1. Map each external command to a stable operationId, HTTP method and route. When a requirement holds a photo or another file, first read [how to handle files](../../docs/CONTRACTS.md#photos-and-other-files). The typed client and the provider tests speak JSON only.
2. Define required fields, units, nullable values, success responses and typed errors. Include retry and authorization semantics.
3. Create valid examples and one invalid case per command in contract-cases.json. Check them against the schemas with `node tools/contract/contract.mjs check <spec directory>`.
4. Identify breaking changes and choose the version with [the contract rules](../../docs/CONTRACTS.md). Copy the agreed contract to openapi.accepted.yaml before dependent work starts.

## Deliverables

Write or update openapi.yaml, contract-cases.json, openapi.accepted.yaml, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A consumer can construct a request and handle each documented outcome without guessing.

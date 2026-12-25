---
name: karsa-contract
description: Specify a REST contract and examples for independent frontend and backend delivery.
---

# contract

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Domain commands, data constraints and error cases.

## Procedure

1. Map each external command to a stable operationId, HTTP method and route.
2. Define required fields, units, nullable values, success responses and typed errors. Include retry and authorization semantics.
3. Create valid examples and one invalid case per command. Check them against the schemas.
4. Identify breaking changes and record the reviewed revision before dependent work starts.

## Deliverables

Write or update openapi.yaml, TRACEABILITY.md in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A consumer can construct a request and handle each documented outcome without guessing.

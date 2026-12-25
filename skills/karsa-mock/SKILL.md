---
name: karsa-mock
description: Implement a local mock from an API contract for frontend integration and regression exercises.
---

# mock

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

openapi.yaml, synthetic fixtures and the lifecycles in DOMAIN.md.

## Procedure

1. Put the records into fixtures.json and the rules into `api()` in blueprint/mock.js. The prototype and `node studio/mock.mjs .` use the same function, so never write the rules a second time. See [one mock](../../studio/README.md#one-mock-in-the-page-and-over-http). Only a project without the canvas needs its own local server, with a [reset for tests](../../docs/PROVIDER_TESTS.md#reset-for-tests-only).
2. Use contract field names and status codes. Support stateful commands, reads and at least one conflict.
3. Replay each worked example, over HTTP with [provider tests](../../docs/PROVIDER_TESTS.md) when others build on the mock. Confirm rejected requests leave state unchanged.
4. Document differences from production including storage, identity and concurrency.

## Deliverables

Write or update blueprint/mock.js, fixtures.json in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A clean start reproduces both a successful transition and a rejected one.

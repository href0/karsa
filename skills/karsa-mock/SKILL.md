---
name: karsa-mock
description: Implement a local mock from an API contract for frontend integration and regression exercises.
---

# mock

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

openapi.yaml, synthetic fixtures and the lifecycles in DOMAIN.md.

## Procedure

1. Bind a local server to loopback with deterministic initial records and a [reset for tests](../../docs/PROVIDER_TESTS.md#reset-for-tests-only).
2. Use contract field names and status codes. Support stateful commands, reads and at least one conflict.
3. Replay each worked example. Confirm rejected requests leave state unchanged.
4. Document differences from production including storage, identity and concurrency.

## Deliverables

Write or update mock.py, fixtures.json in the target project. When a prototype on the [shared studio](../../studio/README.md) runs without a server, keep the same rules and records in blueprint/mock.js. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A clean start reproduces both a successful transition and a rejected one.

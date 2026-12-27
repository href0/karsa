---
name: karsa-mock
description: Implement a local mock from an API contract for frontend integration and regression exercises.
---

# mock

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Available contract, synthetic fixtures and lifecycles, inline or from openapi.yaml and DOMAIN.md.

## Procedure

1. For authorized saved mock implementation, put the records into fixtures.json and the rules into `api()` in blueprint/mock.js. The prototype and `node studio/mock.mjs .` use the same function, so never write the rules a second time. See [one mock](../../studio/README.md#one-mock-in-the-page-and-over-http). Only a project without the canvas needs its own local server, with a [reset for tests](../../docs/PROVIDER_TESTS.md#reset-for-tests-only).
2. Use contract field names and status codes. Support stateful commands, reads and at least one conflict.
3. When authorized and runnable, replay each worked example, over HTTP with [provider tests](../../docs/PROVIDER_TESTS.md) when others build on the mock. Confirm rejected requests leave state unchanged.
4. Document differences from production including storage, identity and concurrency.

## Deliverables

Return the requested mock design or findings inline, or write or update blueprint/mock.js, fixtures.json for authorized saved work as their editor; otherwise propose contributions. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

A clean start reproduces both a successful transition and a rejected one.

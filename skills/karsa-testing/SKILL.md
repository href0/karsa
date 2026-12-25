---
name: karsa-testing
description: Build acceptance, negative and contract tests from a trace table.
---

# testing

Use the current project brief and [review rules](../../rules/README.md). Treat unconfirmed details as assumptions. Preserve earlier decisions unless current evidence changes them.

## Inputs

Requirements in PRD.md, examples in openapi.yaml and contract-cases.json, and the reset procedure of the mock.

## Procedure

1. Give each scenario a TC identifier and fresh seed. Define the initial state, every actor, the order of their requests and precise assertions.
2. Exercise boundary amounts, permission errors, invalid transitions and retries. When two people can want the same record, run both orders and check what the second one receives.
3. Check response schema and resulting state separately. Confirm rejected writes leave no side effects.
4. Define each test in TESTS.md and link it to one requirement per row in TRACEABILITY.md. Run `node tools/trace/trace.mjs check <spec directory>` and judge its notes on rules without a test. Identify gaps that require a real service.
5. When somebody builds on the mock or a service, write scenarios that go over HTTP in provider-cases.json and replay them with `node tools/provider/provider.mjs <spec directory> --url <address>` on the mock and on each service. For requests at the same time, prove that the test can fail. See [provider tests](../../docs/PROVIDER_TESTS.md).
6. When a client and a second server exist, write what a person does as journeys in journeys.json and run `node tools/journey/journey.mjs <spec directory>`. Record a difference between the servers only with a reason and an owner, and break a copy of one server to see that it is noticed. See [journeys](../../docs/JOURNEYS.md).

## Deliverables

Write or update TESTS.md, TRACEABILITY.md and, when steps 5 and 6 apply, provider-cases.json, journeys.json in the target project. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every critical rule maps to an executable check or a named manual review.

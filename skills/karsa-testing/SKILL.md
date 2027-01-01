---
name: karsa-testing
description: Build acceptance, negative and contract tests from a trace table.
---

# testing

Follow the [shared outcome and authorization boundaries](../karsa-assistant/SKILL.md) and [shared-file editor rules](../../docs/WORKFLOW.md#shared-files). Direct use requires no assistant activation or setup. Use the current brief and applicable [review rules](../../rules/README.md); preserve accepted decisions and label assumptions.

## Inputs

Available requirements, examples and reset procedure, inline or from PRD.md, openapi.yaml and contract-cases.json.

## Procedure

1. For requested test design or execution, give each scenario a TC identifier and fresh seed. Define the initial state, every actor, the order of their requests and precise assertions.
2. Design checks for, and when authorized and runnable exercise, boundary amounts, permission errors, invalid transitions and retries. When two people can want the same record, specify both orders and the second result; run both when execution is authorized and possible. A negative test does not stop at the refusal: it follows the way out that the rule names to a success, or shows the open decision that holds it. When the way out is refused too, report the loop to product instead of asserting the refusal as correct. Each example marked as the owner's own gets a test. When the owner's example joins records, the test asserts the level that the product states for each counting rule, per record or for the whole. Do not assert a per-record result for a joined case unless the owner or an open decision's default chose it; report the missing choice to product instead.
3. When execution is authorized and prerequisites exist, check response schema and resulting state separately. Confirm rejected writes leave no side effects.
4. Define each test and its requirement link; use TESTS.md and TRACEABILITY.md for authorized saved work. When applicable, authorized and runnable, run `node tools/trace/trace.mjs check <spec directory>` and judge its notes on rules without a test. Identify gaps that require a real service.
5. When HTTP verification is authorized and somebody builds on the mock or a service, write scenarios that go over HTTP in provider-cases.json and replay them with `node tools/provider/provider.mjs <spec directory> --url <address>` on the mock and on each service. For requests at the same time, prove that the test can fail. See [provider tests](../../docs/PROVIDER_TESTS.md).
6. When journey verification is authorized and a client and a second server exist, write what a person does as journeys in journeys.json and run `node tools/journey/journey.mjs <spec directory>`. Record a difference between the servers only with a reason and an owner, and break a copy of one server to see that it is noticed. See [journeys](../../docs/JOURNEYS.md).

## Deliverables

Return the requested evidence or test design inline, or write or update TESTS.md, TRACEABILITY.md and, when steps 5 and 6 apply, provider-cases.json, journeys.json for authorized saved work as their editor; otherwise propose contributions. Distinguish planned from executed tests and record missing prerequisites. Use the relevant [starter files](../../templates/) when available. List the paths changed and any unresolved decisions.

## Completion check

Every critical rule maps to an executable check or a named manual review. Every refusal test reaches its way out's success or names the open decision, every example in the owner's words has a test, and no test of a joined case asserts a level that nobody chose.

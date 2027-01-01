# Acceptance tests

One row per test. Add a block below for a test that needs more, such as several actors, an order or a lost answer.

| ID | Requirement | Scenario | Expected response and stored state | Evidence |
|---|---|---|---|---|
| TC-01 | REQ-01 | <seed, actor, command and input> | <status, key values, what is stored> | <test path, manual result or pending> |

## TC-02 · <requirement>
- Seed and actors: <fixture, and what each actor has seen>
- Actions in order: <1. actor, command and input. 2. next actor>
- Expected response: <status, schema and key values for each action>
- Expected stored state: <values, also for whoever was refused>
- Denied path: <invalid actor or guard, then the way out to its success>
- Retry and cleanup: <expected repeat behavior and reset>
- Two at once: <run both orders. Say if the order is simulated or the requests overlapped on two connections>
- Evidence: <test path or manual result>

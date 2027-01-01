# Handoff

Write in the language of the project. Keep the labels below, the header “Lane” and a heading per lane, because `check` looks for them.

- Feature and revision: <ID and commit>
- Status: <draft, reviewed or accepted with reviewer>
- Decisions and open assumptions: <links>
- Checks: <command, result, date>
- Not checked: <what nobody has run or looked at, and why>
- Unfinished work: <branch, last pushed commit, what exists on one computer only, who continues and who merges, or “none”>
- Next action: <smallest useful change>

## Frozen for every lane

Lanes read these files and do not edit them. Only the named editor does, by the steps in [changing an agreement](../docs/WORKFLOW.md#changing-an-agreement).

| What | Where | Version or commit | Only editor |
|---|---|---|---|
| Requirements, rules, screens | PRD.md, DOMAIN.md, DESIGN.md | <commit> | <person or lane> |
| API contract | openapi.accepted.yaml | <version> | <person or lane> |
| Languages, storage, folders | <ADR in ARCHITECTURE.md> | <commit> | <person or lane> |
| Mock and its records | <blueprint/mock.js, fixtures.json> | <commit> | <person or lane> |

## Lanes

No path stands in two rows. Inputs name every file a lane has to read, also the rules, the records and the guide of a tool. Remove the lanes, their sections and “Integration” when one person does everything in order.

| Lane | Inputs | Owned files | First check | Exit condition |
|---|---|---|---|---|
| Frontend | <flows and screens, rules, tokens, contract, mock> | <paths> | <command that runs before any work, and its result> | <flow from DESIGN.md, finished on the mock> |
| Backend | <contract, rules, error mapping, invariants, provider cases, fixtures, mock> | <paths> | <command and result> | <provider cases on the service, and what must fail in a damaged copy> |
| QA | <rules, tests, trace table, fixtures, mock> | <paths, with the tests, the trace table and the page data of the canvas> | <command and result> | <repeatable evidence per test, and the damage that is noticed> |

Each lane writes its result, open questions and proposed changes to <pull request or file>. <Person or lane> takes them over into the files above and into this one.

### Frontend

- Stands in for the other lanes: <mock and its start, and where role and name of the person come from without sign-in>
- To test: <how the records are reset, how one answer gets lost, in which browser, and what counts without one>
1. <first screen or flow, its operations and the files to create>. Done when <what can be run or seen>
2. <next task>. Done when <evidence>

### Backend

- Test mode: <how the service starts for tests, with its port, data file, reset and synthetic people, and that all of it is off otherwise>
1. <storage and constraints of the first operation>. Done when <evidence>
2. <next task>. Done when <evidence>

### QA

- Compares: <mock and service, with every difference that is intended>
1. <rule without a refused case>. Done when <evidence>
2. <damage a copy of the mock, and see which test notices>. Done when <evidence>

## Owner setup

For an owner who installs or runs the result without a developer. Write it in the owner's words. Remove this section when a developer sets it up and keeps it running.

- Device and time: <laptop, phone or both, which browser, and about how long the setup takes>
- Accounts: <each account the owner needs, who pays, and what stays free>
- Steps: <a numbered list here, or the guide that holds it, such as SETUP.md>
- Warnings they will see: <for example a screen that calls the app unverified, why it appears and what to press>
- After a change: <what the owner repeats, such as a new deployment, or nothing>
- Who can help: <a person or a place, when a step fails>

## Waiting on the owner

What only the owner can decide, approve or give access to, including an ADR that is still proposed. The text of an open question stays in [PRD.md](PRD.md). Remove this section when nothing waits.

| Waiting for | Asked | Holds up | Can go on meanwhile |
|---|---|---|---|
| <OQ ID, an ADR still proposed, or the approval or access that is needed> | <date and where> | <lane or task> | <work that does not depend on it> |

## Integration

- Merge order: <which lane first, and what the next one runs again after it>
- Run by: <lane or person, with the command>
- Starts from: <the stored records, how to load them, and the first ID that a new record gets>
- Scenario: <flow from DESIGN.md with people and values, one step per line>
- Expected end: <stored records with their key values>

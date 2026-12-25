# Architecture

Rules come from [PRD.md](PRD.md), states and failures from [DOMAIN.md](DOMAIN.md). This file says where they are enforced. No service exists. The design below is a proposal for whoever builds one.

## Context and constraints

Members and managers use the same application on a phone. The sign-in knows who they are and who is a manager. Nothing that the phone says about a role or a name is trusted. Submitting a claim and paying it out are outside this scope.

```mermaid
flowchart LR
  Phone -->|decision, no name and no role| Service
  Service -->|person and role| SignIn
  Service --> Database
```

## Non-functional requirements

| ID | Quality | Target and condition | Source and status | How it is checked |
|---|---|---|---|---|
| NFR-01 | Correctness | One decision per claim, also when two managers send one at the same moment | BR-03 | TC-05 in both orders. A real race is pending |
| NFR-02 | Accessibility | WCAG 2.2 AA, from 360 px width | Karsa review rules | Keyboard and contrast checks. A screen reader is pending |
| NFR-03 | Load, response time, downtime and data loss | Not set. Owner: product owner | – | – |

## Read and write paths

Read: request → person and role → own claims, or all claims for a manager → the 100 newest.

Write: request → person and role → role check → claim → own-claim check → data check → transaction → stored claim.

## Transaction boundaries

| Command | Locks or version check | Changes together | Stays outside | Two at once |
|---|---|---|---|---|
| decideClaim | Update only where the state is still WAITING | state, decided_by, decided_at, reason | A message to the claimant | The first commit wins. The other manager receives ALREADY_DECIDED and reads the stored decision |

## Server-owned invariants

The screen hides the buttons on a manager's own claim. That helps the person and protects nothing. A request can be sent without the screen, and the prototype shows it.

| ID | Invariant | Rule | Enforced at | Second guard | Evidence |
|---|---|---|---|---|---|
| INV-01 | decided_by is never the claimant | BR-01 | decideClaim, before the data is read | Table check: decided_by is null or differs from claimant | TC-02 on the mock. The table check is pending |
| INV-02 | A decided claim never changes | BR-03 | The update names the state WAITING | None. A later correction needs its own command, OQ-01 | TC-04 and TC-05 on the mock |
| INV-03 | A rejection has a reason, an approval has none | BR-04 | decideClaim | Table check on state and reason | TC-06 on the mock. The table check is pending |

## Critical path trace

| Step | Decision | Source | Evidence |
|---|---|---|---|
| Requirement | REQ-01, BR-03 | PRD.md | |
| Permission | A manager who is not the claimant, checked on the server | DOMAIN.md | TC-02, TC-03 |
| Storage constraint | One update of a waiting claim | INV-02 | Pending |
| Response | The stored claim, also after a repeat | decideClaim | TC-01, TC-04 |
| Response, other person | ALREADY_DECIDED, then the stored decision from the list | decideClaim | TC-05 |
| Recovery, refused | Another manager decides, or the decision that is stored stands | DOMAIN.md | TC-02, TC-05 |
| Recovery, no response | Send the same decision again | DOMAIN.md | TC-04 |

## Production controls and mock behavior

A passing mock proves the agreed behavior, not the control.

| Control | Production requires | Mock does | Gap closed by |
|---|---|---|---|
| Identity | Person and role from a verified session | Takes the name that the prototype sends | Backend lane |
| Durability | Committed before the response | Memory of the page, gone after a reload | Backend lane |
| Concurrency | One conditional update | One request at a time, in a chosen order | Backend lane, TC-05 on two connections |
| Record of who read a claim | Product owner decides | None | OQ-04 |

## ADR-01 · A repeat is recognized by its content

- **Status:** proposed
- **Context:** a phone may lose the answer to a decision. Sending it again must neither fail nor write a second time.
- **Choice:** the server compares person, decision and reason with the stored ones. If they are equal, it returns the stored claim.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| Compare with the stored decision | One comparison, nothing extra to store | A manager who presses twice on purpose sees the same result as after a lost answer. That is correct here | INV-02 |
| A request key from the phone | A table of keys and a rule when to delete them | A key that was lost with the page makes the repeat look like a new decision | INV-02 |

- **Consequences:** this works because a claim takes one decision. A command that may run twice with the same content needs a key.
- **Revisit when:** a decision can be changed, OQ-01.

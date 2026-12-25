# Claims, roles and decisions

Requirements, business rules and open decisions live in [PRD.md](PRD.md).

## Role matrix

| Action | Record scope | Member | Manager | Rule |
|---|---|---|---|---|
| listClaims | Claims of the team | own only, others are left out | yes | BR-05 |
| decideClaim | A waiting claim of the team | no | yes, except their own | BR-01, BR-02 |

The server reads the person and the role from the session. An unknown caller receives 401 before any other check. A manager is a member too and can have claims.

## Entities

| Entity | Identity | Owner | Independent states | Invariant |
|---|---|---|---|---|
| Claim | Number such as C-204, assigned by the server | The claimant | One: waiting, approved or rejected | The person who decided is never the claimant (BR-01). A decided claim never changes again (BR-03) |

## Data dictionary

| Entity.field | Type and unit | Allowed values | Empty means | Set by | Changes when | Source |
|---|---|---|---|---|---|---|
| Claim.claimant | text | A person of the team | Never empty | Server, from the session of the person who submitted | Never | Proposal. Names are unique in this invented team. A real service uses an account number |
| Claim.title | text, 1 to 80 characters | Any | Never empty | Claimant | Never in this scope | Proposal |
| Claim.spent_on | calendar date | A past day | Never empty | Claimant | Never in this scope | Proposal |
| Claim.amount | integer, whole IDR | 1 or more | Never empty | Claimant | Never. A decision takes or refuses the whole amount | Proposal |
| Claim.state | text | WAITING, APPROVED, REJECTED | Never empty | Server | decideClaim, once | BR-03 |
| Claim.decided_by | text | A manager who is not the claimant | null while waiting | Server, from the session | decideClaim, once | BR-01 |
| Claim.decided_at | timestamp with offset | Time of the server | null while waiting | Server | decideClaim, once. A repeat keeps it | BR-03 |
| Claim.reason | text, 1 to 200 characters | Any | null while waiting and after an approval | Manager | decideClaim, once | BR-04 |

What a person spent and why a claim was rejected is personal. The claimant and the managers may read it (BR-05). Keep it out of logs.

## Lifecycle of a claim

```mermaid
stateDiagram-v2
  [*] --> WAITING
  WAITING --> APPROVED : decideClaim, approved
  WAITING --> REJECTED : decideClaim, rejected with a reason
  APPROVED --> [*]
  REJECTED --> [*]
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| decideClaim | Manager | WAITING | The manager is not the claimant. A rejection has a reason | APPROVED or REJECTED | FORBIDDEN, NOT_FOUND, SELF_APPROVAL, INVALID_REQUEST, ALREADY_DECIDED | The same decision by the same manager returns the stored claim. Nothing is written |

**Forbidden** — Changing or withdrawing a decision, deciding a part of an amount, and deciding for a colleague. No command does it.

## Time and calendar

| Question | Answer |
|---|---|
| Whose clock decides, and in which zone? | The server clock, shown in Asia/Jakarta. The zone has no clock changes |
| Which day does a record belong to, and when does that day end? | No rule here compares days. `spent_on` is the day on the receipt |
| Which fields are dates and which are timestamps? | `spent_on` is a date, `decided_at` a timestamp |
| What does the client send, and what does the server send? | The client sends no time. The server sends `decided_at` with its offset |
| What does a person see? | Day and time in Asia/Jakarta |

## Error mapping

Number the checks in the order the server runs them. The first failure wins. A refusal leaves the stored claim unchanged.

| Order | Command | Failure | Condition | Status and code | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | all | Unknown caller | No valid session | 401 UNAUTHENTICATED | *Sign in again* | Sign in, then look at the claim before deciding |
| 2 | decideClaim | Not a manager | The role of the session | 403 FORBIDDEN | *Only a manager can decide a claim* | Wait for a manager |
| 3 | decideClaim | Unknown claim | No claim with this number | 404 NOT_FOUND | *This claim does not exist* | Reload the list |
| 4 | decideClaim | Own claim | The caller is the claimant | 403 SELF_APPROVAL | *You cannot decide your own claim* | Ask another manager |
| 5 | decideClaim | Wrong data | Unknown decision, a rejection without a reason or with more than 200 characters, an approval with a reason | 400 INVALID_REQUEST | *The server could not read this decision* | Correct the reason and send again |
| 6 | decideClaim | Decided before | The claim has another decision, or one by another manager | 409 ALREADY_DECIDED | *This claim was decided first by someone else* | Read the stored decision. It is final |
| – | decideClaim | No response | Timeout or lost connection | None, stored state unknown | *No answer from the server* | Send the same decision again, or reload the list |

A member learns nothing from check 2, because it runs before the claim is looked up.

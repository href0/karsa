# Architecture

Rules come from [PRD.md](PRD.md), states and failures from [DOMAIN.md](DOMAIN.md). This file says where they are enforced.

## Context and constraints

<Actors, systems, what is trusted, what is outside this scope>

```mermaid
flowchart LR
  Client -->|untrusted input| Service
  Service --> Database
```

## Non-functional requirements

Never invent a target. Write "Not set" with an owner when nobody has agreed on a number.

| ID | Quality | Target and condition | Source and status | How it is checked |
|---|---|---|---|---|
| NFR-01 | <load, latency, availability, recovery, retention, privacy, accessibility> | <number, unit, percentile, load> | <agreed by whom, proposed or not set> | <command, test or review> |

## Read and write paths

<Read: request → authentication → permission → query → response, with the largest result allowed>

<Write: request → authentication → permission → validation → transaction → response>

## Transaction boundaries

| Command | Locks or version check | Changes together | Stays outside | Two at once |
|---|---|---|---|---|
| <verb> | <row, unique key or version> | <tables and columns> | <messages, printing, calls to other services> | <winner and what the loser receives> |

## Server-owned invariants

A client check helps the user. It never counts as enforcement.

| ID | Invariant | Rule | Enforced at | Second guard | Evidence |
|---|---|---|---|---|---|
| INV-01 | <what must hold after every commit> | BR-01 | <command guard inside the transaction> | <constraint, or none and why> | <test, or pending> |

## Critical path trace

Follow the command that costs the most when it is repeated or when two people send it at once.

| Step | Decision | Source | Evidence |
|---|---|---|---|
| Requirement | <REQ and BR> | PRD.md | |
| Permission | <who, checked where> | DOMAIN.md | |
| Storage constraint | <guard and constraint> | INV-01 | |
| Response | <first and repeated result> | <operationId> | <TC> |
| Response, other person | <what the one who came second receives, or "one actor only"> | <operationId> | <TC> |
| Recovery, refused | <what that person can do next, allowed by every invariant> | PRD.md, DOMAIN.md | |
| Recovery, no response | <how a client finds out before it repeats> | DOMAIN.md | |

## Data and operations

<Indexes for the queries above, migration sequence with a rollback point, retention, backup and restore, monitoring, failure isolation>

## Production controls and mock behavior

A passing mock proves the agreed behavior, not the control.

| Control | Production requires | Mock does | Gap closed by |
|---|---|---|---|
| Identity | <authenticated principal> | <synthetic role> | <work item> |
| Durability | <committed before the response> | <memory, lost on restart> | <work item> |
| Concurrency | <atomic guard> | <one request at a time> | <work item> |

## ADR-01 · <Decision>

One decision names the languages, the storage, the folders and how a service starts for tests. [Work packages](HANDOFF.md) need it.

- **Status:** <proposed, accepted by whom and when, or replaced by ADR-nn>
- **Context:** <force or constraint that requires a choice>
- **Choice:** <what we do>

| Option | Cost to build and run | Owner's effort to install, run and update | When it fails | Meets |
|---|---|---|---|---|
| <chosen> | <effort> | <device and time, accounts, warnings they will see, what they repeat after a change, or who does it for them> | <effect and recovery> | <INV and NFR IDs> |
| <alternative> | <effort> | <the same for this option> | <effect and recovery> | <IDs it misses> |

- **Consequences:** <what becomes harder, and each screen and state of the approved mockup that this choice cannot keep, with the OQ ID that asks the owner to approve the change>
- **Revisit when:** <measurable condition>

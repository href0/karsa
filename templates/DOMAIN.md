# Domain

Requirements, business rules and open decisions live in [PRD.md](PRD.md). Refer to their IDs here instead of repeating them.

## Role matrix

One row per command or protected read. Use yes, no or a condition. Record scope names the widest scope. When a role gets less, write it in the cell, such as "own only". Leave no cell empty.

| Action | Record scope | <role A> | <role B> | <role C> | Rule |
|---|---|---|---|---|---|
| <verb> | <own, team, all> | yes | no | <condition> | BR-01 |

State how the server learns who the caller is, and what an unknown caller receives.

## Entities

| Entity | Identity | Owner | Independent states | Invariant |
|---|---|---|---|---|
| <name> | <key and who assigns it> | <scope> | <axes or none> | <what always holds, with BR ID> |

## Entity relationships

Mark entities that exist only in storage or are proposed. A diagram never adds a rule that the tables lack.

```mermaid
erDiagram
  PARENT ||--o{ CHILD : contains
  PARENT {
    string id PK
  }
  CHILD {
    string id PK
    string parent_id FK
  }
```

## Data dictionary

| Entity.field | Type and unit | Allowed values | Empty means | Set by | Changes when | Source |
|---|---|---|---|---|---|---|
| <Entity.field> | <integer, IDR> | <range or list> | <null, zero and absent, each separately> | <server or client> | <command or never> | <contract, rule or proposal> |

Mark personal or confidential fields and say who may read them.

## Lifecycles

Give each independent state its own diagram. A command on one axis must not move the other unless a rule says so.

A state that is calculated on reading, such as overdue, gets no diagram. Put its formula in the data dictionary, and say under "Changes when" if time alone changes it.

```mermaid
stateDiagram-v2
  [*] --> STATE_A
  STATE_A --> STATE_B : command
  STATE_B --> [*]
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| <verb> | <role> | <state on each axis> | <condition> | <state on each axis> | <error code> | <effect> |

| <Axis 1> \ <Axis 2> | <STATE_A> | <STATE_B> |
|---|---|---|
| <STATE_X> | <reachable by> | never |

**Forbidden** — <Transitions that people will ask for and that no command allows>

## Time and calendar

| Question | Answer |
|---|---|
| Whose clock decides, and in which zone? | <server clock, zone name, clock changes or none> |
| Which day does a record belong to, and when does that day end? | <calendar day in that zone, or business day with its cut-off> |
| Which fields are dates and which are timestamps? | <fields of each kind> |
| What does the client send, and what does the server send? | <date, ID or timestamp with offset> |
| What does a person see? | <zone shown, and their own zone if it differs> |

Show a moment near a limit or a day end in every zone that matters. UTC matters when timestamps are stored or sent in it.

| Moment | UTC | <deciding zone> | <zone of another reader> |
|---|---|---|---|
| <last accepted moment> | <day and time> | <day and time> | <day and time> |

## Error mapping

Number the checks in the order the server runs them. The first failure wins, so two implementations give the same answer. When commands check the same failure at different points, give each its own row.

A refusal leaves the stored data unchanged. Name any exception under Condition.

| Order | Command | Failure | Condition | Status and code | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | <all, or the commands that run this check> | <name> | <what was checked> | <403 FORBIDDEN> | <message in the interface language> | <correct input, reload, retry or ask whom> |
| – | <every write> | No response | Timeout or lost connection | None, stored state unknown | <message> | <how to find out before repeating> |

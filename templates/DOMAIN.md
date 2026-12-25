# Domain

Requirements, business rules and open decisions live in [PRD.md](PRD.md). Refer to their IDs here instead of repeating them.

## Role matrix

One row per command or protected read. Use yes, no or a condition. Leave no cell empty.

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

```mermaid
stateDiagram-v2
  [*] --> STATE_A
  STATE_A --> STATE_B : command
  STATE_B --> [*]
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| <verb> | <role> | <state on each axis> | <condition> | <state on each axis> | <code> | <effect> |

| <Axis 1> \ <Axis 2> | <STATE_A> | <STATE_B> |
|---|---|---|
| <STATE_X> | <reachable by> | never |

**Forbidden** — <Transitions that people will ask for and that no command allows>

## Time and calendar

<Time zone, who decides the current business day, when a day ends, date versus timestamp, boundary example>

## Error mapping

Number the checks in the order the server runs them. The first failure wins, so two implementations give the same answer.

| Order | Failure | Condition | Status and code | Stored state | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | <name> | <what was checked> | <403 FORBIDDEN> | Unchanged | <message in the interface language> | <correct input, reload, retry or ask whom> |
| – | No response | Timeout or lost connection | None | Unknown | <message> | <how to find out before repeating> |

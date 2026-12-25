# Rantang rules and states

Requirements, business rules and open decisions live in [PRD.md](PRD.md).

## Role matrix

| Action | Record scope | Member | Organizer | Rule |
|---|---|---|---|---|
| getDay | Today, own choice | yes | yes | BR-03 |
| chooseMeal | Own choice | yes | yes | BR-01, BR-02 |
| listMeals | Whole team | no | yes | BR-03 |

The server reads the caller from the session. An unknown caller receives 401 before any other check.

## Lifecycle of a day

```mermaid
stateDiagram-v2
  [*] --> OPEN
  OPEN --> CLOSED : server clock reaches 10:00
  CLOSED --> [*]
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| chooseMeal | Member, organizer | OPEN | The meal is on today's menu | OPEN, one choice for the caller | DAY_CLOSED, UNKNOWN_MEAL | Same result, because the choice is replaced and not added |

## Time and calendar

The server decides the day and the closing time in Asia/Jakarta. The phone only shows them. A choice counts by the time the server receives it.

## Error mapping

| Order | Failure | Condition | Status and code | Stored state | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | Not allowed | A member asks for the whole list | 403 FORBIDDEN | Unchanged | *Only the organizer can open this list* | Ask the organizer |
| 2 | Closed | 10:00:00 or later | 409 DAY_CLOSED | Unchanged | *Choices closed at 10:00* | Ask the organizer named on the screen |
| 3 | Unknown meal | Not on today's menu | 422 UNKNOWN_MEAL | Unchanged | *This meal is not on today's menu* | Reload the menu |
| – | No response | Lost connection | None | Unknown until the next answer | *No answer from the server* | Confirm the wanted meal, also when it is the earlier one. Nothing counts as saved before an answer |

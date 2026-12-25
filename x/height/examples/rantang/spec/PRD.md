# Rantang · team lunch, revision 1

One person in a team collects everyone's lunch choice each morning and orders from a nearby kitchen. Late messages force a second call. All names are synthetic.

## Outcome

The organizer sends one complete list to the kitchen at 10:00, without asking anyone again.

- Actor: team member, organizer
- Today: a chat thread that the organizer counts by hand (assumption, not interviewed)
- Success: no second call to the kitchen for two weeks. The current number is unknown

## Scope

Included: today's menu, one choice per person, a fixed closing time, one list for the organizer.

Excluded: payment, several kitchens, delivery tracking, choices for another day.

| ID | User story | Rule | Given / When / Then | Failure outcome |
|---|---|---|---|---|
| REQ-01 | A member chooses lunch and can change it before closing | BR-01, BR-02 | Dewi chose soto at 08:30. She picks pecel at 09:10. The list holds one pecel for her | The earlier choice stays until the new one is confirmed |
| REQ-02 | A member who is too late learns what still counts | BR-02 | Dewi opens the page at 10:04. Her earlier choice is shown and cannot change | The screen names the organizer to ask |
| REQ-03 | The organizer sends one list with totals | BR-03 | Bram sees 3 portions, 2 soto and 1 pecel | A member who opens the list is refused |

## Business rules

| ID | Rule | Last accepted | First refused | Decided by | Source and status |
|---|---|---|---|---|---|
| BR-01 | One portion per person per day. A new choice replaces the earlier one | Second choice at 09:10 | None. A second portion cannot be expressed | server | Assumption for this example |
| BR-02 | Choices close at 10:00 in Asia/Jakarta, by the server clock | 09:59:59 | 10:00:00, with DAY_CLOSED | server | Assumption for this example |
| BR-03 | Only the organizer reads who chose what. Members read only their own choice | Organizer | Member, with FORBIDDEN | server | Assumption for this example |

## Open decisions

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | May the organizer add a portion for someone after closing? | No. The kitchen already has the list | Product owner | BR-02, SCR-02 | Use with a real kitchen |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| ARCHITECTURE.md | One small write command and no provider choice yet | Someone builds the service |
| DOMAIN.md, ERD | One stored entity | A second entity is stored |

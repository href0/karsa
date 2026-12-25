# Team expenses · claims for review, revision 1

People in one team pay a cost themselves and claim it back. A manager decides each claim. All names, claims and rules are invented, and nobody was interviewed.

## Outcome

Every claim gets one decision, made by a manager who is not the person paid back.

- **Actor and trigger:** a manager opens the waiting claims between two meetings. A member wants to know what happened to a claim.
- **Friction today:** managers who travel approve their own costs, because the form lets them. Assumed, not measured.
- **Result:** no claim is ever decided by its own claimant, and the claimant can read who decided, when and why.
- **Baseline:** not measured.

## Scope

- **Included:** the list of claims, one decision per claim, a reason for each rejection, and a safe repeat after a lost answer.
- **Excluded:** writing a claim, photos of receipts, paying the money out, categories, budgets and reports.
- **Constraints:** one team, one currency. Claims are already submitted when this feature starts.

| ID | User story | Rule | Given / When / Then | Failure outcome |
|---|---|---|---|---|
| REQ-01 | A manager decides a waiting claim | BR-02, BR-03, BR-04 | Given Ari's claim of Rp325.000 is waiting. When Lia approves it. Then it is approved, with Lia's name and the time | A member who tries is refused and the claim stays waiting |
| REQ-02 | A manager's own claim is decided by another manager | BR-01 | Given Lia claims Rp480.000. When Lia tries to approve it. Then nothing changes and Bayu can approve it | The screen says that another manager has to decide |
| REQ-03 | A claimant learns the result and the reason | BR-04, BR-05 | Given Lia rejects Nadia's claim with “Order this through the office account.”. When Nadia opens the list. Then the claim is rejected and the sentence stands below it | A claimant never sees the claims of others |
| REQ-04 | A manager who gets no answer repeats the decision without harm | BR-03 | Given Lia approves Ari's claim and the answer is lost. When Lia sends it again. Then one decision is stored, with the first time | If Bayu decided in the meantime, Lia is told so and sees Bayu's decision |

## Business rules

| ID | Rule | Last accepted | First refused | Decided by | Source and status |
|---|---|---|---|---|---|
| BR-01 | Nobody decides their own claim, also not a manager | Bayu approves Lia's claim | Lia approves Lia's claim, SELF_APPROVAL | Server | [#20](https://github.com/href0/karsa/issues/20) asks for the denial |
| BR-02 | Only a manager decides claims | Lia approves Ari's claim | Ari approves any claim, FORBIDDEN | Server | [#20](https://github.com/href0/karsa/issues/20) asks for a manager action. The two roles are assumed |
| BR-03 | A claim gets one decision, and it is final. The first one that is stored counts. The same manager who sends the same decision again gets the stored one back | First decision, and its exact repeat by the same manager | Any other decision on that claim, ALREADY_DECIDED | Server | Assumption, OQ-01 |
| BR-04 | A rejection has a reason of 1 to 200 characters, not counting spaces at its ends. An approval has none | 200 characters | 201 characters, or only spaces, INVALID_REQUEST | Server, and the screen before it | Assumption |
| BR-05 | A member reads only their own claims. A manager reads the claims of the team | Ari reads three claims, all their own | Ari reads Nadia's claim. It is left out of the answer | Server | Assumption |

## Open decisions

The owner of a product rule is the person who answers for the team's money. This team is invented, so whoever adapts the example takes that role.

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | May a wrong decision be taken back? | No. The claimant submits a new claim | Product owner | BR-03 | Use with real money |
| OQ-02 | Who decides when only one manager is left, and it is their claim? | Nobody. The claim waits | Product owner | BR-01 | A team with one manager |
| OQ-03 | Does a high amount need a second approval? | No limit | Product owner | BR-02 | Use with real money |
| OQ-04 | How long are claims kept, and how does a person find older ones? | The list holds the 100 newest claims | Product owner | listClaims | A team with more claims |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| DOMAIN.md, ERD | One stored entity. A decision is part of the claim | Payments or receipts are stored |
| DOMAIN.md, reachable combinations | There is one state axis | Payment gets its own state |
| DOMAIN.md, moments in several zones | One zone is used to store, send and show every time | Somebody reviews from another zone |
| COMPONENTS.md | There is no earlier interface to inventory. [DESIGN.md](DESIGN.md#components) lists the components | The screens become a product |

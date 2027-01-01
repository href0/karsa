# <Product> · <revision>

## Outcome
<Actor, trigger, current friction, measurable result and baseline>

## Scope
<Included, excluded, constraints and assumptions>

Write each situation that the owner described as an example close to their words, and mark it "owner's words".

| ID | User story | Rule | Given / When / Then | Failure outcome |
|---|---|---|---|---|
| REQ-01 | <actor and goal> | BR-01 | <concrete example> | <recovery> |

## Business rules

One decision per rule. Write a sentence that a test can prove wrong and show the values on both sides of its limit. For a rule without a limit, such as who may see what, give one allowed and one refused example. Say where a refused user goes next, and check that this way out is allowed by every other rule and invariant. A way out that is refused too is an open decision. When records are joined into one, such as one invoice over several orders, say for each rule that counts or has a threshold whether it applies per record or to the whole.

| ID | Rule | Last accepted | First refused | Way out | Decided by | Source and status |
|---|---|---|---|---|---|---|
| BR-01 | <what must hold, with units> | <value> | <value and failure> | <then the user can …, allowed by the other rules> | <server, client or person> | <who confirmed it and when, or "assumed, not stated" with the OQ ID that asks it> |

## Open decisions

Keep every open question here and refer to its ID from the other files. The current rule applies until the owner decides.

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | <one question> | <current behavior, or "nothing built"> | <role> | <IDs> | <work item> |

## Omitted sections

List each section you removed from the starter files, so a reader can tell it apart from a forgotten one.

| Section | Reason | Add it when |
|---|---|---|
| <file and heading> | <why it does not apply> | <change that makes it apply> |

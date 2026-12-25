# Team expenses interface

## Direction

A manager decides between two meetings, standing, with one hand. A list of what waits and one claim at a time fit that. Two directions were compared.

| Direction | Good for | Left out because |
|---|---|---|
| One claim at a time with two buttons, chosen | Reading amount, person and purpose before a final decision | – |
| Table with a checkbox per row and “approve selected” | Fifty claims at a desk | A final decision about money deserves one look each, and a wide table does not fit a phone |

## Foundations

The main action is dark ink, not green. Green, red and amber belong to the three states of a claim, and each stands beside its word. The amount is the largest text on a claim, because it is what the manager decides about. The product uses the system font.

Colors and sizes with their light and dark values are in [tokens.json](tokens.json).

## Screens

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · My claims | Member | Read the result and the reason | CMP-01, CMP-03, CMP-06 | Waiting, approved, rejected, no claims | listClaims | Reload the list |
| SCR-02 · Claims to decide | Manager | Open the next waiting claim | CMP-02, CMP-03, CMP-06 | Waiting claims, nothing to decide, own claims apart | listClaims | Reload the list |
| SCR-03 · One claim | Manager | Approve, or go on to a rejection | CMP-01, CMP-03, CMP-05 | Waiting, sending, no answer, decided by you | decideClaim | Send the same decision again |
| SCR-04 · Reason for a rejection | Manager | Write a reason and reject | CMP-01, CMP-04 | Empty, filled, too long, sending | decideClaim | The text stays after a refusal and after a lost answer |
| SCR-05 · Your own claim | Manager | See who can decide it | CMP-01, CMP-03, CMP-05 | Waiting without buttons, refused | decideClaim | Another manager decides |
| SCR-06 · Decided first by someone else | Manager | Read the stored decision | CMP-01, CMP-03, CMP-05 | Refused with the other decision | decideClaim, listClaims | Go back to the list |

## Components

| ID | Component | Family | Variants | Sizes | States | Rule of use |
|---|---|---|---|---|---|---|
| CMP-01 | Button | Actions | Main, Second | – | Default, Focus, Disabled, Sending | One main action per screen. The label names the result, such as “Approve Rp325.000”. While it sends, no other button works |
| CMP-02 | Claim row | Claims | – | – | Waiting, Focus | A waiting claim that opens. Title, person and amount in one large target |
| CMP-03 | State mark | Claims | – | – | Waiting, Approved, Rejected | Always a word with its shape. Color alone never tells the state |
| CMP-04 | Reason field | Actions | – | – | Empty, Filled, Focus, Too long | Says who will read it. Too long names the number of characters to remove (BR-04) |
| CMP-05 | Message | Messages | – | – | Own claim, Decided first, No answer, Not a manager, Wrong data, Unknown claim, Signed out | Says what happened, what is stored and what to do next |
| CMP-06 | Claim result | Claims | – | – | Waiting, Approved, Rejected | A claim to read. It shows who decided, when and the reason, and it is no button |

## Review

- Tab goes through the rows, then on a claim through Approve, Reject and Back. Opening the reason moves focus to its heading. Cancel returns it to Reject.
- A refusal takes focus and is read out. A long title wraps, and the amount never breaks.
- Open [the prototype](../blueprint/index.html) and choose a scenario. **Restart scenario** brings back the five claims.

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max 2.15.0 | 2026-12-25 13:03, equal to npm latest | "expense approval review queue mobile manager approve reject", "destructive confirm reject reason form error" | Plain style, visible trail of who decided, errors read out as alerts, sending and result shown on the button | Landing page pattern with logos, green call to action, and Inter with Playfair Display. This is a tool, green means approved here, and the example ships no font. A confirmation dialog, because the claim screen itself is the second step after the list | Provisional | SCR-01 to SCR-06 |

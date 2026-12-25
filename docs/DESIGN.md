# Design review standard

Begin with the action a person must complete. Use realistic labels, amounts and error text. Decide which information must remain visible while a dialog is open.

## Review surfaces

| Surface | Review question | Required evidence |
|---|---|---|
| Foundations | What establishes hierarchy? | Semantic colors, type scale, spacing and focus treatment |
| Components | How does an action behave? | Relevant states, keyboard behavior and content limits |
| Screens | Can users complete the task? | A realistic starting state and a recovery path |
| Prototype | Does a change carry across screens? | A repeatable scenario with an explicit reset |

Use meaning-based token names such as action.primary and text.muted. Pair status color with text. Verify readability at 200% zoom, narrow widths and with long translated labels. Keep keyboard focus visible, return focus after dialogs close and announce asynchronous changes. Target WCAG 2.2 AA and document any unverified criteria.

The studio controls belong to the review environment. Give them a separate accent from product actions. Preserve a way back from prototype mode and expose an explicit fit-to-screen control. When several screens share a canvas, keep one of them live and make the others previews that cannot take focus or change data. Record any simulated permissions and actions on the example page.

See [design philosophy](DESIGN_PHILOSOPHY.md) and [design recommendations](DESIGN_INTELLIGENCE.md) for the upstream review workflow.

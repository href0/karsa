# Component inventory and state matrix

Record how the interface behaves today before changing it. Copy this file next to the project's DESIGN.md. Keep fixes out of the inventory and link each finding to the issue that will change it. See [the Raka inventory](https://github.com/href0/karsa/blob/main/examples/raka-pos/COMPONENTS.md) for a worked example.

## Review record

| Field | Value |
|---|---|
| Artifact and revision | <file, commit SHA> |
| Date, reviewer or agent | <UTC date, name> |
| Browser and version | <name, version, or "version not exposed"> |
| Viewports and zoom | <width × height, zoom, device pixel ratio if known> |
| Input used | <keyboard, pointer, touch, assistive technology> |
| Seed and reset | <starting data, how to restore it> |

## Evidence codes

Put one code in every cell. Never write a source-only claim as if it was seen.

| Code | Meaning |
|---|---|
| K | Seen with the keyboard in the browser named above |
| P | Seen with the pointer in the browser named above |
| S | Read from source or computed, not seen |
| U | Relevant and untested |
| N1, N2… | Does not apply. Define each reason once below |

| Exclusion | Reason |
|---|---|
| N1 | <for example, no asynchronous work exists> |
| N2 | <for example, display only and never focusable> |

## Component inventory

An ID names one kind of component. Keep the IDs that DESIGN.md already assigned. Keep each one stable, never reuse a retired ID and assign every visible control to exactly one ID. Repeat the ID on a new row for each screen so a reviewer can tick off every instance. The studio groups the components by the family in the first row of each ID.

| ID | Component | Family | Instances and visible labels | Screen | Accessible name | Roles that see it |
|---|---|---|---|---|---|---|
| CMP-01 | <component> | <family, such as Actions> | <label, label> | SCR-01 | <name or missing> | <roles> |

## State matrix

| ID | Default | Hover | Focus | Pressed | Disabled | Busy | Empty | Error | Success |
|---|---|---|---|---|---|---|---|---|---|
| CMP-01 | <result> P | <result> P | <result> K | <result> S | <result> P | N1 | N2 | U | N2 |

## Keyboard order

| Screen or dialog | Observed order | Matches visual order | Notes |
|---|---|---|---|
| SCR-01 | <control → control> | <yes or where it differs> | <traps, skipped or hidden stops> |

## Focus movement

| Trigger and action | Focus after opening | Focus after closing | Next Tab | Desired |
|---|---|---|---|---|
| <open dialog, close with Escape> | <element or document> | <element or document> | <element> | <expected element> |

Test each close route separately. Escape, the close button, a successful submit and a backdrop click can behave differently.

## Narrow screens

| Viewport | Screen | Observed | Gap | Desired |
|---|---|---|---|---|
| <width × height> | SCR-01 | <layout, scroll, clipped content> | <problem or none> | <expected> |

## Scenario walkthrough

| Step | Action and actor | Expected | Keyboard result | Pointer result |
|---|---|---|---|---|
| 1 | <action> | <visible state and values> | <pass, fail or untested> | <pass, fail or untested> |

## Findings

Observed and desired behavior stay in separate columns. The desired column is a proposal until the linked issue accepts it.

| ID | Component and screen | Observed | Evidence | Desired | Severity | Follow-up |
|---|---|---|---|---|---|---|
| CF-01 | CMP-01, SCR-01 | <what happens> | <evidence code> | <what should happen> | <high, medium, low> | <issue> |

Severity: high blocks the task or risks wrong data, medium makes the task unreliable for some users, low is a polish or consistency gap.

## Untested

- <browser, viewport, input or state, and why it was not covered>

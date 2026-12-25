# Clinic interface specification

## Direction

Visitors book a few times a year, on a phone, often in a hurry. The front desk works with the same list all day.

- **Chosen, provisional:** one list of times in order of the clock, with words for every state and one main button.
- **Compared with:** a calendar grid with rooms as columns. It shows more at once and suits the desk, but it needs sideways scrolling on a phone and small targets.
- **Language:** English, like the earlier gallery study. A clinic in Makassar would use Indonesian. Refusal texts are in [client.js](client.js), all other labels in the [study](index.html).

## Foundations

- **Type:** Plus Jakarta Sans, loaded from the [Raka studio](../raka-pos/studio/font-license.txt). 16 px text, 14 px for secondary text.
- **Shape:** 44 px minimum height for controls, 10 px radius for controls, 16 px for panels.
- **Color:** light theme only. The values are the custom properties at the top of [index.html](index.html). `check.mjs` fails when a pair falls below its limit.

| Pair | Contrast | Limit |
|---|---|---|
| ink on page | 13.10:1 | 4.5:1 |
| ink on surface | 14.02:1 | 4.5:1 |
| muted on page | 6.32:1 | 4.5:1 |
| muted on surface | 6.77:1 | 4.5:1 |
| on-action on action | 7.51:1 | 4.5:1 |
| ink on good | 11.99:1 | 4.5:1 |
| ink on bad | 11.70:1 | 4.5:1 |
| ink on selected | 12.15:1 | 4.5:1 |
| muted on selected | 5.87:1 | 4.5:1 |
| border-control on surface | 4.01:1 | 3:1 |
| focus on surface | 5.42:1 | 3:1 |
| focus on page | 5.07:1 | 3:1 |

- **Status:** every time says how many seats are left, or Full, or Closed. Color, border and position only repeat it.
- **Motion:** none.

## Screens

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 Choose a time | Visitor | Choose, book | CMP-01, CMP-02, CMP-05 | Seats left, full, closed, chosen, no time chosen, empty day | listSlots, createBooking | Reload times. The choice stays |
| SCR-02 Time taken | Visitor | Choose one of up to three open times | CMP-01, CMP-02 | Refused with options, refused without options, no answer | listSlots, listBookings, createBooking | The refused time stays visible as Full. An option selects a time and does not book it. After no answer, check my bookings. If the time is missing there, book the same time again before choosing another |
| SCR-03 My bookings | Visitor | Cancel | CMP-02, CMP-03 | Listed, none, cancelled, too late | listBookings, cancelBooking | Too late points to the front desk |
| SCR-04 Front desk | Receptionist, manager | Read the day, cancel, add or remove seats | CMP-02, CMP-03, CMP-04 | Seats used, closed, denied, seats in use | listSlots, listBookings, cancelBooking, changeCapacity | The message names what blocks the change |

SCR-01 to SCR-03 share one phone view in the study. Booking for a visitor at the desk works in the mock and the contract, but has no screen here. The study shows the seat buttons to a receptionist too, so that the refusal can be seen. A product would hide them, and the server would still refuse.

## Components

| ID | Component | States | Rule |
|---|---|---|---|
| CMP-01 | Time option, a radio button | Open, chosen, full, closed, focus | Shows clinic time first, then the time on this phone if it differs. A chosen time that fills up stays enabled, so the choice never disappears |
| CMP-02 | Message | Done, refused, no answer | Says what happened, what did not change and what to do next. It receives the focus after an action on that phone |
| CMP-03 | Booking row | Active, focus | Cancel names the time for screen readers |
| CMP-04 | Seat buttons | Enabled, at 0, at 10, focus | One seat per press. The server decides, not the button |
| CMP-05 | Main button | Enabled, focus | One per view. It names the act |

There is no busy state, because the mock answers at once. A product must disable the main button while a request is pending and keep the choice.

## Review

- **Keyboard order:** test controls, then each phone from times to book, message options and bookings, then the desk. Arrow keys move between times.
- **Focus:** after a booking or a cancellation it moves to the message. After choosing an offered time it moves to Book this time. Drawing the view again keeps the focus on the same control.
- **Announcements:** a change that did not come from the focused control is announced in one status region.
- **Narrow layout:** three columns become one. Nothing scrolls sideways.
- **Localization:** zone names come from a short list of Indonesian zones. Other zones need their own names.
- **Reset:** the Reset button or a reload.
- **Results:** in the [README](README.md#verification-on-25-december-2026).

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max · 2.15.0 | 2026-12-25 10:11, equal to npm latest | "clinic appointment booking visitor phone calm large controls", "front desk day schedule dense list keyboard", "conflict error recovery form focus live region" | Took a teal family for a calm tone, errors with a next step, one status message for a whole change, and 4.5:1 for text | Claymorphism with 3D shadows, a dark theme for the desk, Varela Round and Nunito Sans from the network, orange as the main action, landing page sections. They add weight or a network request and do not help anyone choose a time | Provisional, no owner review | SCR-01 to SCR-04, all colors |

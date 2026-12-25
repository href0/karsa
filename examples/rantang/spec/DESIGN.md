# Rantang interface

## Direction

A member decides in a few seconds, standing or in a meeting. One short list with one button beats a multi-step form. A card grid with photos was rejected, because the kitchen sends no photos and the list needs no scrolling at 390 px.

## Foundations

Leaf green marks the choice and the main action. Red appears only when something was refused. The product uses the system font.

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · Choose lunch | Member | Pick one meal and confirm | CMP-01, CMP-02 | Open, chosen, saving | getDay, chooseMeal | The earlier choice stays until the new one is confirmed |
| SCR-02 · Closed for today | Member | See what was ordered | CMP-01, CMP-02, CMP-03 | Closed with a choice | getDay | Names the organizer to ask |
| SCR-03 · Kitchen list | Organizer | Read totals and names | CMP-02 | Open, closed | listMeals | Reload the list |

Colors and sizes with their light and dark values are in [tokens.json](tokens.json).

## Components

| ID | Component | Family | States | Use |
|---|---|---|---|---|
| CMP-01 | Meal option | Choice and action | Default, chosen, focus, locked | One row per meal. A mark and a word show the choice, not only the color. Locked after BR-02 |
| CMP-02 | Button | Choice and action | Default, focus, disabled, busy | One main action per screen. The label names the result |
| CMP-03 | Refusal message | Message | Closed, not allowed, no answer | Says what happened, what still counts and who can help, for BR-02 and BR-03 |

## Review

Tab moves through the meals and then to the button. Restart the scenario in the prototype to return to 08:30.

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max 2.15.0 | 2026-12-25 10:13, equal to npm latest | "internal team lunch order mobile form deadline cutoff simple", "deadline passed disabled submit recovery message" | Plain style with visible focus and a clear next step after an error | Three-step funnel, blue and orange palette, and Inter. One decision needs one screen, green fits the choice mark, and the example ships no font | Provisional | SCR-01 to SCR-03 |

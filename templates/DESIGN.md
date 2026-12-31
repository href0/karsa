# Interface specification

## Direction
<Users, platform and widths (a responsive web app from desktop to mobile unless the brief names one kind of device), whether it installs as a PWA and why, task frequency, density, reading order, error cost, preferred direction and rejected tradeoff>

## Foundations
<Semantic colors, type, spacing, radius, icons, contrast measurements and motion preferences>

## Screens

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · <screen name> | <role> | <action> | CMP-01 | <states> | <operationId> | <retry> |

## Flows

What one person or several get done across the screens. A flow is done when somebody can see the last column, so it is also the first scenario for the prototype, the frontend and the integration.

| Flow | Screens and actions in order | Where it can go wrong | Done when |
|---|---|---|---|
| <what gets done, without an ID> | <SCR-01, person and action, then the next screen> | <refusal, conflict or lost answer, and the screen that helps> | <what each person sees, with values> |

When people see different words for the same state, add a table of states by role here.

Put colors and sizes with their light and dark values in [tokens.json](tokens.json).

## Components

For an existing interface, use the IDs in the [component matrix](COMPONENTS.md) and remove this section.

| ID | Component | Family | Variants | Sizes | States | Rule of use |
|---|---|---|---|---|---|---|
| CMP-01 | <component> | <family, such as Actions> | <named variants, or –> | <named sizes, or –> | <states a person can meet, including disabled, busy and invalid> | <when to use it and what it must never do> |

## Review

- Mockup approved: <date (YYYY-MM-DD), owner and the mockup revision they approved, or their choice to build without it>

<Artifact shown and revision, decision owner, separate appearance and behavior approvals, requested changes, unreviewed parts, viewport and actual product width, clipping, keyboard order, focus return, narrow layout, zoom, observations vs recommendations, checks not performed, simulation limits, localization, prototype URL and reset>

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max · <release> | <time and evidence> | <synthetic context> | <choice and tradeoff> | <reason> | <provisional or reviewed> | <screens and tokens> |

## Direction record

What the design source recommended and what the mockup does with it. A pattern that targets another kind of product needs a second query before it is rejected.

| Recommendation | The source said | Decision | Reason |
|---|---|---|---|
| Pattern | <pattern from the design-system answer> | <taken, adapted or rejected> | <one line> |
| Style | <style> | <taken, adapted or rejected> | <one line> |
| Palette | <primary, accent and background> | <taken, adapted or rejected> | <one line> |
| Type | <typeface pairing> | <taken, adapted or rejected> | <one line> |
| UX rules | <rules from the product and ux searches> | <taken, adapted or rejected> | <one line> |

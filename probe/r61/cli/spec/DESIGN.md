# Interface specification

## Direction
<Users, task frequency, density, preferred direction and rejected tradeoff>

## Foundations
<Semantic colors, type, spacing, radius, icons, contrast measurements and motion preferences>

## Screens

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · <screen name> | <role> | <action> | CMP-01 | <states> | <operationId> | <retry> |

Put colors and sizes with their light and dark values in [tokens.json](tokens.json).

## Components

For an existing interface, use the IDs in the [component matrix](../karsa/templates/COMPONENTS.md) and remove this section.

| ID | Component | Family | Variants | Sizes | States | Rule of use |
|---|---|---|---|---|---|---|
| CMP-01 | <component> | <family, such as Actions> | <named variants, or –> | <named sizes, or –> | <states a person can meet, including disabled, busy and invalid> | <when to use it and what it must never do> |

## Review
<Keyboard order, focus return, narrow layout, localization, prototype URL and reset>

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max · <release> | <time and evidence> | <synthetic context> | <choice and tradeoff> | <reason> | <provisional or reviewed> | <screens and tokens> |

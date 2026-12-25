# Interface specification

## Direction
<Users, task frequency, density, preferred direction and rejected tradeoff>

## Foundations
<Semantic colors, type, spacing, radius, icons, contrast measurements and motion preferences>

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · <screen name> | <role> | <action> | CMP-01 | <states> | <operationId> | <retry> |

Put colors and sizes with their light and dark values in [tokens.json](tokens.json).

## Components

| ID | Component | States | Use |
|---|---|---|---|
| CMP-01 | <component> | <default, focus, disabled, busy, error> | <when to use it and which rule it shows, with BR ID> |

## Review
<Keyboard order, focus return, narrow layout, localization, prototype URL and reset. Use the [component matrix](COMPONENTS.md) for an existing interface>

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max · <release> | <time and evidence> | <synthetic context> | <choice and tradeoff> | <reason> | <provisional or reviewed> | <screens and tokens> |

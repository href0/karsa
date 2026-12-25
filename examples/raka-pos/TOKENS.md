# Raka tokens

Generated from tokens.json by check.mjs --write. Do not edit. Edit [tokens.json](tokens.json) and see [the design](DESIGN.md) for how to use it.

## Colors

| Role | Light | Dark | Use |
|---|---|---|---|
| surface.page | #F7F9FA | #11171D | POS background behind panels |
| surface.raised | #FFFFFF | #1A222A | Panels, cards, dialogs and controls |
| surface.sunken | #F6F8FA | #212B34 | Table header |
| surface.hover | #F1F3F6 | #27323D | Hovered neutral control |
| text.default | #1B2431 | #EAEEF2 | Main text |
| text.muted | #5E6573 | #A6B1BD | Secondary text and field icons |
| border.subtle | #E3E6EB | #2F3B46 | Dividers, panel and card outlines |
| border.control | #858E9C | #74818F | Outline of buttons, fields and selects |
| border.danger | #C53545 | #FF8A94 | Outline of an invalid field |
| action.primary | #007D65 | #4CCBA9 | Primary sales action, amounts and report bars |
| action.hover | #006450 | #74DBC0 | Hovered primary action |
| action.on | #FFFFFF | #04261D | Text and icons on a primary action |
| selected.bg | #E1F6EF | #143C32 | Selected option and item count |
| selected.fg | #007D65 | #7FE3C8 | Text on a selected option |
| avatar.bg | #FFEBD4 | #4B2F18 | Role initials |
| avatar.fg | #92461D | #FFCB9C | Text of the role initials |
| status.draft.bg | #EDF0F5 | #2C3641 | Draft |
| status.draft.fg | #555F72 | #C3CCD6 | Draft |
| status.processing.bg | #E4EFFF | #18345E | Diproses |
| status.processing.fg | #2354AD | #B4D0FF | Diproses |
| status.shipped.bg | #EEE9FF | #33285E | Dikirim |
| status.shipped.fg | #6343C2 | #D0C3FF | Dikirim |
| status.paid.bg | #E0F6EB | #123D2C | Lunas |
| status.paid.fg | #087656 | #8FE5BF | Lunas |
| status.credit.bg | #FFF1CE | #48340C | Tempo |
| status.credit.fg | #905808 | #FFD68A | Tempo |
| status.overdue.bg | #FFE5E5 | #521F26 | Terlambat |
| status.overdue.fg | #BD283E | #FFB8BE | Terlambat |
| focus.ring | #1B2431 | #FFFFFF | Keyboard focus in the POS |
| overlay | #11213055 | #05080CA6 | Layer behind a dialog |
| shadow | #13213126 | #00000080 | Dialog shadow |
| studio.canvas | #F1F2F6 | #0B0E13 | Canvas background |
| studio.dot | #CED1DD | #2B313D | Canvas dots |
| studio.surface | #FFFFFF | #171B23 | Header, docks and picker |
| studio.track | #F2F3F6 | #0F1319 | Tab track |
| studio.hover | #F1F3F6 | #262C38 | Hovered studio control |
| studio.border | #DCE0E6 | #303745 | Frame, dock and header outline |
| studio.text | #1B2431 | #E8EAF0 | Studio text |
| studio.muted | #5E6573 | #A3ABBA | Inactive tabs, tools and captions |
| studio.accent | #6949EA | #AC9CFF | Active studio control |
| studio.accent.on | #FFFFFF | #1A1140 | Text on the studio accent |
| studio.accent.soft | #EEEAFF | #2A2350 | Active canvas tool |
| studio.focus | #6949EA | #C6BBFF | Keyboard focus in the studio |
| studio.shadow | #1C1E3720 | #00000080 | Dock and picker shadow |

## Contrast

WCAG ratios computed from the values above, rounded down. Text needs 4.5:1. Control outlines and focus rings need 3:1.

| Foreground | Background | Needs | Light | Dark |
|---|---|---|---|---|
| text.default | surface.page | 4.5:1 | 14.80:1 | 15.47:1 |
| text.default | surface.raised | 4.5:1 | 15.63:1 | 13.78:1 |
| text.default | surface.sunken | 4.5:1 | 14.68:1 | 12.33:1 |
| text.default | surface.hover | 4.5:1 | 14.06:1 | 11.18:1 |
| text.muted | surface.page | 4.5:1 | 5.54:1 | 8.28:1 |
| text.muted | surface.raised | 4.5:1 | 5.85:1 | 7.38:1 |
| text.muted | surface.sunken | 4.5:1 | 5.50:1 | 6.60:1 |
| text.muted | surface.hover | 4.5:1 | 5.26:1 | 5.99:1 |
| action.on | action.primary | 4.5:1 | 5.09:1 | 8.01:1 |
| action.on | action.hover | 4.5:1 | 7.14:1 | 9.71:1 |
| action.primary | surface.raised | 4.5:1 | 5.09:1 | 7.97:1 |
| selected.fg | selected.bg | 4.5:1 | 4.52:1 | 7.96:1 |
| avatar.fg | avatar.bg | 4.5:1 | 5.80:1 | 8.30:1 |
| status.draft.fg | status.draft.bg | 4.5:1 | 5.62:1 | 7.55:1 |
| status.processing.fg | status.processing.bg | 4.5:1 | 6.14:1 | 7.92:1 |
| status.shipped.fg | status.shipped.bg | 4.5:1 | 5.69:1 | 8.05:1 |
| status.paid.fg | status.paid.bg | 4.5:1 | 4.96:1 | 8.16:1 |
| status.credit.fg | status.credit.bg | 4.5:1 | 5.22:1 | 8.59:1 |
| status.overdue.fg | status.overdue.bg | 4.5:1 | 4.97:1 | 8.11:1 |
| border.control | surface.page | 3:1 | 3.13:1 | 4.53:1 |
| border.control | surface.raised | 3:1 | 3.30:1 | 4.04:1 |
| border.danger | surface.raised | 3:1 | 5.29:1 | 7.13:1 |
| focus.ring | surface.page | 3:1 | 14.80:1 | 18.03:1 |
| focus.ring | surface.raised | 3:1 | 15.63:1 | 16.07:1 |
| focus.ring | surface.sunken | 3:1 | 14.68:1 | 14.38:1 |
| studio.text | studio.surface | 4.5:1 | 15.63:1 | 14.33:1 |
| studio.text | studio.hover | 4.5:1 | 14.06:1 | 11.64:1 |
| studio.muted | studio.surface | 4.5:1 | 5.85:1 | 7.46:1 |
| studio.muted | studio.canvas | 4.5:1 | 5.23:1 | 8.36:1 |
| studio.muted | studio.track | 4.5:1 | 5.27:1 | 8.06:1 |
| studio.muted | studio.hover | 4.5:1 | 5.26:1 | 6.06:1 |
| studio.accent | studio.surface | 4.5:1 | 5.61:1 | 7.35:1 |
| studio.accent | studio.accent.soft | 4.5:1 | 4.77:1 | 6.15:1 |
| studio.accent.on | studio.accent | 4.5:1 | 5.61:1 | 7.47:1 |
| studio.focus | studio.surface | 3:1 | 5.61:1 | 9.81:1 |
| studio.focus | studio.track | 3:1 | 5.05:1 | 10.60:1 |

## Type, spacing, shape and focus

| Role | Value |
|---|---|
| type.title | 26 px |
| type.heading | 21 px |
| type.body | 16 px |
| type.control | 14 px |
| type.caption | 13 px |
| weight.body | 500 |
| weight.control | 650 |
| weight.strong | 700 |
| weight.heavy | 800 |
| space.tight | 4 px |
| space.inline | 8 px |
| space.compact | 12 px |
| space.control | 16 px |
| space.panel | 24 px |
| space.screen | 32 px |
| radius.small | 6 px |
| radius.control | 10 px |
| radius.panel | 16 px |
| radius.pill | 30 px |
| focus.width | 3 px |
| focus.offset | 2 px |

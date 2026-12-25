# Raka interface

Use the Indonesian labels below in the studio. The role selector simulates access. The role changes only when the reviewer changes it, on the canvas and in Prototipe.

| Screen | Visible action | Role | Recovery |
|---|---|---|---|
| SCR-01 Kasir | Search, edit quantity, Simpan draft | Cashier, owner | Clear search or re-open a saved draft |
| SCR-02 Pembayaran | Bayar, Tunai or Tempo | Cashier, owner | Correct amount, choose a named customer or change due date |
| SCR-03 Pesanan | Detail, Tandai dikirim | Warehouse, owner for shipment | Recheck the status before shipping |
| SCR-04 Piutang | Lunasi tunai | Cashier, owner | Correct the received amount |
| SCR-05 Laporan | Compare receipts and credit | Owner | Exclude draft sales |

## Foundations

Use Plus Jakarta Sans for the interface. Headings are 26 and 21 px, product labels 16 px, controls 14 px. The green action color belongs to sales. Purple identifies studio controls.

[tokens.json](tokens.json) is the only place to change a color, size, radius or focus value. [TOKENS.md](TOKENS.md) lists every role with its use and measured contrast in both themes.

1. Edit a value in tokens.json. Every color needs a light and a dark value. Sizes must stay on their scale.
2. Run `node examples/raka-pos/check.mjs --write` from the repository root. It rewrites `studio/tokens.css`, `studio/tokens.js`, TOKENS.md and the data of the blueprint page. A second run changes nothing.
3. Run `python3 scripts/check.py`. It fails on stale files, on pairs below their contrast target, and on colors, type, radii, gaps or outlines written into the studio without a role.

The studio opens straight from disk. Keep the studio folder together when copying or embedding it, because index.html loads the generated files, the font and the icons beside it.

- **Two groups** — Roles named `studio.*` belong to the review tool. All others belong to the POS. The studio header, docks and picker replace the shared roles with their own, so a new sales color never recolors them.
- **Themes** — The button beside Prototipe switches the theme. The choice stays while moving between screens and after a reload if the browser allows storage. Tema bawaan on the Fondasi page returns to the default theme and forgets the choice.
- **Control border** — `border.control` outlines buttons, fields and selects at 3:1 or more. Cards and dividers use the lighter `border.subtle`, because their content already identifies them.
- **Focus** — One 3 px ring in `focus.ring`, 2 px outside the control. Product cards draw it inside, because the scrolling grid cuts an outer ring.
- **Outside the tokens** — Product illustrations keep their own colors in both themes. Control heights and layout widths are not tokens.

Keep quantities beside the product. Show total and change in rupiah. Display shipment and payment as separate labels. The overlapping states Dikirim and Tempo are valid together.

## Studio canvas

The studio shows the four POS screens, Komponen and Fondasi as artboards on one canvas. It opens with all of them in view.

- **One live artboard** — Only the outlined artboard responds. The others are previews drawn from the same data. They take no focus, hold no handlers and cannot change an order. A click on a preview makes it the live one and does nothing else.
- **What survives a move** — The role, the cart, an open dialog with its typed amount, filters and search stay when the reviewer moves to another artboard or opens Prototipe and returns. The navigation inside the POS still resets filters and closes dialogs.
- **Screens without access** — A screen that the current role cannot open stays a preview, drawn as the owner sees it. A note explains this and offers Ganti peran ke Pemilik.
- **Order logic stays apart** — Zoom and position belong to the canvas camera. Order functions never read them.

| Input | Result |
|---|---|
| Drag on the canvas or on a preview, or anywhere with the hand tool | Pan |
| Mouse wheel | Zoom at the pointer, from 5% to 200%. A sideways wheel pans |
| Double click on an artboard | Bring it into view |
| Arrow keys, faster with Shift | Pan |
| + and − | Zoom |
| 0, 1, 2 | Actual size, all artboards, active artboard |
| Page Up, Page Down | Previous or next artboard |
| V, H | Select tool, hand tool |
| Escape | Close the picker, then the dialog, then leave the hand tool, then return focus to the canvas |

The keys rest while focus is inside the live artboard or a field, except Escape.

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max · 2.15.0 | 2026-12-25 09:25, equal to npm latest | "wholesale cashier keyboard compact POS", "touch retail checkout large controls" | Kept the compact direction, light by default. Took the 3 to 4 px focus ring and the 4.5:1 text minimum. For dark, compared the light theme's green fill with a lighter green and dark text. Chose the lighter green, 7.97:1 on panels instead of 3.15:1, so the main action stands out | Blue and orange palettes, Outfit, Work Sans and Atkinson Hyperlegible, landing page patterns. They replace approved choices | Provisional until the owner reviews the dark theme | SCR-01 to SCR-05, all color roles |
| UI UX Pro Max · 2.15.0 | 2026-12-25 11:47, equal to npm latest | "wholesale cashier payment error recovery retry status compact", "error recovery retry loading submit feedback" | Client page only: a message names the next step, the button shows that work is on its way, and focus moves to the message when its form is gone. Colors, type and radii come from tokens.json | Navy palette, Poppins and Open Sans, trust and logo sections | Provisional until the owner reviews the page | SCR-02 to SCR-04, client page |

## Manual review

Pan, zoom and fit the canvas, then check that a small button still answers at a low zoom. Try the keyboard from product search through checkout, test narrow prototype mode, and inspect focus after closing a modal. Browser accessibility coverage and provider failures remain open. The cart, role selector and success dialogs are local simulations. The [component inventory](COMPONENTS.md) holds the last recorded review and its open findings.

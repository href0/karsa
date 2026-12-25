# Raka component inventory

Behavior of the [studio](studio/index.html) before any interface change, recorded with the [component matrix template](../../templates/COMPONENTS.md). This is a snapshot. The inventory itself changed no UI and no API. CMP-05 and CF-01 were updated after the search fix in 777f73b. Desired behavior below is a proposal for the linked issues.

## Review record

| Field | Value |
|---|---|
| Artifact and revision | `studio/index.html` at 5d67f69, served as a static file through raw.githack.com. The file is identical on main at 26d0d79 |
| Date | 2026-12-25 UTC |
| Browser and version | Hosted headless Chromium. The exact version was not exposed |
| Viewports | 1440 × 813 for both walkthroughs, 500 × 800 and 768 × 900 for narrow checks. 100% browser zoom |
| Input used | Keyboard and pointer, both sent by browser automation. Role and customer were set by automation in the pointer pass |
| Seed and reset | Cart of 4 items for Toko Sinar Jaya, total Rp164.500. Reload restores it |
| Source checks | Script and CSS read in full. The search defect was reproduced in jsdom, a simulated DOM |
| Search recheck | 777f73b in the same hosted browser on 2026-12-25. Keyboard and pointer at 1440 × 813 in canvas mode, typing and clearing at 500 × 800 in prototype mode |

## Evidence codes

| Code | Meaning |
|---|---|
| K | Seen with the keyboard |
| P | Seen with the pointer or by looking at the rendered page |
| S | Read from source or computed, not seen |
| U | Relevant and untested |

| Exclusion | Reason |
|---|---|
| N1 | Nothing in the studio is asynchronous. Every action finishes in the same call, so no busy state can occur. Real loading, retry and offline states belong to the integration with a provider |
| N2 | Display only. It cannot be focused, pressed or disabled |
| N3 | The control has no content or value that could be empty |
| N4 | The control validates nothing. A related error appears in another component |
| N5 | The control reports no result itself. The result shows in CMP-11, CMP-16 or CMP-17 |
| N6 | The studio never disables this control |
| N7 | A native part drawn by the browser. The studio adds no style for this state |

## Component inventory

SCR IDs come from [the design](DESIGN.md). STU IDs name the review tool around the POS. STU-01 is the shell in canvas and prototype mode, STU-02 the Komponen page and STU-03 the Fondasi page.

| ID | Component | Instances and visible labels | Screen | Accessible name | Roles |
|---|---|---|---|---|---|
| CMP-01 | Action button | Simpan draft, Bayar | SCR-01 | Text | Cashier, owner |
| CMP-01 | Action button | Konfirmasi pembayaran, Catat tempo, Buka kasir in Draft sedang diedit | SCR-02 | Text | Cashier, owner |
| CMP-01 | Action button | Buka kasir, Edit draft, Bayar, Lunasi tunai, Buka draft in Ganti isi keranjang? | SCR-03 | Text | Cashier, owner |
| CMP-01 | Action button | Tandai dikirim | SCR-03 | Text | Warehouse, owner |
| CMP-01 | Action button | Lunasi tunai, Konfirmasi pembayaran in Lunasi #id | SCR-04 | Text | Cashier, owner |
| CMP-02 | Icon button | Trash | SCR-01 | Kosongkan keranjang | Cashier, owner |
| CMP-02 | Icon button | Close × in every dialog | SCR-02, SCR-03, SCR-04, STU-02 | Tutup | All |
| CMP-03 | App navigation | Kasir, Pesanan, Piutang, Laporan | SCR-01 to SCR-05 | Text. The current page is shown by color only | Laporan is owner only, warehouse sees Pesanan only |
| CMP-04 | Role select | Kasir, Gudang, Pemilik | SCR-01 to SCR-05 | Ganti peran | All |
| CMP-05 | Search field | Cari nama produk... | SCR-01 | Cari produk | Cashier, owner |
| CMP-06 | Filter chip | Semua, Sembako, Minuman, Makanan | SCR-01 | Text. The selected chip is shown by color only | Cashier, owner |
| CMP-06 | Filter chip | Semua, Draft, Diproses, Dikirim | SCR-03 | Same | All |
| CMP-06 | Filter chip | Semua, Belum jatuh tempo, Terlambat | SCR-04 | Same | Cashier, owner |
| CMP-07 | Product card | Six products with name and price | SCR-01 | Name and price, without the add action | Cashier, owner |
| CMP-08 | Customer select | Pelanggan umum and four named customers | SCR-01 | Pelanggan | Cashier, owner |
| CMP-09 | Quantity stepper | − and + on every cart line | SCR-01 | Kurangi, Tambah. The product is not named | Cashier, owner |
| CMP-10 | Cart panel | Title Keranjang or Draft #id, item count, lines, Subtotal, Total | SCR-01 | Heading and text | Cashier, owner |
| CMP-11 | Dialog | Pembayaran, Lunasi #id, Draft sedang diedit | SCR-02, SCR-04 | Title through aria-label | Cashier, owner |
| CMP-11 | Dialog | Detail pesanan, Draft disimpan, Tempo tercatat, Pembayaran berhasil, Pesanan dikirim, Ganti isi keranjang? | SCR-03, SCR-04 | Same | By action |
| CMP-11 | Dialog | Contoh dialog | STU-02 | Same | Reviewer |
| CMP-12 | Payment method switch | Tunai, Tempo | SCR-02 | Text. The selection is shown by color only | Cashier, owner |
| CMP-13 | Amount field | Uang diterima (Rp), with the change line below | SCR-02, SCR-04 | Uang diterima (Rp) | Cashier, owner |
| CMP-14 | Quick value button | Uang pas and rounded amounts such as Rp200.000 | SCR-02, SCR-04 | Text | Cashier, owner |
| CMP-14 | Quick value button | 7 hari, 14 hari, 30 hari | SCR-02 | Text | Cashier, owner |
| CMP-15 | Due date field | Jatuh tempo | SCR-02 | Jatuh tempo | Cashier, owner |
| CMP-16 | Order table | Order rows with a Detail button | SCR-03, SCR-04 | Every button is named Detail. Its column header is empty | All on SCR-03. Cashier and owner on SCR-04 |
| CMP-17 | Status badge | Draft, Diproses, Dikirim, Lunas, Tempo, Terlambat | SCR-03, SCR-04, STU-02 | Text | All |
| CMP-18 | Order summary | Lines, Total, payment, due date or change in a detail dialog | SCR-03, SCR-04 | Text | All |
| CMP-19 | Report | Total penjualan, Tunai diterima, Piutang aktif, Penjualan per produk | SCR-05 | Headings and text | Owner |
| CMP-20 | Studio tab | Layar POS, Komponen, Fondasi | STU-01 | Text. The current tab is shown by color only | Reviewer |
| CMP-21 | Mode switch | Prototipe, Kembali ke kanvas | STU-01 | Text | Reviewer |
| CMP-22 | Canvas tool | Pointer, hand | STU-01 | Pilih, Geser kanvas | Reviewer |
| CMP-23 | Screen pager | ‹, ›, and the "Kasir 1 / 6" picker trigger | STU-01 | Sebelumnya, Berikutnya, page and count. The trigger has no expanded state | Reviewer |
| CMP-24 | Screen picker | Kasir, Pesanan, Piutang, Laporan · Pemilik, Komponen, Fondasi | STU-01 | Text | Reviewer |
| CMP-25 | Zoom control | −, the percentage, +, fit | STU-01 | Perkecil, Pas ke layar twice, Perbesar | Reviewer |
| CMP-26 | Component specimen | Bayar, Simpan draft, Tambah, Nonaktif, Memproses…, Coba dialog | STU-02 | Text | Reviewer |
| CMP-26 | Component specimen | Search, select, date, Cetak struk checkbox, error field, success notice | STU-02 | The select, date and error field have no label. The error text is only a placeholder | Reviewer |
| CMP-27 | Foundation reference | Colors, type and icons | STU-03 | Text | Reviewer |

## State matrix

Focus is the browser's own ring with a 2 px offset. The studio defines no focus style. Pressed is a 97% scale in CSS and was not captured in a picture.

| ID | Default | Hover | Focus | Pressed | Disabled | Busy | Empty | Error | Success |
|---|---|---|---|---|---|---|---|---|---|
| CMP-01 | Green primary or white secondary P | Primary darkens P, secondary turns gray S | Ring visible K | Scale S | 48% opacity P. A disabled primary still darkens on hover P | N1 | N3 | N4 | N5 |
| CMP-02 | Icon only P | Gray fill P | Ring visible K | Scale S | N6. Trash stays active with an empty cart P | N1 | N3 | N4 | N5 |
| CMP-03 | Current page has green fill P | Gray fill S | Ring visible K. Lost on page change P | Scale S | N6. Pages without access are not drawn P | N1 | N3 | N4 | N5 |
| CMP-04 | Avatar and role P | N7 | Ring visible K | N7 | N6 | N1 | N3 | N4 | N5 |
| CMP-05 | Placeholder P | N7 | Ring visible K | N7 | N6 | N1 | Produk tidak ditemukan while typing K, P. No announcement in the source S | N4 | The list filters on every keystroke, alone or with a chip, and focus stays in the field K, P |
| CMP-06 | Selected chip green P | Gray, or darker green when selected P | Ring visible K. Lost on activation K | Scale S | N6 | N1 | Tidak ada pesanan di kategori ini. S | N4 | N5 |
| CMP-07 | Art, name, price P | Green border and filled plus P | Ring visible and clipped at the grid edge K | Scale S | N6. Stock is not modeled S | N1 | See CMP-05 | N4 | Cart count and total change, with no announcement K |
| CMP-08 | Named customer P | N7 | Ring visible K | N7 | N6 | N1 | N3 | Reported in CMP-11 as plain text P | N5 |
| CMP-09 | 28 px buttons P | Gray fill S | Ring visible K. Lost on activation K | Scale S | N6. − at quantity 1 removes the line S | N1 | N3 | N4 | N5 |
| CMP-10 | Lines and totals P | N2 | N2 | N2 | N2 | N1 | Pilih produk dari katalog, Rp0, both actions disabled P | N4 | Cart empties after a sale K |
| CMP-11 | Centered over a dimmed frame P | N2 | Focus is never moved in K, P | N2 | N2 | N1 | N3 | Credit for Pelanggan umum shows plain text and no action P | The title changes, for example Tempo tercatat K, P |
| CMP-12 | Selected method green P | Hover replaces the selected fill with gray P | Ring visible K. Lost on activation K | Scale S | N6. Tempo stays available for Pelanggan umum P | N1 | N3 | N4 | N5 |
| CMP-13 | Exact total prefilled P | N7 | Ring and selected text K | N7 | N6 | N1 | Treated as too low S | Text "Masukkan nominal rupiah yang cukup" and a disabled confirm K. No invalid state or announcement K | Change is recalculated K, P |
| CMP-14 | White button P | Gray fill P | Ring visible and kept K | Scale S | N6 | N1 | N3 | N4 | Fills the field K, P |
| CMP-15 | 14 days ahead P | N7 | Four stops K | N7 | N6 | N1 | Confirm disabled, no message S | Past date disables confirm with no message K | N5 |
| CMP-16 | Rows with badges P | Detail turns gray S, rows do not change S | Ring on Detail K | Scale S | N6 | N1 | Text from CMP-06 S | N4 | Row updates after an action K, P |
| CMP-17 | Six text and color pairs P | N2 | N2 | N2 | N2 | N1 | Belum dibayar is plain text without a badge P | Terlambat is the overdue state P | Lunas P |
| CMP-18 | Lines and totals P | N2 | N2 | N2 | N2 | N1 | N3 | N4 | Shows change after cash K, P |
| CMP-19 | Three totals and bars P | N2 | N2 | N2 | N2 | N1 | Rp0 with no bar P. No sales at all U | N4 | Totals match the sale. Rp618.500 cash plus Rp715.000 credit is Rp1.333.500 P |
| CMP-20 | Current tab violet P | Gray fill S | Ring visible K. Lost on page change S | Scale S | N6 | N1 | N3 | N4 | N5 |
| CMP-21 | Violet button P | No change S | Ring visible and kept K | Scale S | N6 | N1 | N3 | N4 | N5 |
| CMP-22 | Active tool tinted P | Gray fill S | Ring visible K. Lost on activation S | Scale S | N6 | N1 | N3 | N4 | N5 |
| CMP-23 | Page name and count P | Gray fill S | Ring visible K. Lost on page change P | Scale S | N6. It wraps from first to last S | N1 | N3 | N4 | N5 |
| CMP-24 | Six pages P | Gray fill S | Tab from the trigger skips to Berikutnya K | Scale S | N6. Laporan does not explain the role change P | N1 | N3 | N4 | N5 |
| CMP-25 | Current percentage P | Gray fill S | Ring visible K. Lost on activation K | Scale S | N6. No sign at the 18% and 200% limits S | N1 | N3 | N4 | N5 |
| CMP-26 | Shown for buttons, fields, badges and notice P | Live on buttons S | Live on enabled controls U | Live on buttons S | Nonaktif sample P | Static disabled "Memproses…" P | Not shown P | Red border and placeholder P | Success notice stretched to the panel height P |
| CMP-27 | Swatches, type and icons S | N2 | N2 | N2 | N2 | N1 | N3 | N4 | N5 |

Computed contrast on the default colors passes 4.5:1 for button text, badges, muted text and studio labels, from 4.52 to 6.15 (S). The gray control border on white is 1.25:1 (S), below the 3:1 used for control boundaries.

## Keyboard order

| Screen or dialog | Observed order | Matches visual order | Notes |
|---|---|---|---|
| STU-01 canvas | Layar POS → Komponen → Fondasi → Prototipe → POS screen → Pilih → Geser kanvas → Sebelumnya → page trigger → Berikutnya → zoom controls | Yes, apart from the picker | The open picker comes after Berikutnya |
| STU-01 prototype | Kembali ke kanvas → POS screen | Yes | Pressing Prototipe keeps focus on the same button |
| SCR-01 | Navigation → role → search → chips → products → trash → customer → − and + per line → Simpan draft → Bayar | Yes at 1440 px. Not at 500 px | At 500 px the role select is drawn before Kasir but follows Piutang in Tab order |
| SCR-02 cash | Tutup → Tunai → Tempo → amount → Uang pas → rounded amount → Konfirmasi pembayaran | Yes | Enter in the amount field does nothing |
| SCR-02 credit | Tutup → Tunai → Tempo → month → day → year → date picker → 7, 14, 30 hari → Catat tempo | Yes | The field followed the browser locale, mm/dd/yyyy |
| SCR-03 | Navigation → role → Buka kasir → chips → Detail per row | Yes | Ten Tab presses from Kembali ke kanvas to the first Detail |
| SCR-04 | Navigation → role → chips → Detail per row | Yes | |
| Any dialog opened from a row | Remaining Detail buttons behind the dialog → Tutup → actions | No | The page behind stays reachable |

## Focus movement

| Trigger and action | Focus after opening | Focus after closing | Next Tab | Desired |
|---|---|---|---|---|
| Bayar on SCR-01, Escape without entering the dialog | Stays on Bayar behind the dialog P | Still on Bayar P | Not recorded. Shift+Tab reaches Simpan draft P | First field or dialog title, then back to Bayar |
| Bayar on SCR-01, Tutup | Stays on Bayar P | Document P | Pilih, outside the POS P | Back to Bayar |
| Bayar in an order dialog, Escape | Document K | Document K | Leaves the page, then Kembali ke kanvas K | Back to the order's Detail button |
| Lunasi tunai, Konfirmasi pembayaran | Document K | Success dialog opens, focus on the document K | Tutup K | Success title or Tutup |
| Pembayaran berhasil, Tutup | Document K | Document K | Leaves the page, then Kembali ke kanvas K | The updated row or list heading |
| Simpan draft | Document K | Document K | Kasir navigation behind the dialog K | Success title or Tutup |
| Detail with Space or click | Stays on Detail K, P | Document after a dialog action K | Next row's Detail K | Inside the dialog, then back to the same row |
| Tunai or Tempo | Document K | Not applicable | Tutup K | Stay on the pressed method |

Closing payment never moves focus on purpose. It only looks restored when focus had not entered the dialog.

## Narrow screens

| Viewport | Screen | Observed | Gap | Desired |
|---|---|---|---|---|
| 1440 × 813 | SCR-01 prototype | Total, Simpan draft and Bayar start below the fold. The page scrolls both ways | The main action is hidden on a common laptop height | Total and actions stay visible |
| 768 × 900 | SCR-03 prototype | The 1200 px board is scaled to 64%. Detail is about 27 px tall and the lower part of the page is empty | Text and targets shrink instead of reflowing | A tablet layout at full size |
| 500 × 800 | SCR-01 prototype | Products in two columns inside their own scroll area. The cart comes after them | Two nested scroll areas. Bayar needs a long scroll and no total is visible while adding | One scroll area and a reachable total |
| 500 × 800 | SCR-01 prototype | The navigation wraps. Kasir sits to the right of the role select | Visual order differs from Tab order | One order for both |
| 500 × 800 | SCR-02 dialog | Fits the width with every control visible | None seen | Keep |
| 500 × 800 | SCR-03 prototype | The table scrolls sideways. Pembayaran is cut and Detail is out of view | Payment status and the only action are hidden | Stacked rows or a pinned action |
| 500 × 800 | STU-01 canvas | The board fits at 39% | POS text is too small to read | Out of scope for POS use |
| 701 to 1200 px wide | All prototype screens | Same scaling rule S | Same as 768 px | See [#7](https://github.com/href0/karsa/issues/7) |

## Scenario walkthrough

The keyboard pass ran in prototype mode and the pointer pass in canvas mode at 84%. Both started from a fresh page.

| Step | Action and actor | Expected | Keyboard | Pointer |
|---|---|---|---|---|
| 1 | Cashier saves the cart | Draft #1049, Rp164.500, Belum dibayar | Pass | Pass |
| 2 | Cashier records credit | Diproses and Tempo with a due date | Pass, 1 Jan 2027 | Pass, 8 Jan 2027 |
| 3 | Warehouse opens #1049 | Only Tandai dikirim is offered | Pass | Pass |
| 4 | Warehouse ships | Dikirim, Tempo unchanged | Pass | Pass |
| 5 | Owner settles with Rp200.000 | Dikirim and Lunas, change Rp35.500 | Pass | Pass |

Every step can be completed with either input. The keyboard pass needed extra Tab presses after every dialog because focus was lost.

## Findings

| ID | Component and screen | Observed | Evidence | Desired | Severity | Follow-up |
|---|---|---|---|---|---|---|
| CF-01 | CMP-05, SCR-01 | Fixed in 777f73b. Typing in the search never filtered the products. The inline handler called `list()`, which resolved to the input's own empty `list` property and threw. The function is now `listProducts()`. No other inline handler in the studio has this name clash | K, P, S | The list filters on every keystroke | High | None, resolved |
| CF-02 | CMP-11, all dialogs | Focus does not enter the dialog, the page behind stays reachable and closing does not restore the trigger. aria-modal is missing | K, P, S | Move focus in, keep it there and restore it on every close route | High | [#7](https://github.com/href0/karsa/issues/7) |
| CF-03 | CMP-03, CMP-04, CMP-06, CMP-09, CMP-12, CMP-20, CMP-22 to CMP-25 | Activating the control redraws it and drops focus. After Kurangi the next Tab lands on Kosongkan keranjang | K, P, S | Focus stays on the control or its replacement | High | [#7](https://github.com/href0/karsa/issues/7) |
| CF-04 | CMP-02, SCR-01 | Kosongkan keranjang clears the cart, the customer and the draft link at once, without a confirmation or undo | P, S | Confirm or offer undo | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-05 | CMP-15, SCR-02 | A past due date disables Catat tempo without a reason | K | Say which dates are accepted, next to the field | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-06 | CMP-13, SCR-02 and SCR-04 | The low amount message is plain text. The field is not marked invalid and nothing is announced | K | Link the message to the field and announce it | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-07 | CMP-16, CMP-09 | Repeated controls share one name. Rows expose only Detail, cart lines only Kurangi and Tambah | K, S | Include the order number or product | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-08 | CMP-03, CMP-06, CMP-12, CMP-20 | The selected option is shown by color only | S | Expose the current or pressed state | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-09 | CMP-16, SCR-03 at 500 px | Payment status and Detail are out of view | P | Keep status and action visible | High | [#7](https://github.com/href0/karsa/issues/7) |
| CF-10 | SCR-01 to SCR-05, 701 to 1200 px | The board is scaled down instead of reflowed | P, S | Real layout for tablet widths | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-11 | CMP-10, SCR-01 | Total and actions sit below the fold at 1440 × 813 and far below the products at 500 px | K, P | Keep them visible | Medium | [#7](https://github.com/href0/karsa/issues/7) |
| CF-12 | CMP-12, CMP-01 | Hover hides the selected fill on Tempo, and disabled primary buttons still react to hover | P | Selected and disabled states win over hover | Low | Resolved by [#3](https://github.com/href0/karsa/issues/3), see below |
| CF-13 | All controls | The control border has 1.25:1 contrast on white and no focus token exists | S | Define border and focus tokens | Medium | Resolved by [#3](https://github.com/href0/karsa/issues/3), see below |
| CF-14 | CMP-26, STU-02 | The page shows no hover, focus, pressed or empty samples. Its only busy sample is static, its error field has no label and the success notice is stretched | P | Show each state from this matrix | Medium | [#4](https://github.com/href0/karsa/issues/4) |
| CF-15 | CMP-23, CMP-24 | Opening Piutang as warehouse changes the role to owner without a notice. [The design](DESIGN.md) describes this | P | Say that the role changed | Low | Resolved by [#5](https://github.com/href0/karsa/issues/5), see below |
| CF-16 | CMP-22, CMP-25 | Panning works only with a pointer and the zoom resets on every page change | K, S | Keyboard panning and a kept zoom level | Low | Resolved by [#5](https://github.com/href0/karsa/issues/5), see below |
| CF-17 | CMP-24, CMP-11 | The picker opens over a dialog, Tab skips it and Escape closes both | K, P | One layer at a time | Low | Resolved by [#5](https://github.com/href0/karsa/issues/5), see below |
| CF-18 | CMP-01, SCR-04 | Settling from Piutang ends on Pesanan | K, P | Return to the screen where the action started, or confirm the move is wanted | Low | Product decision |

## Token change for #3

Checked on 72a71b4 in the same hosted browser on 2026-12-25, at 1440 × 900 in both themes and at 500 × 900 in the dark theme. The tables above still describe the studio before this change.

| Finding | Before | After | Evidence |
|---|---|---|---|
| CF-12 | Hover hid the selected fill on Tunai and Tempo. A disabled primary button darkened on hover | The selected fill and the disabled look stay the same under the pointer | P for Tunai and the disabled confirm button, S for Tempo |
| CF-13, border | 1.25:1 on white, 1.18:1 on the page | Light 3.30:1 and 3.13:1, dark 4.04:1 and 4.53:1 | S, visible in both themes P |
| CF-13, focus | The browser's own ring | One 3 px ring, dark in the light theme, white in the dark theme and violet in the studio header | K |
| CMP-07 | Ring cut at the grid edge | Ring drawn inside the card and fully visible | K |
| Board size label | 3.80:1 on the canvas | 5.23:1 | S |

## Canvas change for #5

Checked on 53b6e0b and 8449812 in the same hosted browser on 2026-12-25, at 1366 × 768 in both themes and at 500 × 844, where the canvas was seen in the dark theme only. The tables above still describe the studio before this change. T marks a scripted check in jsdom, a simulated DOM, at 1366 × 768 and 390 × 844. The [design](DESIGN.md) lists the canvas controls.

| Finding | Before | After | Evidence |
|---|---|---|---|
| CF-15 | Opening Piutang as warehouse made the reviewer an owner without a notice | The role stays. The screen remains a preview with a note and Ganti peran ke Pemilik | P |
| CF-16 | Panning needed a pointer and every page change reset the zoom | Arrow keys pan, 0, 1 and 2 reset the view, and the zoom stays while moving between artboards. A view fitted to one artboard fits the next one | K |
| CF-17 | The picker opened over a dialog, Tab skipped it and Escape closed both | Tab enters the picker from its trigger. Escape closes the picker first and the dialog next | K |
| CF-03, CMP-20 and CMP-22 to CMP-25 | Studio controls lost focus when pressed | They stay in place and keep focus. The POS controls in CF-03 still lose it, see [#7](https://github.com/href0/karsa/issues/7) | K for the picker, S for the rest |
| CF-08, CMP-20 and CMP-22 | Color was the only sign of the current tab and tool | The current and pressed states are exposed as well | S |
| Prototype mode | A sideways scrollbar appeared once the page scrolled | The page fits the width | P |

| Check | Result | Evidence |
|---|---|---|
| Six artboards, no overlap, all visible after fitting | Pass | P, T |
| Small targets, a 9 px Tambah at 31%, Bayar at 126% and a product at 38% | The intended control answers | P |
| Zoom keeps the point under the pointer | Pass | T only. The browser tool cannot turn a wheel |
| Clicks and double clicks on previews | They select the artboard and change no order | P, T |
| No repeated ID, also with a dialog open | Pass. `check.mjs` also rejects a repeated ID in the source | T |
| Draft, credit, shipment and settlement across both modes | #1049 ends as Dikirim and Lunas, change Rp35.500 | P |

## Untested

- The canvas at 390 px in a real browser, a real mouse wheel or trackpad, and touch. Pinch zoom is not built, so touch zooms with the buttons.

- Widths below 500 px, including 360 and 390 px. The hosted browser stops at 500 px. #7 asks for 360, 768 and 1440 px.
- 200% browser zoom and text-only zoom.
- Touch, real devices, Safari, Firefox, forced colors and reduced motion.
- Screen readers. Names and roles come from the browser's accessibility tree, not from a reader.
- The pressed style in a picture, and hover marked S.
- The dialogs Draft sedang diedit and Contoh dialog, and the Fondasi page, were read from source. Ganti isi keranjang? was opened but not completed.
- Empty order and receivable lists, and a report without sales.
- Loading, retry, offline and server errors. The studio has no server connection.
- The effect of the browser's locale on the date format for Indonesian users.

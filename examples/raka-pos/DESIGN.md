# Raka interface

Use the Indonesian labels below in the studio. The role selector simulates access. In canvas review, opening an unavailable screen can select the owner role automatically. Use Prototipe for a fixed role until explicitly changed.

| Screen | Visible action | Role | Recovery |
|---|---|---|---|
| SCR-01 Kasir | Search, edit quantity, Simpan draft | Cashier, owner | Clear search or re-open a saved draft |
| SCR-02 Pembayaran | Bayar, Tunai or Tempo | Cashier, owner | Correct amount, choose a named customer or change due date |
| SCR-03 Pesanan | Detail, Tandai dikirim | Warehouse, owner for shipment | Recheck the status before shipping |
| SCR-04 Piutang | Lunasi tunai | Cashier, owner | Correct the received amount |
| SCR-05 Laporan | Compare receipts and credit | Owner | Exclude draft sales |

## Foundations

Use Plus Jakarta Sans for the interface. Headings are 26 and 21 px, product labels 16 px, controls 14 px. The green action color belongs to sales. Purple identifies studio controls. See [tokens](tokens.json).

Keep quantities beside the product. Show total and change in rupiah. Display shipment and payment as separate labels. The overlapping states Dikirim and Tempo are valid together.

## Manual review

Try the keyboard from product search through checkout, test narrow prototype mode, and inspect focus after closing a modal. Browser accessibility coverage and provider failures remain open. The cart, role selector and success dialogs are local simulations. The [component inventory](COMPONENTS.md) holds the last recorded review and its open findings.

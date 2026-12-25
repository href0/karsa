# Serah terima kerja

- Revisi: 1, status usulan
- Kontrak: openapi.yaml 0.1.0, hanya Backend yang mengubah
- Langkah berikutnya: putuskan 3 pertanyaan terbuka di PRD.md

| Jalur | Memegang | Bahan | Tugas pertama | Selesai jika |
|---|---|---|---|---|
| Frontend | web/ | SCR-01 sampai SCR-09, tokens.json, server tiruan | Hubungkan createBooking dan tampilkan 409 di SCR-08. | Skenario rebutan tenda lolos terhadap server tiruan. |
| Backend | api/, openapi.yaml | openapi.yaml, DOMAIN.md, data contoh | Simpan pesanan dan kunci unit dalam satu transaksi. | TC-03 lolos dengan dua permintaan bersamaan di database sungguhan. |
| QA | tests/ | TESTS.md, data contoh, TRACEABILITY.md | Jalankan 11 tes yang sama ke server tiruan dan server asli. | Status, isi, dan pesan galat keduanya sama. |

## Titik temu

Skenario rebutan tenda terakhir dijalankan ke server tiruan dan server asli dengan hasil yang sama.

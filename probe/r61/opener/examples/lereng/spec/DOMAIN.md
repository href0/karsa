# Aturan dan status

Dua status yang tidak saling mengubah:

- Alat: BOOKED → OUT → RETURNED
- Uang: NONE → HELD → SETTLED

Syarat silang: handOver perlu HELD. settleDeposit perlu RETURNED.

## Aturan

- BR-01 · Harga. Rupiah bulat per malam. Server menghitung tarif × jumlah × malam. Malam adalah hari kembali dikurangi hari ambil, minimal 1.
- BR-02 · Ketersediaan. Hari ambil dan hari kembali sama-sama terpakai. Unit bisa dipesan lagi sehari setelah kembali. Unit yang terlambat tidak bisa dipesan sampai dicatat kembali.
- BR-03 · Bentrok. Pesanan yang tersimpan lebih dulu mendapat unitnya. Pesanan yang bentrok ditolak utuh. Kirim ulang dengan kunci yang sama tidak membuat pesanan kedua.
- BR-04 · Serah terima. Alat diserahkan mulai hari ambil, setelah sewa dan jaminan Rp300.000 diterima dan semua unit dicentang.
- BR-05 · Terlambat. Denda adalah hari kalender setelah hari kembali × tarif semalam seluruh alat, dihitung di zona Asia/Jakarta.
- BR-06 · Jaminan. Alat kembali tidak otomatis mencairkan jaminan. Potongan kerusakan di atas Rp100.000 perlu pemilik.
- BR-07 · Privasi. Penyewa hanya melihat jumlah sisa, bukan nama atau jadwal penyewa lain.

## Izin

| Perintah | penyewa | petugas | pemilik |
|---|---|---|---|
| getAvailability | boleh | boleh | boleh |
| listBookings | tidak | boleh | boleh |
| createBooking | boleh | boleh | boleh |
| recordPayment | tidak | boleh | boleh |
| handOver | tidak | boleh | boleh |
| returnGear | tidak | boleh | boleh |
| settleDeposit | tidak | ≤ Rp100.000 | boleh |

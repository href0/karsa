# Lereng, sewa alat gunung · revisi 1

## Hasil

Konter hanya menjanjikan alat jika unitnya benar-benar ada pada tanggal itu.

- Pelaku: penyewa, petugas konter, pemilik
- Cara sekarang: buku catatan dan chat (asumsi, belum diwawancara)
- Rugi bila gagal: dua rombongan dijanjikan tenda yang sama
- Berhasil jika: tidak ada janji ganda selama 4 minggu uji coba. Angka sekarang belum diukur

## Lingkup

Termasuk: cek ketersediaan, pesan, serah terima, pengembalian, jaminan.
Tidak termasuk: pembayaran online, antar-jemput, banyak cabang, harga musiman.

| ID | Pelaku | Kebutuhan | Aturan | Contoh | Bila gagal |
|---|---|---|---|---|---|
| REQ-01 | Penyewa | Melihat sisa alat untuk tanggalnya sendiri | BR-02, BR-07 | Untuk 26–28 Des, tenda 4 orang tersisa 1 dan carrier habis. | Tanggal terbalik ditolak. Pilihan alat tidak hilang. |
| REQ-02 | Penyewa, petugas | Memesan tanpa janji ganda | BR-01, BR-03 | Dua orang mengincar tenda terakhir. Satu tersimpan, satu ditolak utuh. | Tawarkan tanggal pengganti yang semua alatnya tersedia. |
| REQ-03 | Petugas | Menyerahkan alat setelah uang diterima | BR-04 | Yoga sudah membayar Rp560.000, tiga unit dicentang, alat dibawa. | Tanpa jaminan, serah terima ditolak dan alasannya tampil. |
| REQ-04 | Petugas | Mencatat alat kembali dan keterlambatannya | BR-05 | Dimas berencana kembali 24 Des, datang 25 Des: terlambat 1 hari, Rp95.000. | Alat yang belum dibawa tidak bisa dicatat kembali. |
| REQ-05 | Petugas, pemilik | Mencairkan jaminan dengan potongan yang sah | BR-06 | Kerusakan Rp50.000 dicatat petugas. Rp155.000 kembali ke Dimas. | Potongan Rp150.000 oleh petugas ditolak sampai pemilik masuk. |

## Keputusan terbuka

| Pertanyaan | Sementara | Diputuskan | Berdampak ke |
|---|---|---|---|
| Bolehkah KTP menjadi jaminan? | Tidak. Jaminan hanya uang, supaya konter tidak menyimpan data pribadi. | Pemilik | BR-04 |
| Bagaimana jika potongan melebihi jaminan? | Potongan berhenti di Rp300.000. Sisanya dicatat sebagai kurang bayar. | Pemilik | BR-06 |
| Berapa lama pesanan tanpa pembayaran disimpan? | Sampai akhir hari ambil. Pembatalan otomatis belum disimulasikan. | Pemilik | BR-03 |

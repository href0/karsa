# Tampilan

Arah terpilih (sementara): papan jadwal. Pembanding: daftar pesanan.

| Layar | Nama | Pelaku | Tugas | Jalan keluar |
|---|---|---|---|---|
| SCR-01 | Papan sewa | Petugas | Melihat unit mana yang bisa dijanjikan dalam dua minggu. | Muat ulang papan. Pilihan yang sedang diisi tetap ada. |
| SCR-02 | Penyewaan baru | Petugas | Mencatat penyewa yang datang langsung ke konter. | Unit yang bentrok ditandai. Nama dan alat lain tidak hilang. |
| SCR-03 | Serah terima | Petugas | Memeriksa unit satu per satu sebelum alat dibawa. | Tombol menyebut syarat yang belum terpenuhi. |
| SCR-04 | Pengembalian | Petugas | Mencatat kondisi alat dan menghitung sisa jaminan. | Nominal bisa dikoreksi sebelum jaminan dicairkan. |
| SCR-05 | Potongan ditolak | Petugas, lalu pemilik | Menahan potongan besar sampai pemilik memutuskan. | Masuk sebagai pemilik, atau turunkan nominalnya. |
| SCR-06 | Pilih alat | Penyewa | Memilih tanggal dulu, lalu alat yang benar-benar tersisa. | Ganti tanggal tanpa kehilangan pilihan alat. |
| SCR-07 | Cek pesanan | Penyewa | Memastikan tanggal, alat, dan uang yang harus dibawa. | Jika jawaban server hilang, coba lagi tanpa pesanan dobel. |
| SCR-08 | Alat keburu dipesan | Penyewa | Pulih dari bentrok tanpa mengulang dari awal. | Pilih tanggal pengganti, atau lanjut tanpa alat itu. |
| SCR-09 | Tiket ambil | Penyewa | Membawa kode dan jumlah uang yang tepat ke konter. | Kode bisa dibuka lagi dari pesanan yang tersimpan. |

## Komponen

| ID | Nama | Kelompok | Varian | Ukuran | Keadaan | Aturan pakai |
|---|---|---|---|---|---|---|
| CMP-01 | Tombol | Aksi dan isian | Utama, Kedua, Teks | Biasa, Selebar panel | Normal, Diarahkan, Fokus, Ditekan, Nonaktif, Memproses | Satu tombol utama per layar. Teksnya menyebut hasil, bukan sekadar “OK”. |
| CMP-02 | Kolom isian | Aksi dan isian | – | – | Normal, Diarahkan, Fokus, Salah, Nonaktif | Label selalu terlihat. Kesalahan ditulis di bawah kolomnya beserta selisihnya. |
| CMP-03 | Penambah jumlah | Aksi dan isian | – | Konter, Ponsel | Normal, Di batas bawah, Di batas atas | Berhenti di sisa unit untuk tanggal terpilih, jadi permintaan mustahil tidak bisa disusun. |
| CMP-04 | Kalender dua minggu | Aksi dan isian | – | – | Rentang terpilih, Menunggu hari kembali, Kosong | Ketuk hari ambil, lalu hari kembali. Hari yang lewat dicoret dan tidak bisa dipilih. |
| CMP-05 | Baris alat | Alat dan pesanan | – | Biasa, Ringkas | Tersedia, Sisa 1, Habis | Sisa unit ditulis dengan kata, bukan hanya warna. Alat yang habis tetap terlihat. |
| CMP-06 | Batang sewa | Alat dan pesanan | – | – | Belum bayar, Dipesan, Dibawa, Terlambat, Kembali, Menunggu cek jaminan | Satu batang per unit. Bentuk, garis, dan nama membedakan status, tidak hanya warnanya. |
| CMP-07 | Lencana status | Status dan pesan | – | – | Dipesan, Dibawa, Terlambat, Kembali, Belum bayar, Jaminan ditahan, Jaminan selesai | Alat memakai ikon paket, uang memakai ikon perisai. Keduanya selalu tampil terpisah. |
| CMP-08 | Rincian biaya | Uang dan tiket | – | Besar, Ringkas | Sebelum dibayar, Setelah potongan | Setiap potongan punya barisnya sendiri. Angka terakhir adalah yang berpindah tangan. |
| CMP-09 | Daftar periksa unit | Alat dan pesanan | – | – | Belum dicek, Diarahkan, Sudah dicek, Terkunci | Dicentang per unit fisik. Kelengkapan yang harus dilihat ditulis di barisnya. |
| CMP-10 | Pesan pemulihan | Status dan pesan | – | – | Ditolak, Koneksi putus, Bentrok, Kosong | Menyebut apa yang terjadi, apa yang tidak berubah, dan langkah berikutnya. |
| CMP-11 | Tiket ambil | Uang dan tiket | – | – | Normal | Kode, tanggal, dan jumlah uang terbaca dari seberang meja konter. |
| CMP-12 | Baris pekerjaan | Alat dan pesanan | – | – | Normal, Diarahkan, Terpilih | Diurutkan menurut hari. Yang terlambat selalu paling atas. |

Nilai warna dan ukuran ada di tokens.json.

## Sumber desain

| Sumber | Diperiksa (UTC) | Kueri | Dipakai | Ditolak | Status | Terdampak |
|---|---|---|---|---|---|---|
| UI UX Pro Max 2.15.0 | 2026-12-25 02:52, sama dengan npm latest | outdoor gear rental mobile booking | Biru dengan aksen oranye dan gaya minimalis. Saran ini datang setelah arah Lereng dipilih, dan sejalan dengannya | Inter dan Playfair Display karena bernada editorial. Latar dan teks kebiruan karena menipiskan hierarki | Arah disetujui pemilik proyek, 25 Des 2026 | SCR-06 sampai SCR-09 |
| UI UX Pro Max 2.15.0 | 2026-12-25 02:52, sama dengan npm latest | equipment rental booking dashboard dense schedule | Papan padat dengan keadaan galat yang selalu terlihat | Tema gelap saja, hijau dan merah operasional, serta Fira Code. Konter dipakai siang hari, dan merah di sini berarti ditolak | Arah disetujui pemilik proyek, 25 Des 2026 | SCR-01 sampai SCR-05 |
| UI UX Pro Max 2.15.0 | 2026-12-25 02:52, sama dengan npm latest | touch target size | Tombol jumlah di ponsel diperbesar dari 38 ke 44 px | Tidak ada | Diterapkan, menunggu tinjauan | CMP-03, CMP-05, SCR-06 |

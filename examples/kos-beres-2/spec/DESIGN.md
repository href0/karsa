# Interface specification

## Direction

Penghuni melapor beberapa kali setahun, sambil berdiri di depan barang yang rusak. Pengelola dan teknisi membuka daftar berkali-kali sehari. Semuanya dari HP, 390 px.

| Arah | Kepadatan | Keterbacaan | Kecepatan |
|---|---|---|---|
| A. Kartu berfoto, dengan label giliran siapa | Sedang, sekitar empat laporan per layar | Foto dan satu kalimat cukup untuk mengenali laporan | Yang butuh kamu ada di atas dan berlabel |
| B. Tabel atau papan kolom per status | Tinggi | Perlu layar lebar dan hafal nama status | Cepat untuk puluhan laporan, lambat di HP |

Dipilih sementara: A. Yang dikorbankan adalah pandangan menyeluruh di layar lebar untuk pengelola. Belum ditinjau pemilik produk.

## Foundations

Hijau kebiruan untuk satu tindakan utama di setiap layar. Kuning hanya untuk "giliranmu". Merah hanya untuk penolakan dan isian salah. Setiap status punya kata, tidak pernah hanya warna. Huruf sistem, 16 px, judul 24 px. Sudut dan jarak dari token. Ikon tidak dipakai di revisi ini. Tidak ada gerakan. Warna, ukuran dan target kontras ada di [tokens.json](tokens.json).

## Screens

| Screen | Role | Action | Component | States | Operation | Recovery |
|---|---|---|---|---|---|---|
| SCR-01 · Laporkan kerusakan | Penghuni | Tulis keterangan, pilih foto, kirim | CMP-01, CMP-02, CMP-03, CMP-07 | Kosong, terisi, memproses, isian salah, tanpa jawaban | createReport | Isian dan foto tetap ada. Kirim lagi memakai kunci yang sama |
| SCR-02 · Daftar laporan | Penghuni, Pengelola, Pemilik, Teknisi | Buka satu laporan, penghuni juga bisa melapor | CMP-01, CMP-04, CMP-05, CMP-07 | Kosong, berisi, gagal dimuat | listReports | Muat ulang |
| SCR-03 · Pilih teknisi | Pengelola | Pilih teknisi, isi perkiraan, simpan. Setelah biaya ditolak juga: tutup tanpa perbaikan dengan alasan | CMP-01, CMP-02, CMP-05, CMP-06, CMP-07 | Belum dipilih, menunggu pemilik, ditolak pemilik, menutup, baru berubah, terkunci setelah dimulai, ditutup | getReport, getReportPhoto, listTechnicians, assignTechnician, declineRepair | Pilihan tetap ada. Muat laporan terbaru lalu simpan lagi |
| SCR-04 · Putuskan biaya | Pemilik | Setujui, atau tolak dengan alasan | CMP-01, CMP-02, CMP-05, CMP-07 | Menunggu keputusan, menolak, baru berubah, sudah diputuskan | getReport, getReportPhoto, decideCost | Tampilkan perkiraan baru sebelum bisa memutuskan lagi |
| SCR-05 · Kerjakan | Teknisi | Mulai, lalu selesai dengan catatan | CMP-01, CMP-02, CMP-05, CMP-07 | Menunggu pemilik, siap, dikerjakan, dikembalikan, selesai | getReport, getReportPhoto, startRepair, finishRepair | Baca laporan dulu. Catatan tetap ada |
| SCR-06 · Pastikan hasilnya | Penghuni | Sudah beres, atau belum beres dengan catatan | CMP-01, CMP-02, CMP-05, CMP-07 | Menunggu, perlu dicek, belum beres, beres, tidak diperbaiki dengan alasan | getReport, getReportPhoto, confirmRepair | Baca laporan dulu. Catatan tetap ada |

## Status per peran

Kata yang dilihat orang untuk setiap gabungan status. Tebal berarti giliran orang itu dan memakai varian Giliranmu.

| work, approval | Penghuni | Pengelola | Pemilik | Teknisi |
|---|---|---|---|---|
| REPORTED | Terkirim | **Pilih teknisi** | Baru dilaporkan | tidak terlihat |
| ASSIGNED, PENDING | Menunggu persetujuan | Menunggu pemilik | **Putuskan biaya** | Menunggu pemilik |
| ASSIGNED, REJECTED | Diatur ulang | **Biaya ditolak** | Kamu menolak | Biaya ditolak |
| ASSIGNED, NOT_REQUIRED atau APPROVED | Teknisi dipilih | Siap dikerjakan | Siap dikerjakan | **Siap dikerjakan** |
| IN_PROGRESS | Sedang dikerjakan | Sedang dikerjakan | Sedang dikerjakan | **Selesaikan** |
| DONE | **Cek hasilnya** | Menunggu penghuni | Menunggu penghuni | Menunggu penghuni |
| CONFIRMED | Beres | Beres | Beres | Beres |
| DECLINED | Tidak diperbaiki | Tidak diperbaiki | Tidak diperbaiki | Tidak diperbaiki |

## Components

| ID | Component | Family | Variants | Sizes | States | Rule of use |
|---|---|---|---|---|---|---|
| CMP-01 | Tombol | Tindakan | Utama, Kedua | – | Normal, Fokus, Nonaktif, Memproses | Satu Utama per layar. Nama tombol menyebut hasilnya. Saat memproses tidak bisa ditekan lagi |
| CMP-02 | Isian | Isian | Teks, Rupiah | – | Kosong, Terisi, Fokus, Salah, Nonaktif | Label selalu terlihat. Kesalahan ditulis di bawah isian dan isinya tidak dihapus. Batas dari BR-01, BR-06, BR-07 dan BR-10 |
| CMP-03 | Pemilih foto | Isian | – | – | Kosong, Terpilih, Fokus, Terlalu besar | Menerima satu foto, BR-01. Foto dari HP dikecilkan sebelum dikirim |
| CMP-04 | Kartu laporan | Laporan | – | – | Giliranmu, Menunggu, Beres, Ditutup, Fokus | Foto kecil, keterangan, kamar dan rumah kos, status. Seluruh kartu membuka laporan. Biaya tidak ditulis untuk penghuni, OQ-06 |
| CMP-05 | Label status | Laporan | – | – | Giliranmu, Menunggu, Beres, Ditutup | Kata dari tabel Status per peran. Tidak bisa ditekan |
| CMP-06 | Pilihan teknisi | Isian | – | – | Normal, Dipilih, Fokus, Nonaktif | Satu pilihan. Tanda dan kata, bukan hanya warna, BR-03 |
| CMP-07 | Pesan | Pesan | – | – | Ditolak, Baru berubah, Tanpa jawaban, Daftar kosong | Menyebut apa yang terjadi, apa yang masih tersimpan, dan langkah berikutnya. BR-04, BR-09 |

## Review

Urutan keyboard mengikuti urutan baca: judul, isi laporan, isian, tombol utama, tombol kedua. Setelah penolakan fokus pindah ke pesan, lalu kembali ke tombol yang ditolak. Bahasa antarmuka: Indonesia. Prototipe ada di `blueprint/index.html`, bagian Prototype. Mulai ulang skenario mengembalikan data awal.

## Design source record

| Source and version | Checked UTC / freshness | Query | Options and rationale | Rejected guidance | Reviewer / status | Affected IDs |
|---|---|---|---|---|---|---|
| UI UX Pro Max 2.15.0 | 2026-12-25 13:31, sama dengan npm latest | "boarding house maintenance request tenants phone photo report approval", "field service work order technician mobile one-handed large touch status", "photo upload form error recovery mobile" | Datar tanpa bayangan, fokus terlihat, langkah berikutnya setelah kesalahan, status kirim yang jelas | Pola marketplace dan landing page, palet biru dan indigo, Atkinson Hyperlegible dan Outfit. Ini alat kerja, bukan halaman pemasaran, dan proyek ini tidak membawa huruf sendiri | Sementara, belum ditinjau | SCR-01 to SCR-06, semua token |

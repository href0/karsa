# Kos Beres · revisi 2

Laporan kerusakan di beberapa rumah kos, dari penghuni sampai penghuni memastikan sudah beres. Semua nama dan angka contoh adalah buatan.

## Outcome

Setiap laporan kerusakan punya satu catatan yang tidak hilang, dan berakhir hanya dengan dua cara: penghuni sendiri bilang sudah beres, atau pengelola menutupnya tanpa perbaikan setelah pemilik menolak biayanya, dengan alasan yang dibaca penghuni.

- Pelaku: penghuni, pengelola, teknisi, pemilik kos
- Pemicu: ada barang atau bagian kamar yang rusak
- Sekarang: laporan lewat chat, sering hilang (dari brief). Berapa yang hilang tidak diketahui
- Ukuran yang diusulkan: setiap laporan bulan ini berstatus CONFIRMED atau DECLINED, atau punya penanggung jawab yang jelas. Angka awal belum ada
- Biaya kalau salah: kerusakan tidak ditangani, atau uang pemilik terpakai tanpa izin

## Scope

Termasuk: melapor dengan satu foto, memilih teknisi dan perkiraan biaya, persetujuan pemilik untuk perbaikan mahal, mengerjakan, memastikan sudah beres, menutup laporan yang biayanya ditolak.

Tidak termasuk: chat, notifikasi, pembayaran teknisi, sewa kamar, jadwal kunjungan, laporan bulanan, pendaftaran akun.

Asumsi: akun, kamar, rumah kos dan pemiliknya sudah ada di sistem. Satu pengelola mengurus semua rumah kos. Satu rumah kos punya satu pemilik.

| ID | User story | Rule | Given / When / Then | Failure outcome |
|---|---|---|---|---|
| REQ-01 | Penghuni melapor kerusakan dengan foto | BR-01, BR-02 | Rani di kamar 12 menulis "Keran kamar mandi bocor terus" dan memilih satu foto. Setelah dikirim, laporan 101 berstatus REPORTED | Isian dan foto tetap ada. Kirim ulang tidak membuat laporan kedua |
| REQ-02 | Setiap orang melihat laporan yang menyangkut dirinya dan statusnya | BR-08 | Rani membuka daftar dan melihat laporan 101 miliknya, bukan laporan 102 milik Joko | Laporan orang lain dijawab seperti tidak ada |
| REQ-03 | Pengelola memilih teknisi dan memperkirakan biaya | BR-03, BR-04, BR-09 | Sari memilih Anton dengan perkiraan Rp150.000. Laporan 101 menjadi ASSIGNED dan tidak perlu persetujuan | Setelah pekerjaan dimulai, pilihan tidak bisa diganti |
| REQ-04 | Pemilik kos memutuskan perbaikan mahal sebelum dikerjakan | BR-04, BR-05, BR-09 | Perkiraan Rp750.000. Bu Wati menyetujui, lalu Anton bisa mulai | Kalau ditolak, pengelola melihat alasannya dan bisa mengubah perkiraan atau teknisi |
| REQ-05 | Teknisi mengerjakan laporan yang diberikan kepadanya | BR-04, BR-06, BR-09 | Anton menekan Mulai kerjakan, lalu Selesai dengan catatan "Karet keran diganti" | Mulai ditolak selama pemilik belum setuju. Tidak ada yang berubah |
| REQ-06 | Penghuni memastikan sudah beres | BR-07, BR-09 | Rani menekan Sudah beres. Laporan menjadi CONFIRMED dan selesai | Rani menekan Belum beres dengan catatan. Laporan kembali ke teknisi yang sama |
| REQ-07 | Pengelola menutup laporan yang tidak akan diperbaiki, dan penghuni tahu alasannya | BR-10, BR-09 | Bu Wati menolak Rp750.000. Sari menekan Tutup tanpa perbaikan dengan alasan "Lemari diganti saat kontrak baru". Laporan menjadi DECLINED, dan Rani membaca alasan itu | Sebelum pemilik menolak, laporan tidak bisa ditutup. Laporan yang sudah ditutup tidak bisa dibuka lagi. Rani bisa melapor lagi |

## Business rules

| ID | Rule | Last accepted | First refused | Decided by | Source and status |
|---|---|---|---|---|---|
| BR-01 | Laporan berisi keterangan 10 sampai 500 karakter dan tepat satu foto JPEG atau PNG, paling besar 1.000.000 byte | 10 karakter; foto 1.000.000 byte | 9 karakter dengan INVALID_INPUT; 1.000.001 byte dengan PHOTO_TOO_LARGE | server | Foto dari brief. Angka batas adalah asumsi, OQ-05 |
| BR-02 | Satu kunci permintaan membuat paling banyak satu laporan untuk penghuni itu | Kunci dan isi yang sama, dijawab dengan laporan yang sudah ada | Kunci sama dengan isi berbeda, KEY_REUSED | server | Asumsi, supaya sinyal buruk tidak membuat laporan ganda |
| BR-03 | Hanya pengelola yang memilih teknisi dan perkiraan biaya. Boleh diganti sampai pekerjaan dimulai | Ganti saat ASSIGNED | Ganti saat IN_PROGRESS, INVALID_STATE | server | Pemilihan dari brief. Batas waktunya asumsi |
| BR-04 | Perkiraan di atas Rp500.000 harus disetujui pemilik rumah kos itu sebelum pekerjaan dimulai | Rp500.000 tanpa persetujuan | Rp500.001, mulai ditolak dengan APPROVAL_REQUIRED | server | Persetujuan dari brief. Angkanya asumsi, OQ-01 |
| BR-05 | Persetujuan hanya berlaku untuk pilihan teknisi dan perkiraan yang dilihat pemilik. Setiap pilihan baru dinilai ulang dari awal | Setujui versi terbaru | Setujui setelah perkiraan berubah, STALE_VERSION | server | Asumsi |
| BR-06 | Hanya teknisi yang dipilih yang memulai dan menyelesaikan pekerjaan. Catatan hasil 3 sampai 500 karakter | Anton pada laporannya | Budi pada laporan Anton, NOT_FOUND | server | Dari brief. Panjang catatan adalah asumsi |
| BR-07 | Hanya penghuni yang melapor yang menyatakan perbaikan sudah beres. Belum beres butuh catatan 3 sampai 500 karakter dan mengembalikan laporan ke teknisi yang sama, dengan persetujuan yang sama | Rani pada laporannya | Pengelola menyatakan sudah beres, FORBIDDEN | server | Dari brief. Pengembalian ke teknisi yang sama adalah asumsi |
| BR-08 | Penghuni melihat laporannya sendiri, teknisi yang diberikan kepadanya, pemilik yang ada di rumah kosnya, pengelola semuanya | Bu Wati membuka laporan Kos Melati | Pak Hadi membuka laporan Kos Melati, NOT_FOUND | server | Asumsi |
| BR-09 | Setiap perintah menyebut versi laporan yang dilihat orang itu. Versi lama ditolak tanpa mengubah apa pun | Versi terbaru | Satu versi di belakang, STALE_VERSION | server | Asumsi, supaya dua orang tidak saling menimpa |
| BR-10 | Pengelola boleh menutup laporan tanpa perbaikan hanya selama biayanya ditolak pemilik, dengan alasan 3 sampai 500 karakter. Laporan yang ditutup sudah selesai: tidak ada perintah lagi, dan penghuni membaca alasannya | ASSIGNED dengan REJECTED | ASSIGNED dengan PENDING, INVALID_STATE | server | OQ-07, keputusan simulasi 2026-12-25 |

## Open decisions

| ID | Question | Rule until decided | Owner | Affects | Needed before |
|---|---|---|---|---|---|
| OQ-01 | Mulai berapa rupiah perbaikan disebut mahal, dan apakah sama untuk semua rumah kos? | Di atas Rp500.000, sama untuk semua | Pemilik kos | BR-04, REQ-04 | Dipakai sungguhan |
| OQ-02 | Siapa yang memperkirakan biaya, pengelola atau teknisi setelah melihat ke lokasi? | Pengelola, saat memilih teknisi | Pengelola | BR-03, REQ-03 | Dipakai sungguhan |
| OQ-03 | Apa yang terjadi kalau biaya sebenarnya ternyata lebih besar dari perkiraan? | Belum dibuat. Pekerjaan yang sudah dimulai tidak punya jalan untuk mengubah perkiraan | Pemilik kos | BR-04, BR-05 | Dipakai sungguhan |
| OQ-04 | Apa yang terjadi kalau penghuni tidak pernah memastikan? | Laporan tetap DONE sampai penghuni menjawab | Pengelola | BR-07, REQ-06 | Dipakai sungguhan |
| OQ-05 | Cukupkah satu foto, dan sebesar apa? | Satu foto, 1.000.000 byte | Pengelola | BR-01, REQ-01 | Uji dengan HP penghuni |
| OQ-06 | Bolehkah penghuni dan teknisi melihat perkiraan biaya? | Data laporan sama untuk semua yang boleh membukanya. Layar penghuni tidak menampilkan biaya | Pemilik kos | BR-08, REQ-02 | Dipakai sungguhan |
| OQ-07 | Bolehkah laporan ditutup tanpa diperbaiki, misalnya karena pemilik menolak? | **Diputuskan 2026-12-25, simulasi:** ya, oleh pengelola, hanya setelah pemilik menolak biayanya. Lihat BR-10 dan [catatan perubahan](../changes/2-tutup-tanpa-perbaikan/README.md) | Pengelola | BR-07, BR-10, REQ-07 | – |
| OQ-08 | Berapa lama foto dan laporan disimpan, dan siapa yang boleh menghapus? | Tidak ada penghapusan | Pemilik kos | BR-01, BR-08 | Dipakai sungguhan |
| OQ-09 | Apakah setiap orang perlu diberi tahu saat gilirannya tiba? | Belum dibuat. Daftar laporan menandai yang butuh tindakan | Pengelola | REQ-02 | Dipakai sungguhan |
| OQ-10 | Sistem akun apa yang dipakai, dan bagaimana orang masuk? | Belum dibuat. Tanpa mode uji, service menjawab 401 untuk semua orang | Pengelola | BR-08, semua REQ | Dipakai sungguhan |
| OQ-11 | Haruskah server membuang data lokasi dari foto? ARCHITECTURE.md bilang ya, kontrak menjanjikan foto seperti yang dikirim | Foto disimpan apa adanya. Web menggambar ulang foto sebelum mengirim, tetapi klien lain tidak | Pemilik kos | BR-01, BR-02, REQ-01 | Dipakai sungguhan |

## Omitted sections

| Section | Reason | Add it when |
|---|---|---|
| DOMAIN.md, Time and calendar | Tidak ada aturan yang membandingkan tanggal atau jam | Ada tenggat, pengingat, atau penutupan otomatis (OQ-04) |
| COMPONENTS.md | Antarmuka baru. Komponen ada di DESIGN.md | Mengubah antarmuka yang sudah dipakai |

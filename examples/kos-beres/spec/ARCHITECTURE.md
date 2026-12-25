# Architecture

Rules come from [PRD.md](PRD.md), states and failures from [DOMAIN.md](DOMAIN.md). This file says where they are enforced.

## Context and constraints

Empat peran memakai satu aplikasi web dari HP. Server memegang semua aturan. Sistem akun menentukan siapa orangnya, perannya, kamarnya dan rumah kosnya, dan berada di luar lingkup ini. Apa pun yang datang dari HP tidak dipercaya, termasuk nama kamar dan tipe foto.

```mermaid
flowchart LR
  Web -->|untrusted input| Service
  Accounts -->|identity| Service
  Service --> Database
```

## Non-functional requirements

| ID | Quality | Target and condition | Source and status | How it is checked |
|---|---|---|---|---|
| NFR-01 | Beban | Not set. Jumlah rumah kos dan penghuni tidak disebut di brief | Pengelola, belum ditetapkan | none |
| NFR-02 | Ukuran jawaban | listReports paling banyak 50 laporan, tanpa foto. createReport paling besar 1400000 byte | Usulan | TC-02, pemeriksaan service |
| NFR-03 | Privasi | Foto, keterangan dan nama tidak masuk log dan tidak masuk pesan kesalahan | Usulan dari aturan tinjauan | Tinjauan kode backend |
| NFR-04 | Aksesibilitas | Teks 4.5:1, garis dan fokus 3:1, semua langkah bisa dengan keyboard, lebar 390 px | Usulan | Kanvas, tinjauan browser |
| NFR-05 | Pemulihan dan cadangan | Not set | Pemilik kos, belum ditetapkan, OQ-08 | none |

## Read and write paths

Baca: request → sesi → peran → laporan dalam jangkauan BR-08 → jawaban. Daftar berisi paling banyak 50 laporan, yang belum CONFIRMED atau DECLINED lebih dulu, lalu yang terbaru. `total` memberi jumlah semuanya.

Tulis: request → sesi → peran → isian → transaksi (kunci laporan, jangkauan, versi, status, tulis) → laporan lengkap.

## Transaction boundaries

| Command | Locks or version check | Changes together | Stays outside | Two at once |
|---|---|---|---|---|
| createReport | Kunci unik pelapor dan request_key | Report dan Photo | – | Kunci sama: satu dibuat, yang lain menerima laporan yang sama |
| assignTechnician | Baris Report dan version | work, approval, teknisi, estimate, reject_reason, version | – | Satu berhasil, yang lain STALE_VERSION |
| decideCost | Baris Report dan version | approval, reject_reason, version | – | Satu berhasil, yang lain STALE_VERSION |
| startRepair | Baris Report dan version | work, version | – | Satu berhasil, yang lain STALE_VERSION |
| finishRepair | Baris Report dan version | work, finish_note, reopen_note, version | – | Satu berhasil, yang lain STALE_VERSION |
| confirmRepair | Baris Report dan version | work, reopen_note, version | – | Satu berhasil, yang lain STALE_VERSION |
| declineRepair | Baris Report dan version | work, decline_reason, version | – | Satu berhasil, yang lain STALE_VERSION |

## Server-owned invariants

| ID | Invariant | Rule | Enforced at | Second guard | Evidence |
|---|---|---|---|---|---|
| INV-01 | IN_PROGRESS, DONE dan CONFIRMED hanya ada bersama NOT_REQUIRED atau APPROVED | BR-04 | startRepair, di dalam transaksi | CHECK pada tabel report | TC-05, service pending |
| INV-02 | APPROVED selalu untuk estimate yang sedang tersimpan | BR-05 | assignTechnician menghitung ulang approval | version pada decideCost | TC-09, service pending |
| INV-03 | Satu kunci permintaan milik satu penghuni punya paling banyak satu laporan | BR-02 | createReport | UNIQUE (reporter_id, request_key) | TC-02, service pending |
| INV-04 | technician_id dan estimate keduanya kosong hanya pada REPORTED | BR-03 | assignTechnician | CHECK pada tabel report | TC-04, service pending |
| INV-05 | DECLINED hanya ada bersama REJECTED dan decline_reason, dan decline_reason kosong pada status lain | BR-10 | declineRepair, di dalam transaksi | CHECK pada tabel report | TC-22, api/test_server.py |

## Critical path trace

Perintah termahal: decideCost, karena mengizinkan uang keluar.

| Step | Decision | Source | Evidence |
|---|---|---|---|
| Requirement | REQ-04, BR-04, BR-05 | PRD.md | |
| Permission | Pemilik rumah kos itu, diperiksa server | DOMAIN.md | TC-08 |
| Storage constraint | version sama dengan yang dilihat pemilik | INV-02 | TC-09 |
| Response | Laporan dengan APPROVED. Ulangan: 409 STALE_VERSION | decideCost | TC-06 |
| Response, other person | Pengelola yang mengubah perkiraan bersamaan menerima 409 STALE_VERSION, atau sebaliknya pemilik | assignTechnician, decideCost | TC-09 |
| Recovery, refused | Muat ulang, lihat perkiraan baru, putuskan lagi | DOMAIN.md | |
| Recovery, no response | Baca laporan. Ulangi hanya kalau version belum berubah | DOMAIN.md | TC-13 |

## Data and operations

Indeks: report(reporter_id), report(technician_id), report(house_id), masing-masing dengan id. Migrasi pertama membuat tabel report dan photo dalam satu langkah dan bisa dibatalkan dengan menghapus keduanya selama belum ada data sungguhan. Migrasi kedua menambah DECLINED dan decline_reason. Cara maju dan mundurnya ada di [catatan perubahan](../changes/2-tutup-tanpa-perbaikan/README.md). Penyimpanan foto dan cadangan menunggu OQ-08.

## Production controls and mock behavior

| Control | Production requires | Mock does | Gap closed by |
|---|---|---|---|
| Identity | Sesi masuk dari sistem akun | Header `X-Demo-User` dengan nama buatan | Paket backend |
| Durability | Tersimpan sebelum jawaban | Memori, hilang saat dimulai ulang | Paket backend |
| Concurrency | Transaksi dengan kunci baris | Satu permintaan pada satu waktu | Paket backend, TC-09 |
| Foto | Isi diperiksa sebagai gambar. Data lokasi di dalam foto menunggu OQ-11 | Hanya byte pertama yang diperiksa | Paket backend |

## ADR-01 · Foto dikirim sebagai base64 di dalam JSON

- **Status:** proposed
- **Context:** Penghuni mengirim foto dari HP. Klien bertipe dan uji penyedia yang dipakai proyek ini hanya mengenal JSON.
- **Choice:** Foto ikut di createReport sebagai base64, dan dibaca lewat getReportPhoto sebagai JSON.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| base64 di JSON | Paling kecil. Kiriman sepertiga lebih besar, HP memegang seluruh foto di memori | Kirim ulang semuanya dengan kunci yang sama | INV-03, NFR-02 |
| Unggah biner terpisah, lalu laporan menyebut id foto | Dua langkah, foto tanpa laporan harus dibersihkan. Klien dan uji harus ditulis tangan | Foto bisa diulang sendiri | INV-03 |

- **Consequences:** Batas 1.000.000 byte berarti web harus mengecilkan foto HP dulu. Foto tidak bisa ditampilkan langsung dari alamatnya.
- **Revisit when:** OQ-05 menghasilkan lebih dari satu foto atau batas di atas 1.000.000 byte.

## ADR-02 · Satu nomor versi untuk menjaga urutan

- **Status:** proposed
- **Context:** Pekerjaan bisa kembali dari DONE ke ASSIGNED, jadi status saja tidak bisa membedakan perintah lama dari yang baru.
- **Choice:** Setiap perintah menyebut `version`. Server menolak yang berbeda.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| version di body | Satu kolom | Orang kedua memuat ulang | INV-02 |
| Memeriksa status saja | Tidak ada | Persetujuan bisa jatuh pada perkiraan yang sudah berubah | – |

- **Consequences:** Layar harus menyimpan versi yang dilihat orang itu.
- **Revisit when:** Dua orang sering mengubah laporan yang sama.

## ADR-03 · Bahasa, penyimpanan dan susunan folder revisi ini

- **Status:** proposed. Brief tidak menyebut teknologi
- **Context:** Beban belum ditetapkan (NFR-01). Tiga paket harus bisa mulai bersamaan tanpa saling menunggu.
- **Choice:** `web/` berisi HTML, CSS dan modul JavaScript tanpa langkah build, memakai klien di `web/client/`. `api/` berisi service Python 3.10+ dengan pustaka bawaan dan SQLite dalam satu proses. `tests/` berisi tes tambahan.

| Option | Cost to build and run | When it fails | Meets |
|---|---|---|---|
| Pustaka bawaan dan SQLite | Tidak ada paket yang dipasang, satu berkas data | Proses mati: jalankan lagi, data yang sudah dijawab tetap ada | INV-01 sampai INV-04 |
| Framework dan server database | Paket, server dan penyiapan lebih banyak | Bagian yang gagal bisa dipulihkan sendiri-sendiri | INV-01 sampai INV-04, dan beban yang lebih besar |

- **Consequences:** Server HTTP bawaan Python tidak untuk internet terbuka. Sebelum dipakai sungguhan, harus ada server web di depannya atau pilihan kedua.
- **Revisit when:** NFR-01 ditetapkan, atau OQ-10 memilih sistem akun.

# Handoff

## Revisi 2

- Perubahan: laporan bisa ditutup tanpa perbaikan setelah pemilik menolak biayanya, REQ-07 dan BR-10. Kontrak 0.2.0. Dampak, urutan pengiriman, migrasi dan cara mundur ada di [catatan perubahan](../changes/2-close-without-repair/README.md)
- Status: service, web, tiruan dan tes sudah mengikuti 0.2.0. Keputusan pemiliknya simulasi
- Belum diperiksa: web di browser, dan jalur yang dikerjakan orang atau agent terpisah
- Berikutnya: putuskan OQ-11 tentang data lokasi di foto

Bagian di bawah ini adalah pembagian kerja revisi 1, seperti saat paketnya dibagikan.

- Feature and revision: Kos Beres revisi 1, REQ-01 sampai REQ-06, tag Git `baseline-1`
- Status: draft. Belum ditinjau pengelola atau pemilik kos. Kontrak 0.1.0 dibekukan untuk ketiga paket di bawah
- Decisions and open assumptions: OQ-01 sampai OQ-10 di [PRD.md](PRD.md), ADR-01 sampai ADR-03 di [ARCHITECTURE.md](ARCHITECTURE.md). Tidak satu pun sudah dijawab pemiliknya
- Checks: semua perintah di [README.md](../README.md) lulus pada 2026-12-25. 14 kasus dan satu perjalanan lulus pada tiruan
- Not checked: kanvas dan prototipe belum pernah dibuka di browser, jadi tampilan, fokus keyboard, zoom dan lebar 390 px belum terlihat. Empat skenario prototipe hanya dijalankan tanpa layar, dengan skrip sementara di luar proyek
- Next action: ketiga paket bisa mulai sekarang dan tidak saling menunggu

| Lane | Inputs | Owned files | Task | Exit condition |
|---|---|---|---|---|
| Frontend | openapi.accepted.yaml, DESIGN.md, DOMAIN.md bagian Error mapping, tokens.json, `spec/mock.py`, `blueprint/` sebagai contoh tampilan | `web/`, kecuali `web/client/journeys.mjs` | Bangun SCR-01 sampai SCR-06 dengan klien di `web/client/` | Skenario gabungan di bawah selesai di browser terhadap tiruan, dan tidak ada laporan ganda setelah jawaban hilang |
| Backend | openapi.accepted.yaml, DOMAIN.md, ARCHITECTURE.md, provider-cases.json | `api/` | Bangun service dengan SQLite, transaksi dan izin | provider-cases.json lulus pada service, dan TC-09 gagal pada salinan tanpa pemeriksaan version |
| QA | TESTS.md, provider-cases.json, journeys.json, fixtures.json, `spec/mock.py` | `tests/`, `web/client/journeys.mjs`, `spec/TESTS.md`, `spec/provider-cases.json`, `spec/journeys.json`, `spec/fixtures.json`, `spec/mock.py` | Tutup celah tes, lalu siapkan perbandingan tiruan dan service | Setiap TC punya bukti yang bisa diulang, dan salinan tiruan yang dirusak ketahuan |

Kontrak, PRD.md, DOMAIN.md, DESIGN.md dan ARCHITECTURE.md tidak diubah oleh ketiga paket. Kalau ada yang salah atau kurang, catat di laporan paket dan tetap ikuti kontrak yang dibekukan. Perubahan kontrak mengikuti [aturan kontrak](../../../docs/CONTRACTS.md) dan diputuskan bersama.

## Paket frontend

1. Kerangka `web/index.html` dan pilihan orang buatan sebagai pengganti masuk (OQ-10), yang mengisi header `X-Demo-User`. Warna dan ukuran dari tokens.json, terang dan gelap.
2. SCR-02, lalu SCR-01. Foto HP dikecilkan sampai paling besar 1.000.000 byte sebelum dikirim. `request_key` dibuat sekali per isian dan dipakai lagi saat mengirim ulang.
3. SCR-03 sampai SCR-06 dengan `follow()` dari klien. `open` untuk setiap perintah diambil dari tabel Lifecycles di DOMAIN.md, dan `version` dari laporan yang dilihat orang itu.
4. Setiap kode di Error mapping punya kata dan langkah berikutnya. Isian tidak hilang setelah penolakan atau jawaban hilang.

Jalankan `node ../../tools/client/serve.mjs web --api http://127.0.0.1:4010`, dengan `/api` sebagai alamat dasar klien.

## Paket backend

1. `python3 api/server.py --port 4011 --db <berkas>`. Tanpa `--test` tidak ada `/test/reset` dan `X-Demo-User` diabaikan, jadi semua orang menerima 401 sampai OQ-10 diputuskan. Dengan `--test` keduanya ada, dan bentuk benih sama dengan yang dibaca `spec/mock.py`.
2. Tabel report dan photo dengan batasan INV-01 sampai INV-04 dan indeks dari ARCHITECTURE.md.
3. Sepuluh operasi dengan urutan pemeriksaan di DOMAIN.md, Error mapping. Orang dan teknisi mode uji dari `spec/fixtures.json`.
4. Tes sendiri di `api/`: TC-09 dengan dua koneksi yang benar-benar bertumpuk, foto tepat 1.000.000 dan 1.000.001 byte, data tetap ada setelah proses dimulai ulang, dan log tanpa foto, keterangan atau nama.

## Paket QA

1. Baca [TESTS.md](TESTS.md) terhadap PRD.md dan DOMAIN.md. Catat aturan yang belum punya tes penolakan.
2. Lengkapi `web/client/journeys.mjs`: TC-02 dengan jawaban hilang, TC-07 dan TC-11.
3. Jalankan kasus dan perjalanan pada salinan tiruan yang dirusak: tanpa pemeriksaan version, batas Rp500.000 digeser satu rupiah, dan pemilik rumah kos lain boleh menyetujui. Setiap kerusakan harus ketahuan.
4. Siapkan server kedua bernama `service` untuk journeys.json, yang memakai perintah dari paket backend. Jalankan setelah service ada.

## Waiting on the owner

| Waiting for | Asked | Holds up | Can go on meanwhile |
|---|---|---|---|
| OQ-01 sampai OQ-09 | Belum ditanyakan. Brief tidak punya orang yang bisa ditanya | Dipakai sungguhan | Ketiga paket, dengan aturan sementara di PRD.md |
| OQ-10 | Belum ditanyakan | Masuk sungguhan, jadi juga pemakaian sungguhan | Ketiga paket, dengan orang buatan |

## Integration

Setelah ketiga paket selesai, jalankan skenario ini di web terhadap service dengan data uji kosong, lalu bandingkan dengan tiruan memakai `node ../../tools/journey/journey.mjs spec`.

1. Rani melapor "Keran kamar mandi bocor terus" dengan satu foto. Jawaban pertama hilang, ia mengirim lagi.
2. Sari memilih Anton dengan Rp750.000. Anton belum bisa mulai.
3. Sari menaikkan ke Rp900.000 selagi Wati menekan Setujui Rp750.000. Wati ditolak, melihat Rp900.000, lalu menyetujui.
4. Anton mulai dan selesai dengan catatan "Karet keran diganti". Rani menekan Belum beres dengan "Masih menetes".
5. Anton mulai dan selesai lagi. Rani menekan Sudah beres.

Hasil akhir: tepat satu laporan, CONFIRMED dan APPROVED, estimate 900000, technician_name Anton, reopen_note null, version 10.

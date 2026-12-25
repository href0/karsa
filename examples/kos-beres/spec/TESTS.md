# Acceptance tests

Semua tes mulai dari benih di `provider-cases.json` dan orang buatan: Rani (kamar 12, Kos Melati), Joko (kamar 3, Kos Kenanga), pengelola Sari, pemilik Wati (Kos Melati) dan Hadi (Kos Kenanga), teknisi Anton dan Budi. Laporan 101 milik Rani. "Tiruan" berarti `spec/provider-cases.json` dijalankan pada `spec/mock.py`. "Perjalanan" berarti `web/client/journeys.mjs`.

`node tests/check.mjs` menjalankan semuanya: kasus, batas ukuran, perjalanan, dan empat salinan tiruan yang dirusak. Kasus, batas dan perjalanan yang sama dijalankan juga pada service, dan semuanya lulus pada 2026-12-25. Tes milik service: `python3 api/test_server.py`. Skenario gabungan lewat kode layar, tanpa browser: `node web/check/scenario.mjs --api <alamat service dengan --test>`.

| ID | Requirement | Scenario | Expected response and stored state | Evidence |
|---|---|---|---|---|
| TC-01 | REQ-01 | 101 sudah ada. Rani mengirim keterangan 10 karakter dan satu foto | 201, laporan 102, REPORTED, NOT_REQUIRED, version 1, kamar 12 dari akunnya | tiruan |
| TC-02 | REQ-01 | Rani mengirim permintaan yang sama dua kali, lalu kunci yang sama dengan keterangan lain | 201, 200 dengan laporan yang sama, 409 KEY_REUSED. Jumlah laporan naik satu, dari 1 ke 2 | tiruan, perjalanan |
| TC-03 | REQ-01 | Rani mengirim 9 karakter, lalu kiriman 1.400.001 byte, lalu foto yang bukan gambar. Sari mencoba melapor | 422 INVALID_INPUT, 413 PHOTO_TOO_LARGE, 422 INVALID_INPUT, 403 FORBIDDEN. Jumlah laporan tetap 1 | tiruan. Batas tepat 1.000.000 dan 1.000.001 byte: tests/check.mjs |
| TC-04 | REQ-03 | Laporan 101 REPORTED. Sari memilih Anton dengan Rp500.000, Anton mulai, Sari mencoba mengganti | 200 NOT_REQUIRED, 200 IN_PROGRESS, 409 INVALID_STATE | tiruan |
| TC-05 | REQ-04 | Sari memilih Anton dengan Rp500.001, Anton mencoba mulai | 200 PENDING, 409 APPROVAL_REQUIRED. Tetap ASSIGNED | tiruan |
| TC-06 | REQ-04 | 101 menunggu Rp750.000. Wati menyetujui version 2, mengulang hal yang sama, lalu Anton mulai | 200 APPROVED, 409 STALE_VERSION, 200 IN_PROGRESS | tiruan, perjalanan |
| TC-07 | REQ-04 | Wati menolak tanpa alasan, lalu dengan alasan. Anton mencoba mulai. Sari menurunkan ke Rp400.000 | 422, 200 REJECTED, 409 APPROVAL_REQUIRED, 200 NOT_REQUIRED dengan alasan dikosongkan | tiruan, perjalanan |
| TC-08 | REQ-04 | Sari, lalu Hadi, mencoba menyetujui 101 | 403 FORBIDDEN, 404 NOT_FOUND. Tetap PENDING | tiruan |
| TC-10 | REQ-05, REQ-06 | 101 siap. Budi mencoba mulai. Anton mulai dan selesai. Rani memastikan | 404, 200, 200 DONE dengan catatan, 200 CONFIRMED | tiruan |
| TC-11 | REQ-06 | 101 DONE. Rani bilang belum beres tanpa catatan, lalu dengan catatan. Sari mencoba menutup | 422, 200 ASSIGNED dengan reopen_note dan teknisi yang sama, 403 | tiruan, perjalanan |
| TC-12 | REQ-02 | 101 milik Rani diberikan ke Anton, 102 milik Joko. Semua orang membuka daftar. Joko membuka 101 dan fotonya. Penelepon tanpa sesi | Rani 1, Joko 1, Sari 2, Wati 1, Hadi 1, Anton 1, Budi 0. Joko 404 dua kali. 401 | tiruan |
| TC-14 | REQ-03 | Sari memilih teknisi yang tidak ada, lalu perkiraan pecahan. Wati membuka daftar teknisi | 422 UNKNOWN_TECHNICIAN, 422 INVALID_INPUT, 403. Tetap REPORTED | tiruan |
| TC-15 | REQ-01 | Rani mengirim 501 karakter, 9 karakter di antara spasi, PNG yang disebut JPEG, dan isian tanpa foto. Lalu 500 karakter, dan isian yang sama dengan spasi tepi. Joko memakai kunci yang sama | Empat kali 422 INVALID_INPUT, 201, 200 dengan laporan yang sama, 201 laporan Joko sendiri | tiruan |
| TC-16 | REQ-04 | Penolakan dengan alasan 2 karakter dan persetujuan dengan alasan. Setelah Rp750.000 disetujui, Sari mencoba 100000001 dan -1, lalu menyimpan Rp900.000. Wati menyetujui versi lama, Anton mencoba mulai, Wati menyetujui versi baru. Sari pindah ke Budi dengan Rp500.000 | 422 empat kali. PENDING lagi, 409 STALE_VERSION, 409 APPROVAL_REQUIRED, APPROVED, NOT_REQUIRED. Anton 404, Budi bisa mulai | tiruan |
| TC-17 | REQ-02 | Setiap perintah oleh peran yang salah dan tanpa sesi. Hadi, Budi dan Joko pada laporan di luar jangkauannya. Dua kesalahan sekaligus | 401, 403, 404. Yang dijawab adalah kesalahan pertama menurut Error mapping di DOMAIN.md | tiruan |
| TC-18 | REQ-05 | Setiap perintah pada status yang salah, dengan versi lama, dan setelah CONFIRMED | 409 INVALID_STATE atau STALE_VERSION. STALE_VERSION lebih dulu | tiruan |
| TC-19 | REQ-06 | Catatan 2 dan 501 karakter, catatan pada Sudah beres. Belum beres pada perbaikan yang sudah disetujui, lalu dikerjakan lagi | 422. Persetujuan dan catatan hasil lama tetap, reopen_note dikosongkan oleh Selesai | tiruan |
| TC-20 | REQ-02, REQ-07 | Lima laporan, yang dua terbaru CONFIRMED dan DECLINED. Sari membuka daftar. Lalu 51 laporan | Yang belum selesai lebih dulu, lalu id terbesar. 50 laporan dengan total 51 | tiruan. 51 laporan: tests/check.mjs |
| TC-21 | REQ-01 | Laporan dengan kunci dan isi yang sama tiba dua kali bersamaan | 201 dan 200, jumlah naik satu | tiruan satu per satu, service bersamaan |
| TC-22 | REQ-07 | 101 ditolak pemilik. Sari menutup dengan alasan di antara spasi tepi. Rani membuka daftar. Setelah itu setiap perintah dicoba | 200 DECLINED, approval tetap REJECTED, alasan tanpa spasi tepi. Rani membaca alasannya. 409 STALE_VERSION untuk versi lama, INVALID_STATE untuk perintah lain. Laporan tidak berubah lagi | tiruan, perjalanan |
| TC-23 | REQ-07 | Sari menutup sebelum pemilik memutuskan. Setelah ditolak: Rani, Wati, Anton dan penelepon tanpa sesi mencoba, lalu alasan 2 dan 501 karakter dan kosong, versi lama, laporan yang tidak ada. Sari memilih Budi dengan Rp400.000, lalu mencoba menutup | 409 INVALID_STATE. 403, 401, 422, 409 STALE_VERSION, 404. Setelah pilihan baru 409 INVALID_STATE | tiruan |

## TC-09 · Pemilik menyetujui saat pengelola mengganti perkiraan
- Seed and actors: 101 PENDING Rp750.000 version 2. Wati dan Sari sudah melihat version 2
- Actions in order: bersamaan, Wati menyetujui version 2 dan Sari menyimpan Rp900.000 pada version 2
- Expected response: satu 200, satu 409 STALE_VERSION, urutan mana pun
- Expected stored state: version 3. Rp750.000 dengan APPROVED, atau Rp900.000 dengan PENDING. Tidak pernah Rp900.000 dengan APPROVED
- Two at once: pada tiruan satu per satu. Pada service dua koneksi harus benar-benar bertumpuk, dan tes harus gagal kalau pemeriksaan version dilepas
- Evidence: tiruan, service. Dua koneksi yang bertumpuk dan salinan tanpa pemeriksaan version: api/test_server.py

## TC-24 · Tutup dan pilihan baru bersamaan
- Seed and actors: 101 REJECTED version 3. Sari di dua HP
- Actions in order: bersamaan, declineRepair version 3 dan assignTechnician version 3 dengan Budi dan Rp400.000
- Expected response: satu 200, satu 409 STALE_VERSION, urutan mana pun
- Expected stored state: version 4. DECLINED dengan alasan, atau ASSIGNED dengan Budi. Tidak pernah DECLINED dengan Budi
- Evidence: tiruan satu per satu, service bersamaan

## TC-13 · Jawaban hilang tidak membuat langkah ganda
- Seed and actors: 101 IN_PROGRESS version 4, Anton
- Actions in order: 1. Anton mengirim Selesai, server menyimpan, jawabannya hilang. 2. Anton membaca laporan. 3. Permintaan lama tiba sekali lagi
- Expected response: 1. tidak ada yang sampai. 2. DONE, version 5. 3. 409 STALE_VERSION
- Expected stored state: DONE, version 5, satu catatan
- Evidence: tiruan untuk langkah 1 dan 3. Jawaban hilang lewat klien: perjalanan TC-13. Layarnya: web/check/scenario.mjs, belum pernah di browser

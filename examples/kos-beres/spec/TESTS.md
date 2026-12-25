# Acceptance tests

Semua tes mulai dari benih di `provider-cases.json` dan orang buatan: Rani (kamar 12, Kos Melati), Joko (kamar 3, Kos Kenanga), pengelola Sari, pemilik Wati (Kos Melati) dan Hadi (Kos Kenanga), teknisi Anton dan Budi. Laporan 101 milik Rani. "Tiruan" berarti `spec/provider-cases.json` dijalankan pada `spec/mock.py`.

| ID | Requirement | Scenario | Expected response and stored state | Evidence |
|---|---|---|---|---|
| TC-01 | REQ-01 | 101 sudah ada. Rani mengirim keterangan 10 karakter dan satu foto | 201, laporan 102, REPORTED, NOT_REQUIRED, version 1, kamar 12 dari akunnya | tiruan |
| TC-02 | REQ-01 | Rani mengirim permintaan yang sama dua kali, lalu kunci yang sama dengan keterangan lain | 201, 200 dengan laporan yang sama, 409 KEY_REUSED. Jumlah laporan naik satu, dari 1 ke 2 | tiruan |
| TC-03 | REQ-01 | Rani mengirim 9 karakter, lalu kiriman 1.400.001 byte, lalu foto yang bukan gambar. Sari mencoba melapor | 422 INVALID_INPUT, 413 PHOTO_TOO_LARGE, 422 INVALID_INPUT, 403 FORBIDDEN. Jumlah laporan tetap 1 | tiruan. Batas tepat 1.000.000 dan 1.000.001 byte: pending, paket backend |
| TC-04 | REQ-03 | Laporan 101 REPORTED. Sari memilih Anton dengan Rp500.000, Anton mulai, Sari mencoba mengganti | 200 NOT_REQUIRED, 200 IN_PROGRESS, 409 INVALID_STATE | tiruan |
| TC-05 | REQ-04 | Sari memilih Anton dengan Rp500.001, Anton mencoba mulai | 200 PENDING, 409 APPROVAL_REQUIRED. Tetap ASSIGNED | tiruan |
| TC-06 | REQ-04 | 101 menunggu Rp750.000. Wati menyetujui version 2, mengulang hal yang sama, lalu Anton mulai | 200 APPROVED, 409 STALE_VERSION, 200 IN_PROGRESS | tiruan |
| TC-07 | REQ-04 | Wati menolak tanpa alasan, lalu dengan alasan. Anton mencoba mulai. Sari menurunkan ke Rp400.000 | 422, 200 REJECTED, 409 APPROVAL_REQUIRED, 200 NOT_REQUIRED dengan alasan dikosongkan | tiruan |
| TC-08 | REQ-04 | Sari, lalu Hadi, mencoba menyetujui 101 | 403 FORBIDDEN, 404 NOT_FOUND. Tetap PENDING | tiruan |
| TC-10 | REQ-05, REQ-06 | 101 siap. Budi mencoba mulai. Anton mulai dan selesai. Rani memastikan | 404, 200, 200 DONE dengan catatan, 200 CONFIRMED | tiruan |
| TC-11 | REQ-06 | 101 DONE. Rani bilang belum beres tanpa catatan, lalu dengan catatan. Sari mencoba menutup | 422, 200 ASSIGNED dengan reopen_note dan teknisi yang sama, 403 | tiruan |
| TC-12 | REQ-02 | 101 milik Rani diberikan ke Anton, 102 milik Joko. Semua orang membuka daftar. Joko membuka 101 dan fotonya. Penelepon tanpa sesi | Rani 1, Joko 1, Sari 2, Wati 1, Hadi 1, Anton 1, Budi 0. Joko 404 dua kali. 401 | tiruan |
| TC-14 | REQ-03 | Sari memilih teknisi yang tidak ada, lalu perkiraan pecahan. Wati membuka daftar teknisi | 422 UNKNOWN_TECHNICIAN, 422 INVALID_INPUT, 403. Tetap REPORTED | tiruan |

## TC-09 · Pemilik menyetujui saat pengelola mengganti perkiraan
- Seed and actors: 101 PENDING Rp750.000 version 2. Wati dan Sari sudah melihat version 2
- Actions in order: bersamaan, Wati menyetujui version 2 dan Sari menyimpan Rp900.000 pada version 2
- Expected response: satu 200, satu 409 STALE_VERSION, urutan mana pun
- Expected stored state: version 3. Rp750.000 dengan APPROVED, atau Rp900.000 dengan PENDING. Tidak pernah Rp900.000 dengan APPROVED
- Two at once: pada tiruan satu per satu. Pada service dua koneksi harus benar-benar bertumpuk, dan tes harus gagal kalau pemeriksaan version dilepas
- Evidence: tiruan. Service pending

## TC-13 · Jawaban hilang tidak membuat langkah ganda
- Seed and actors: 101 IN_PROGRESS version 4, Anton
- Actions in order: 1. Anton mengirim Selesai, server menyimpan, jawabannya hilang. 2. Anton membaca laporan. 3. Permintaan lama tiba sekali lagi
- Expected response: 1. tidak ada yang sampai. 2. DONE, version 5. 3. 409 STALE_VERSION
- Expected stored state: DONE, version 5, satu catatan
- Evidence: tiruan untuk langkah 1 dan 3. Layar saat jawaban hilang: prototipe, dan journeys pending sampai ada klien frontend

# Domain

Requirements, business rules and open decisions live in [PRD.md](PRD.md). Refer to their IDs here instead of repeating them.

## Role matrix

| Action | Record scope | Penghuni | Pengelola | Pemilik | Teknisi | Rule |
|---|---|---|---|---|---|---|
| listReports | semua | hanya miliknya | yes | hanya rumah kosnya | hanya yang diberikan kepadanya | BR-08 |
| getReport | semua | hanya miliknya | yes | hanya rumah kosnya | hanya yang diberikan kepadanya | BR-08 |
| getReportPhoto | semua | hanya miliknya | yes | hanya rumah kosnya | hanya yang diberikan kepadanya | BR-08 |
| listTechnicians | semua | no | yes | no | no | BR-03 |
| createReport | kamarnya sendiri | yes | no | no | no | BR-01, BR-02 |
| assignTechnician | semua | no | yes | no | no | BR-03 |
| decideCost | rumah kosnya | no | no | yes | no | BR-04, BR-05 |
| startRepair | yang diberikan kepadanya | no | no | no | yes | BR-06 |
| finishRepair | yang diberikan kepadanya | no | no | no | yes | BR-06 |
| confirmRepair | miliknya | yes | no | no | no | BR-07 |
| declineRepair | semua | no | yes | no | no | BR-10 |

Server mengenali orang dan perannya dari sesi masuk. Penelepon tak dikenal menerima 401 sebelum pemeriksaan lain. Kamar dan rumah kos penghuni diambil dari akunnya, tidak pernah dari isian.

## Entities

| Entity | Identity | Owner | Independent states | Invariant |
|---|---|---|---|---|
| Report | id, bilangan dari server | Penghuni yang melapor | work, approval | BR-04 menjaga mulai, BR-09 menjaga urutan |
| Photo | satu per laporan, memakai id laporan | Sama dengan laporan | none | Tidak berubah setelah dikirim, BR-01 |
| Person | id dari sistem akun | Di luar lingkup ini | none | Punya tepat satu peran |
| House | id dari sistem akun | Satu pemilik | none | Laporan mengikuti rumah kos pelapor |

## Entity relationships

```mermaid
erDiagram
  HOUSE ||--o{ REPORT : has
  PERSON ||--o{ REPORT : reports
  PERSON |o--o{ REPORT : repairs
  REPORT ||--|| PHOTO : shows
  REPORT {
    int id PK
    string house_id FK
    string reporter_id FK
    string technician_id FK
    string request_key
    int version
  }
  PHOTO {
    int report_id PK
    bytes data
  }
```

`house_id`, `reporter_id` dan `request_key` hanya ada di penyimpanan. Yang keluar lewat API adalah nama rumah kos, nama pelapor dan kamarnya.

## Data dictionary

| Entity.field | Type and unit | Allowed values | Empty means | Set by | Changes when | Source |
|---|---|---|---|---|---|---|
| Report.id | integer | 1 ke atas | never | server | never | contract |
| Report.house_name | string | nama rumah kos | never | server | never | contract |
| Report.room | string | nomor kamar | never | server | never | contract |
| Report.reporter_name | string, data pribadi | nama | never | server | never | contract, dibaca sesuai BR-08 |
| Report.description | string, bisa memuat data pribadi | 10 sampai 500 karakter setelah spasi tepi dibuang | never | client | never | BR-01 |
| Report.reported_at | timestamp dengan offset | saat server menyimpan | never | server | never | contract |
| Report.work | enum | REPORTED, ASSIGNED, IN_PROGRESS, DONE, CONFIRMED, DECLINED | never | server | perintah di Lifecycles | contract |
| Report.approval | enum | NOT_REQUIRED, PENDING, APPROVED, REJECTED | never | server | assignTechnician, decideCost | BR-04, BR-05 |
| Report.technician_id | string | id dari listTechnicians | null: belum dipilih | client | assignTechnician | BR-03 |
| Report.technician_name | string, data pribadi | nama | null: belum dipilih | server | assignTechnician | contract |
| Report.estimate | integer, IDR | 0 sampai 100000000. 0 berarti tanpa biaya | null: belum diperkirakan | client | assignTechnician | BR-04 |
| Report.approval_limit | integer, IDR | 500000 | never | server | saat OQ-01 diputuskan | BR-04 |
| Report.reject_reason | string | 3 sampai 500 karakter | null: tidak sedang ditolak | client | decideCost, dikosongkan oleh assignTechnician | BR-05 |
| Report.finish_note | string | 3 sampai 500 karakter | null: belum pernah selesai | client | finishRepair | BR-06 |
| Report.reopen_note | string | 3 sampai 500 karakter | null: tidak sedang dikembalikan | client | confirmRepair, dikosongkan oleh finishRepair | BR-07 |
| Report.decline_reason | string | 3 sampai 500 karakter | null: tidak ditutup tanpa perbaikan | client | declineRepair | BR-10 |
| Report.version | integer | 1 ke atas | never | server | naik satu pada setiap perintah yang berhasil | BR-09 |
| Photo.data | base64, bisa memuat isi kamar pribadi | JPEG atau PNG, 1 sampai 1000000 byte setelah dibuka | never | client | never | BR-01, dibaca sesuai BR-08 |
| request_key | string UUID, tidak dikeluarkan lagi | dibuat sekali untuk satu isian | never | client | never | BR-02 |

## Lifecycles

Pekerjaan:

```mermaid
stateDiagram-v2
  [*] --> REPORTED : createReport
  REPORTED --> ASSIGNED : assignTechnician
  ASSIGNED --> ASSIGNED : assignTechnician
  ASSIGNED --> IN_PROGRESS : startRepair
  IN_PROGRESS --> DONE : finishRepair
  DONE --> CONFIRMED : confirmRepair FIXED
  DONE --> ASSIGNED : confirmRepair NOT_FIXED
  ASSIGNED --> DECLINED : declineRepair setelah REJECTED
  CONFIRMED --> [*]
  DECLINED --> [*]
```

Persetujuan:

```mermaid
stateDiagram-v2
  [*] --> NOT_REQUIRED
  NOT_REQUIRED --> PENDING : assignTechnician di atas batas
  PENDING --> APPROVED : decideCost APPROVE
  PENDING --> REJECTED : decideCost REJECT
  PENDING --> NOT_REQUIRED : assignTechnician sampai batas
  APPROVED --> PENDING : assignTechnician di atas batas
  APPROVED --> NOT_REQUIRED : assignTechnician sampai batas
  REJECTED --> PENDING : assignTechnician di atas batas
  REJECTED --> NOT_REQUIRED : assignTechnician sampai batas
```

| Command | Actor | From | Guard | To | Failure | Retry behavior |
|---|---|---|---|---|---|---|
| createReport | Penghuni | none | BR-01, kunci belum dipakai | REPORTED, NOT_REQUIRED | INVALID_INPUT, PHOTO_TOO_LARGE, KEY_REUSED | Kunci dan isi sama: 200 dengan laporan yang sudah ada |
| assignTechnician | Pengelola | REPORTED atau ASSIGNED, approval apa pun | Teknisi ada, versi terbaru | ASSIGNED, PENDING kalau di atas batas, kalau tidak NOT_REQUIRED | UNKNOWN_TECHNICIAN, STALE_VERSION, INVALID_STATE | STALE_VERSION |
| decideCost | Pemilik | ASSIGNED, PENDING | Versi terbaru, alasan saat menolak | ASSIGNED, APPROVED atau REJECTED | STALE_VERSION, INVALID_STATE | STALE_VERSION |
| startRepair | Teknisi | ASSIGNED, NOT_REQUIRED atau APPROVED | Versi terbaru | IN_PROGRESS, approval tetap | STALE_VERSION, INVALID_STATE, APPROVAL_REQUIRED | STALE_VERSION |
| finishRepair | Teknisi | IN_PROGRESS | Versi terbaru | DONE, approval tetap | STALE_VERSION, INVALID_STATE | STALE_VERSION |
| confirmRepair | Penghuni | DONE | Versi terbaru, catatan saat belum beres | CONFIRMED atau ASSIGNED, approval tetap | STALE_VERSION, INVALID_STATE | STALE_VERSION |
| declineRepair | Pengelola | ASSIGNED, REJECTED | Versi terbaru, alasan | DECLINED, approval tetap REJECTED | STALE_VERSION, INVALID_STATE | STALE_VERSION |

| work \ approval | NOT_REQUIRED | PENDING | APPROVED | REJECTED |
|---|---|---|---|---|
| REPORTED | createReport | never | never | never |
| ASSIGNED | assignTechnician, confirmRepair | assignTechnician | decideCost, confirmRepair | decideCost |
| IN_PROGRESS | startRepair | never | startRepair | never |
| DONE | finishRepair | never | finishRepair | never |
| CONFIRMED | confirmRepair | never | confirmRepair | never |
| DECLINED | never | never | never | declineRepair |

**Forbidden** — Pengelola menyetujui biaya atas nama pemilik. Teknisi mulai selagi PENDING atau REJECTED. Siapa pun selain pelapor menyatakan sudah beres. Menutup tanpa perbaikan selama pemilik belum menolak. Mengganti teknisi atau perkiraan setelah IN_PROGRESS (OQ-03). Membuka lagi laporan CONFIRMED atau DECLINED. Persetujuan tidak pernah memulai pekerjaan dengan sendirinya.

## Error mapping

| Order | Command | Failure | Condition | Status and code | What the user sees | Safe next step |
|---|---|---|---|---|---|---|
| 1 | all | Tidak dikenal | Tidak ada sesi yang sah | 401 UNAUTHENTICATED | *Kamu perlu masuk dulu* | Masuk, lalu buka laporan lagi |
| 2 | semua kecuali listReports, getReport, getReportPhoto | Peran salah | Peran tidak boleh menjalankan perintah ini | 403 FORBIDDEN | *Bukan bagianmu* | Minta peran yang disebut di layar |
| 3 | createReport | Foto terlalu besar | Foto lebih dari 1000000 byte setelah base64 dibuka, atau seluruh kiriman lebih dari 1400000 byte | 413 PHOTO_TOO_LARGE | *Fotonya terlalu besar* | Pilih foto lain, keterangan tetap ada |
| 4 | every write | Isian salah | Field kurang, tipe atau panjang salah, foto bukan JPEG atau PNG | 422 INVALID_INPUT | *Periksa isian yang ditandai* | Perbaiki, lalu kirim lagi |
| 5 | createReport | Kunci terpakai | Kunci sama milik penghuni itu dengan isi berbeda | 409 KEY_REUSED | *Laporan ini sudah dikirim dengan isi lain* | Buka laporan yang sudah ada, atau mulai laporan baru |
| 6 | semua yang menyebut laporan | Tidak ada | Laporan tidak ada atau di luar BR-08 | 404 NOT_FOUND | *Laporan ini tidak ada di daftarmu* | Kembali ke daftar |
| 7 | assignTechnician, decideCost, startRepair, finishRepair, confirmRepair, declineRepair | Versi lama | version berbeda dari yang tersimpan | 409 STALE_VERSION | *Laporan ini baru saja berubah* | Muat ulang, lihat perubahan, putuskan lagi |
| 8 | assignTechnician, decideCost, startRepair, finishRepair, confirmRepair, declineRepair | Belum atau sudah lewat | work, atau approval untuk decideCost dan declineRepair, tidak cocok | 409 INVALID_STATE | *Langkah ini tidak bisa dilakukan sekarang* | Muat ulang |
| 9 | startRepair | Belum disetujui | approval PENDING atau REJECTED | 409 APPROVAL_REQUIRED | *Tunggu persetujuan pemilik kos* | Tunggu, atau tanya pengelola |
| 10 | assignTechnician | Teknisi tidak ada | technician_id tidak ada di listTechnicians | 422 UNKNOWN_TECHNICIAN | *Teknisi ini tidak ada lagi* | Muat ulang daftar teknisi |
| – | every write | No response | Timeout atau koneksi putus | None, stored state unknown | *Belum ada jawaban dari server* | createReport: kirim lagi dengan kunci yang sama. Lainnya: baca laporan dulu. Kalau version sudah naik, jangan ulangi |

Semua penolakan tidak mengubah data yang tersimpan.

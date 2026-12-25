// Invented records for tests and the study. "Contoh" is Indonesian for "sample".
const CLINIC_FIXTURE = {
  clinic: "Contoh Clinic, Makassar",
  time_zone: "Asia/Makassar",
  now: "2026-12-25T10:00:00+08:00",
  day: "2026-12-28",
  visitors: [
    { id: "v-ayu", name: "Ayu Contoh" },
    { id: "v-bima", name: "Bima Contoh" },
    { id: "v-citra", name: "Citra Contoh" },
    { id: "v-damar", name: "Damar Contoh" },
    { id: "v-eka", name: "Eka Contoh" },
  ],
  slots: [
    { id: "A-0700", room: "Room A", starts_at: "2026-12-28T07:00:00+08:00", ends_at: "2026-12-28T07:30:00+08:00", capacity: 1 },
    { id: "A-0900", room: "Room A", starts_at: "2026-12-28T09:00:00+08:00", ends_at: "2026-12-28T09:30:00+08:00", capacity: 2 },
    { id: "A-0930", room: "Room A", starts_at: "2026-12-28T09:30:00+08:00", ends_at: "2026-12-28T10:00:00+08:00", capacity: 2 },
    { id: "B-0945", room: "Room B", starts_at: "2026-12-28T09:45:00+08:00", ends_at: "2026-12-28T10:15:00+08:00", capacity: 1 },
    { id: "A-1000", room: "Room A", starts_at: "2026-12-28T10:00:00+08:00", ends_at: "2026-12-28T10:30:00+08:00", capacity: 2 },
    { id: "A-1030", room: "Room A", starts_at: "2026-12-28T10:30:00+08:00", ends_at: "2026-12-28T11:00:00+08:00", capacity: 0 },
  ],
  bookings: [
    { id: "bk-101", slot_id: "A-0900", visitor_id: "v-citra", status: "BOOKED", cancelled_at: null },
    { id: "bk-102", slot_id: "A-0900", visitor_id: "v-damar", status: "BOOKED", cancelled_at: null },
    { id: "bk-103", slot_id: "A-0930", visitor_id: "v-eka", status: "BOOKED", cancelled_at: null },
  ],
};

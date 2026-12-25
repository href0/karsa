// Pengganti masuk sampai OQ-10 diputuskan. Kontrak tidak punya operasi untuk menanyakan siapa yang masuk, jadi peran dan kamar ditulis di sini.
// Hanya untuk tampilan. Server tetap yang memutuskan siapa boleh apa.
export const PEOPLE = {
  rani: { name: "Rani", role: "tenant", place: "Kamar 12, Kos Melati" },
  joko: { name: "Joko", role: "tenant", place: "Kamar 3, Kos Kenanga" },
  sari: { name: "Sari", role: "manager" },
  wati: { name: "Wati", role: "owner", place: "Kos Melati" },
  hadi: { name: "Hadi", role: "owner", place: "Kos Kenanga" },
  anton: { name: "Anton", role: "technician" },
  budi: { name: "Budi", role: "technician" },
};
export const ROLES = { tenant: "Penghuni", manager: "Pengelola", owner: "Pemilik", technician: "Teknisi" };

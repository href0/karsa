/* Semantic tokens: [light, dark, role, contrast pair]. Colors come from a two-sided tarpaulin, blue outside and orange inside. */
const TOK = {
  "surface.brand": ["#0F56B3", "#0B3D80", "Kepala layar dan bidang merek", "text.on-brand"],
  "text.on-brand": ["#FFFFFF", "#FFFFFF", "Teks di atas bidang merek", "surface.brand"],
  "action.primary": ["#0F56B3", "#86B6FF", "Aksi utama, alat sedang dibawa", "action.on"],
  "action.on": ["#FFFFFF", "#071F3D", "Teks di atas aksi utama", "action.primary"],
  "accent.now": ["#F47B20", "#FF9447", "Hari ini, tanggal terpilih, terlambat, tiket", "accent.on"],
  "accent.on": ["#23130A", "#23130A", "Teks di atas aksen", "accent.now"],
  "surface.page": ["#FFFFFF", "#13181E", "Latar halaman", "text.default"],
  "surface.sunken": ["#F3F3F1", "#1C232B", "Panel samping dan kolom isian", "text.muted"],
  "text.default": ["#17212B", "#EDF0F3", "Teks utama", "surface.page"],
  "text.muted": ["#56606A", "#AAB4BE", "Keterangan", "surface.sunken"],
  "border.default": ["#D8DAD7", "#38424D", "Garis pemisah", ""],
  "status.booked.bg": ["#DCE8FA", "#17355F", "Latar status dipesan", "status.booked.fg"],
  "status.booked.fg": ["#0C408A", "#BBD5FF", "Teks status dipesan", "status.booked.bg"],
  "status.late.bg": ["#FFE0CC", "#4C2510", "Latar terlambat dan sisa 1", "status.late.fg"],
  "status.late.fg": ["#8A3303", "#FFC29C", "Teks terlambat dan sisa 1", "status.late.bg"],
  "status.back.bg": ["#E6E8E4", "#2C343C", "Latar sudah kembali", "status.back.fg"],
  "status.back.fg": ["#46515B", "#C0C8D0", "Teks sudah kembali", "status.back.bg"],
  "status.danger.bg": ["#FBE3E0", "#4B1E1B", "Latar pesan ditolak", "status.danger.fg"],
  "status.danger.fg": ["#9E2018", "#FFB9B1", "Teks pesan ditolak", "status.danger.bg"],
  "focus.ring": ["#17212B", "#FFFFFF", "Cincin fokus papan tik", "surface.page"],
};
const DIM = {
  "radius.control": [8, 0, 24, "Sudut tombol dan isian"],
  "radius.card": [14, 0, 28, "Sudut panel dan kartu"],
  "space.control": [16, 8, 28, "Jarak samping tombol"],
  "size.row": [37, 30, 40, "Tinggi baris papan sewa"],
};
const cssName = (t) => "--" + t.replace(/\./g, "-");
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s);

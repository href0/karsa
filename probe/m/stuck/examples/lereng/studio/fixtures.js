/* Starting state per screen, produced by running the mock instead of retyping values. */
const span = (db) => { const s = monday(db.today); return `?from=${iso(s)}&to=${iso(s + 13)}`; };
const listing = (db, role = "petugas") => api(db, get(role, "/bookings" + span(db))).body.bookings;
const stock = (db, role, from, to) => Object.fromEntries(api(db, get(role, `/availability?from=${from}&to=${to}`)).body.gear.map((g) => [g.gear, g.available]));
const asItems = (list) => Object.fromEntries(list.map((i) => [i.gear, i.qty]));
const toItems = (items) => GEAR.filter((g) => items[g.id]).map((g) => ({ gear: g.id, qty: items[g.id] }));

const counter = (db, more) => ({ role: "petugas", tab: "papan", today: db.today, list: listing(db), sel: "", draft: null, avail: {}, ticks: {}, pay: "", dmg: "", q: "", busy: "", err: null, note: null, ...more });
const phone = (db, more) => ({ step: "pilih", today: db.today, from: LARAS.from, to: LARAS.to, items: asItems(LARAS.items), avail: stock(db, "penyewa", LARAS.from, LARAS.to), name: LARAS.renter, busy: "", err: null, alt: null, booking: null, ...more });
const draftOf = (o) => ({ renter: o.renter, from: o.from, to: o.to, items: asItems(o.items) });
function shiftDates(db, r) {
  for (let k = 1; k <= 7; k++) {
    const from = iso(day(r.from) + k), to = iso(day(r.to) + k), av = stock(db, "penyewa", from, to);
    if (GEAR.every((g) => (r.items[g.id] || 0) <= av[g.id])) return { from, to };
  }
  return null;
}
const world = (dev, db, c, r) => ({ dev, db, c: counter(db, c), r: phone(db, r), mine: r?.booking?.code || "" });

const FX = {
  "SCR-06": () => world("r", seed()),
  "SCR-07": () => world("r", seed(), {}, { step: "rincian" }),
  "SCR-08": () => { const db = seed(), r0 = phone(db); api(db, post("petugas", "/bookings", GALIH)); const x = api(db, post("penyewa", "/bookings", LARAS)); return world("r", db, {}, { step: "bentrok", err: x.body, alt: shiftDates(db, r0) }); },
  "SCR-09": () => { const db = seed(), x = api(db, post("penyewa", "/bookings", LARAS)); return world("r", db, {}, { step: "tiket", booking: x.body }); },
  "SCR-01": () => world("c", seed()),
  "SCR-02": () => { const db = seed(); return world("c", db, { draft: draftOf(GALIH), avail: stock(db, "petugas", GALIH.from, GALIH.to) }); },
  "SCR-03": () => world("c", seed(), { tab: "serah", sel: "L-0402", ticks: { "T4-1": 1, "CR-1": 1, "CR-2": 1 } }),
  "SCR-04": () => { const db = seed(); api(db, post("petugas", "/bookings/L-0398/return", {})); return world("c", db, { tab: "kembali", sel: "L-0398", dmg: "50000" }); },
  "SCR-05": () => { const db = seed(); api(db, post("petugas", "/bookings/L-0398/return", {})); const x = api(db, post("petugas", "/bookings/L-0398/settlement", { damage_fee: 150000 })); return world("c", db, { tab: "kembali", sel: "L-0398", dmg: "150000", err: x.body }); },
};

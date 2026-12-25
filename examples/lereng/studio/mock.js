/* In-page mock. Works on a plain `db` object without network or storage. Roles are simulated. */
const day = (s) => Date.parse(s + "T00:00:00Z") / 864e5;
const iso = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
const isDay = (s) => typeof s === "string" && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(day(s)) && iso(day(s)) === s;
const copy = (o) => JSON.parse(JSON.stringify(o));
const perNight = (units) => units.reduce((sum, u) => sum + gearOf(u).rate, 0);

function makeBooking(code, renter, units, from, to, goods = "BOOKED", deposit = "NONE") {
  const nights = day(to) - day(from);
  return {
    code, renter, from, to, nights, units, goods, deposit,
    rent: perNight(units) * nights, deposit_amount: DEPOSIT,
    returned_on: goods === "RETURNED" ? to : null,
    late_days: 0, late_fee: 0, damage_fee: 0,
    refund: deposit === "SETTLED" ? DEPOSIT : null, outstanding: 0,
  };
}
const seed = () => ({ today: TODAY, seq: 408, keys: {}, bookings: SEED.map((row) => makeBooking(...row)) });

const isLate = (b, today) => b.goods === "OUT" && day(today) > day(b.to);
const lastDay = (b, today) => (b.goods === "RETURNED" ? day(b.returned_on) : isLate(b, today) ? Infinity : day(b.to));
const isBusy = (db, unit, from, to) =>
  db.bookings.some((b) => b.units.includes(unit) && day(b.from) <= day(to) && day(from) <= lastDay(b, db.today));
const freeUnits = (db, gear, from, to) => UNITS.filter((u) => u.startsWith(gear) && !isBusy(db, u, from, to));

const STAFF = ["petugas", "pemilik"], ALL = ["penyewa", ...STAFF];
const ALLOW = { getAvailability: ALL, listBookings: STAFF, createBooking: ALL, recordPayment: STAFF, handOver: STAFF, returnGear: STAFF, settleDeposit: STAFF };
const VERB = { payment: "recordPayment", handover: "handOver", return: "returnGear", settlement: "settleDeposit" };

function route(method, path) {
  const [p, qs = ""] = path.split("?"), query = Object.fromEntries(new URLSearchParams(qs));
  if (method === "GET" && p === "/availability") return { op: "getAvailability", query };
  if (p === "/bookings") return { op: { GET: "listBookings", POST: "createBooking" }[method], query };
  const m = p.match(/^\/bookings\/([^/]+)\/(payment|handover|return|settlement)$/);
  return m && method === "POST" ? { op: VERB[m[2]], code: m[1], query } : {};
}

/* Check order: route, role, body shape, idempotency key, then booking state. */
function api(db, { role, method, path, body, key }) {
  const { op, code, query } = route(method, path);
  const no = (status, name, more) => ({ status, op, body: { code: name, ...more } });
  if (!op) return no(404, "NOT_FOUND");
  if (!ALLOW[op].includes(role)) return no(403, "FORBIDDEN");

  if (method === "GET") {
    const { from, to } = query;
    if (!isDay(from) || !isDay(to) || day(to) < day(from)) return no(422, "INVALID_DATES");
    if (op === "getAvailability")
      return { status: 200, op, body: { from, to, gear: GEAR.map((g) => ({ gear: g.id, rate: g.rate, available: freeUnits(db, g.id, from, to).length })) } };
    const list = db.bookings.filter((b) => day(b.from) <= day(to) && lastDay(b, db.today) >= day(from));
    return { status: 200, op, body: { today: db.today, bookings: copy(list) } };
  }

  if (!key || !body || typeof body !== "object" || Array.isArray(body)) return no(400, "INVALID_REQUEST");
  const print = JSON.stringify([role, path, body]), seen = db.keys[key];
  if (seen) return seen.print === print ? copy(seen.res) : no(409, "IDEMPOTENCY_CONFLICT");
  const res = command(db, op, role, code, body, no);
  if (res.status < 300) db.keys[key] = { print, res: copy(res) };
  return copy(res);
}

function command(db, op, role, code, body, no) {
  if (op === "createBooking") {
    const { renter, from, to, items } = body;
    const shape = typeof renter === "string" && renter.trim() && renter.length <= 80 && Array.isArray(items) && items.length &&
      items.every((i) => G[i.gear] && Number.isInteger(i.qty) && i.qty > 0) && new Set(items.map((i) => i.gear)).size === items.length;
    if (!shape) return no(400, "INVALID_REQUEST");
    if (!isDay(from) || !isDay(to) || day(from) < day(db.today) || day(to) <= day(from) || day(to) - day(from) > 14) return no(422, "INVALID_DATES");
    const units = [], short = [];
    for (const i of items) {
      const free = freeUnits(db, i.gear, from, to);
      if (free.length < i.qty) short.push({ gear: i.gear, requested: i.qty, available: free.length });
      units.push(...free.slice(0, i.qty));
    }
    if (short.length) return no(409, "UNIT_UNAVAILABLE", { short });
    const b = makeBooking("L-0" + db.seq++, renter.trim(), units, from, to);
    db.bookings.push(b);
    return { status: 201, op, body: b };
  }

  const b = db.bookings.find((x) => x.code === code);
  if (op === "settleDeposit") {
    const fee = body.damage_fee;
    if (!Number.isInteger(fee) || fee < 0 || fee > 1e7) return no(422, "INVALID_AMOUNT");
    if (role === "petugas" && fee > LIMIT) return no(403, "OWNER_APPROVAL_REQUIRED", { limit: LIMIT });
  }
  if (!b) return no(404, "NOT_FOUND");

  if (op === "recordPayment") {
    if (b.deposit !== "NONE" || b.goods !== "BOOKED") return no(409, "INVALID_STATE");
    const due = b.rent + DEPOSIT;
    if (body.method !== "CASH" || !Number.isInteger(body.received) || body.received < due || body.received > 1e8) return no(422, "INVALID_AMOUNT", { due });
    b.deposit = "HELD";
  }
  if (op === "handOver") {
    if (b.goods !== "BOOKED") return no(409, "INVALID_STATE");
    if (b.deposit !== "HELD") return no(409, "DEPOSIT_REQUIRED");
    if (day(db.today) < day(b.from)) return no(409, "TOO_EARLY");
    const ticked = Array.isArray(body.units) ? body.units : [];
    if (!b.units.every((u) => ticked.includes(u))) return no(422, "CHECKLIST_INCOMPLETE");
    b.goods = "OUT";
  }
  if (op === "returnGear") {
    if (b.goods !== "OUT") return no(409, "INVALID_STATE");
    b.late_days = Math.max(0, day(db.today) - day(b.to));
    b.late_fee = b.late_days * perNight(b.units);
    b.goods = "RETURNED";
    b.returned_on = db.today;
  }
  if (op === "settleDeposit") {
    if (b.goods !== "RETURNED" || b.deposit !== "HELD") return no(409, "INVALID_STATE");
    const cut = b.late_fee + body.damage_fee;
    Object.assign(b, { damage_fee: body.damage_fee, refund: Math.max(0, DEPOSIT - cut), outstanding: Math.max(0, cut - DEPOSIT), deposit: "SETTLED" });
  }
  return { status: 200, op, body: b };
}

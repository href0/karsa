// Run the clinic acceptance tests without a browser: node examples/clinic-booking/check.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const load = new Function(["fixtures.js", "mock.js", "client.js"].map(read).join("\n") + "\nreturn { CLINIC_FIXTURE, createClinic, nearestOpen, clock, longDay, MESSAGES };");
const { CLINIC_FIXTURE: seed, createClinic, nearestOpen, clock, longDay, MESSAGES } = load();

const ayu = { role: "visitor", visitor_id: "v-ayu" };
const bima = { role: "visitor", visitor_id: "v-bima" };
const citra = { role: "visitor", visitor_id: "v-citra" };
const eka = { role: "visitor", visitor_id: "v-eka" };
const desk = { role: "receptionist" };
const manager = { role: "manager" };
const day = { date: seed.day };
const monday = (time) => `2026-12-28T${time}+08:00`;

const log = [];
// A fresh clinic. Every call checks the status, the code and that a refusal stores nothing.
function open(now = seed.now) {
  const clinic = createClinic(seed);
  clinic.setNow(now);
  const call = (actor, operation, input, status, code) => {
    const before = clinic.snapshot();
    const answer = clinic.send(actor, operation, input);
    assert.equal(answer.status, status, `${operation} ${JSON.stringify(input)} answered ${JSON.stringify(answer)}`);
    if (status >= 400) {
      assert.deepEqual(answer.body, { code });
      assert.equal(clinic.snapshot(), before, `${code} changed stored data`);
    }
    log.push({ operation, input, status, body: answer.body });
    return answer.body;
  };
  const slot = (id) => call(desk, "listSlots", day, 200).slots.find((s) => s.id === id);
  const booked = (id) => call(desk, "listBookings", day, 200).bookings.filter((b) => b.slot_id === id);
  return { call, slot, booked, setNow: clinic.setNow };
}

const tests = {
  "TC-01": () => {
    const { call } = open();
    const { slots, time_zone } = call(ayu, "listSlots", day, 200);
    assert.equal(time_zone, "Asia/Makassar");
    assert.deepEqual(slots.map((s) => [s.id, s.free, s.state]), [
      ["A-0700", 1, "OPEN"], ["A-0900", 0, "FULL"], ["A-0930", 1, "OPEN"], ["B-0945", 1, "OPEN"], ["A-1000", 2, "OPEN"], ["A-1030", 0, "CLOSED"],
    ]);
    // 07:00 on Monday in Makassar is still Sunday in UTC. It belongs to Monday.
    assert.equal(new Date(slots[0].starts_at).toISOString(), "2026-12-27T23:00:00.000Z");
    assert.deepEqual(call(ayu, "listSlots", { date: "2026-12-27" }, 200).slots, []);
    assert.equal(clock(slots[2].starts_at, "Asia/Makassar"), "09:30");
    assert.equal(clock(slots[2].starts_at, "Asia/Jakarta"), "08:30");
    assert.match(longDay(slots[0].starts_at, time_zone), /^Monday,? 28 December 2026$/);
  },
  "TC-02": () => {
    const { call, slot, booked } = open();
    assert.equal(call(ayu, "createBooking", { slot_id: "A-0930" }, 201).visitor_id, "v-ayu");
    assert.deepEqual([slot("A-0930").free, slot("A-0930").state], [0, "FULL"]);
    assert.deepEqual(booked("A-0930").map((b) => b.visitor_id), ["v-eka", "v-ayu"]);
    call(desk, "createBooking", { slot_id: "A-1000", visitor_id: "v-bima" }, 201);
    assert.equal(slot("A-1000").free, 1);
  },
  "TC-03": () => {
    // Both orders, so the result depends on arrival and not on the person.
    for (const [first, second] of [[ayu, bima], [bima, ayu]]) {
      const { call, slot, booked } = open();
      for (const actor of [first, second]) assert.equal(call(actor, "listSlots", day, 200).slots.find((s) => s.id === "A-0930").free, 1);
      call(first, "createBooking", { slot_id: "A-0930" }, 201);
      call(second, "createBooking", { slot_id: "A-0930" }, 409, "SLOT_FULL");
      assert.deepEqual(booked("A-0930").map((b) => b.visitor_id), ["v-eka", first.visitor_id]);
      assert.deepEqual(call(second, "listBookings", day, 200).bookings, []);
      const { slots } = call(second, "listSlots", day, 200);
      const options = nearestOpen(slots, slots.find((s) => s.id === "A-0930"), []);
      assert.deepEqual(options.map((s) => s.id), ["B-0945", "A-1000", "A-0700"]);
      assert.equal(call(second, "createBooking", { slot_id: options[0].id }, 201).visitor_id, second.visitor_id);
      assert.deepEqual([slot("B-0945").state, booked("B-0945").length], ["FULL", 1]);
    }
    const { slots } = open().call(ayu, "listSlots", day, 200);
    assert.deepEqual(nearestOpen(slots, slots.find((s) => s.id === "B-0945"), [], 2).map((s) => s.id), ["A-0930", "A-1000"]);

    // Bima already holds 10:00 to 10:30 and loses 09:30. 09:45 to 10:15 is open but would overlap.
    const { call } = open();
    call(bima, "createBooking", { slot_id: "A-1000" }, 201);
    call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
    call(bima, "createBooking", { slot_id: "A-0930" }, 409, "SLOT_FULL");
    const list = call(bima, "listSlots", day, 200).slots;
    const own = call(bima, "listBookings", day, 200).bookings;
    const offered = nearestOpen(list, list.find((s) => s.id === "A-0930"), own);
    assert.deepEqual(offered.map((s) => s.id), ["A-0700"]);
    call(bima, "createBooking", { slot_id: "B-0945" }, 409, "ALREADY_BOOKED");
    call(bima, "createBooking", { slot_id: offered[0].id }, 201);
  },
  "TC-04": () => {
    // The answer to the first request is lost and the same request is sent again. Or the first
    // request is late: the list is still empty, the repeat is stored and the late one is refused.
    const { call, booked } = open();
    assert.deepEqual(call(ayu, "listBookings", day, 200).bookings, []);
    call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
    call(ayu, "createBooking", { slot_id: "A-0930" }, 409, "ALREADY_BOOKED");
    assert.deepEqual(call(ayu, "listBookings", day, 200).bookings.map((b) => b.slot_id), ["A-0930"]);
    assert.equal(booked("A-0930").length, 2);
  },
  "TC-05": () => {
    const { call } = open();
    call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
    call(ayu, "createBooking", { slot_id: "B-0945" }, 409, "ALREADY_BOOKED");
    call(ayu, "createBooking", { slot_id: "A-1000" }, 201);
    const other = open();
    other.call(ayu, "createBooking", { slot_id: "A-1000" }, 201);
    other.call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
  },
  "TC-06": () => {
    const cancel = { booking_id: "bk-103" };
    const { call, slot, setNow } = open(monday("07:30:00"));
    const done = call(eka, "cancelBooking", cancel, 200);
    assert.deepEqual([done.status, done.cancelled_at], ["CANCELLED", monday("07:30:00")]);
    assert.equal(slot("A-0930").free, 2);
    setNow(monday("07:30:01"));
    assert.deepEqual(call(eka, "cancelBooking", cancel, 200), done);
    call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
    call(bima, "createBooking", { slot_id: "A-0930" }, 201);

    const again = open();
    again.call(eka, "cancelBooking", cancel, 200);
    again.call(eka, "createBooking", { slot_id: "A-0930" }, 201);
    open(monday("07:30:01")).call(eka, "cancelBooking", cancel, 409, "CANCEL_TOO_LATE");
    open(monday("09:29:59")).call(desk, "cancelBooking", cancel, 200);
    open(monday("09:30:00")).call(desk, "cancelBooking", cancel, 409, "CANCEL_TOO_LATE");
  },
  "TC-07": () => {
    open(monday("09:29:59")).call(ayu, "createBooking", { slot_id: "A-0930" }, 201);
    const { call, slot } = open(monday("09:30:00"));
    call(ayu, "createBooking", { slot_id: "A-0930" }, 409, "SLOT_CLOSED");
    assert.equal(slot("A-0930").state, "CLOSED");
    call(ayu, "createBooking", { slot_id: "A-1030" }, 409, "SLOT_CLOSED");
  },
  "TC-08": () => {
    const { call } = open();
    for (const [operation, input] of [["listSlots", day], ["listBookings", day], ["createBooking", { slot_id: "A-0930" }], ["cancelBooking", { booking_id: "bk-101" }], ["changeCapacity", { slot_id: "A-0930", capacity: 3 }]])
      call(null, operation, input, 401, "UNAUTHENTICATED");
    assert.deepEqual(call(citra, "listBookings", day, 200).bookings.map((b) => b.id), ["bk-101"]);
    assert.equal(call(desk, "listBookings", day, 200).bookings.length, 3);
    call(ayu, "cancelBooking", { booking_id: "bk-101" }, 404, "NOT_FOUND");
    call(ayu, "cancelBooking", { booking_id: "bk-999" }, 404, "NOT_FOUND");
    call(ayu, "changeCapacity", { slot_id: "A-0930", capacity: 3 }, 403, "FORBIDDEN");
    call(desk, "changeCapacity", { slot_id: "A-0930", capacity: 3 }, 403, "FORBIDDEN");
    assert(!JSON.stringify(call(ayu, "listSlots", day, 200)).includes("Contoh"));
  },
  "TC-09": () => {
    const { call, slot } = open();
    call(manager, "changeCapacity", { slot_id: "A-0900", capacity: 1 }, 409, "CAPACITY_BELOW_BOOKED");
    call(manager, "changeCapacity", { slot_id: "A-0900", capacity: 2 }, 200);
    assert.deepEqual([slot("A-0900").capacity, slot("A-0900").state], [2, "FULL"]);
    assert.equal(call(manager, "changeCapacity", { slot_id: "A-0900", capacity: 3 }, 200).state, "OPEN");
    assert.equal(call(manager, "changeCapacity", { slot_id: "B-0945", capacity: 0 }, 200).state, "CLOSED");
    call(manager, "changeCapacity", { slot_id: "B-0945", capacity: 11 }, 400, "INVALID_REQUEST");
    call(manager, "changeCapacity", { slot_id: "X-0000", capacity: 1 }, 404, "NOT_FOUND");
    open(monday("09:45:00")).call(manager, "changeCapacity", { slot_id: "B-0945", capacity: 2 }, 409, "SLOT_CLOSED");
  },
  "TC-10": () => {
    const { call } = open();
    call(ayu, "createBooking", { slot_id: "A-0930", reason: "free text" }, 400, "INVALID_REQUEST");
    call(ayu, "createBooking", { slot_id: "A-0930", visitor_id: "v-bima" }, 400, "INVALID_REQUEST");
    call(desk, "createBooking", { slot_id: "A-0930" }, 400, "INVALID_REQUEST");
    call(desk, "createBooking", { slot_id: "A-0930", visitor_id: "v-nobody" }, 404, "NOT_FOUND");
    call(ayu, "listSlots", { date: "2026-02-30" }, 400, "INVALID_REQUEST");
    call(ayu, "listBookings", { date: "28-12-2026" }, 400, "INVALID_REQUEST");
    call(ayu, "cancelBooking", { booking_id: "x".repeat(41) }, 400, "INVALID_REQUEST");
  },
};
for (const [id, run] of Object.entries(tests)) {
  try { run(); } catch (error) { console.error(`${id} failed`); throw error; }
}

// The contract documents every answer the tests saw, and its examples are such answers.
const contract = read("openapi.yaml");
const documented = {};
let examples = 0;
for (const block of contract.split("components:")[0].split("operationId: ").slice(1)) {
  const operation = block.match(/^\w+/)[0];
  const answers = (documented[operation] = {});
  let status = "request";
  for (const line of block.split("\n")) {
    status = line.match(/^ +'(\d{3})':/)?.[1] ?? status;
    const example = line.match(/(?:example|value): (\{.*\})$/)?.[1];
    if (!example) continue;
    examples += 1;
    const body = JSON.parse(example);
    (answers[status] ??= []).push(body);
    const seen = log.filter((x) => x.operation === operation && (status === "request" || x.status === Number(status)));
    const matches = (x) => { try { status === "request" ? Object.entries(body).forEach(([key, value]) => assert.equal(x.input[key], value)) : assert.deepEqual(x.body, body); return true; } catch { return false; } };
    assert(seen.some(matches), `${operation} ${status}: no test produced the example ${example}`);
  }
}
for (const { operation, status, body } of log) {
  assert(documented[operation]?.[status], `${operation} does not document ${status}`);
  if (body.code) assert(documented[operation][status].some((x) => x.code === body.code), `${operation} ${status} does not document ${body.code}`);
}
const codes = new Set(log.map((x) => x.body.code).filter(Boolean));
for (const code of codes) assert(MESSAGES[code], `${code} has no message`);

// Every ID in the trace table exists in its home file, and none is missing there.
const ids = (text, pattern) => [...new Set(text.match(pattern) ?? [])].sort();
const trace = read("TRACEABILITY.md");
const homes = { "REQ-\\d+": "PRD.md", "BR-\\d+": "PRD.md", "SCR-\\d+": "DESIGN.md", "TC-\\d+": "TESTS.md" };
for (const [tag, home] of Object.entries(homes)) assert.deepEqual(ids(trace, new RegExp(tag, "g")), ids(read(home), new RegExp(tag, "g")), `${tag} differs between TRACEABILITY.md and ${home}`);
assert.deepEqual(ids(trace, /TC-\d+/g), Object.keys(tests));
for (const operation of Object.keys(documented)) assert(trace.includes(operation), `${operation} is not traced`);
for (const [code, text] of Object.entries(MESSAGES)) assert(read("DOMAIN.md").includes(text), `the message for ${code} differs from the error mapping`);
for (const code of codes) assert(read("DOMAIN.md").includes(code), `${code} is missing from the error mapping`);

// Text and control colors of the study.
const page = read("index.html");
const color = Object.fromEntries([...page.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const luminance = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [low, high] = [luminance(color[a]), luminance(color[b])].sort((x, y) => x - y); return (high + 0.05) / (low + 0.05); };
const pairs = [["ink", "page", 4.5], ["ink", "surface", 4.5], ["muted", "page", 4.5], ["muted", "surface", 4.5], ["on-action", "action", 4.5], ["ink", "good", 4.5], ["ink", "bad", 4.5], ["ink", "selected", 4.5], ["muted", "selected", 4.5], ["border-control", "surface", 3], ["focus", "surface", 3], ["focus", "page", 3]];
for (const [a, b, least] of pairs) assert(contrast(a, b) >= least, `${a} on ${b} is ${contrast(a, b).toFixed(2)}:1, below ${least}:1`);
if (process.argv.includes("--contrast")) for (const [a, b, least] of pairs) console.log(`${a} on ${b}: ${contrast(a, b).toFixed(2)} (min ${least})`);

console.log(`Clinic booking: ${Object.keys(tests).length} tests, ${examples} contract examples and ${pairs.length} contrast pairs verified`);

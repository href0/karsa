// The booking rules as one in-page server. It runs one request at a time, keeps
// everything in memory and trusts the actor it is given. It is no safeguard.
// Actor: { role: "visitor", visitor_id } or { role: "receptionist" | "manager" }.
function createClinic(seed) {
  const db = JSON.parse(JSON.stringify(seed));
  const ms = (time) => Date.parse(time);
  const dayOf = (time) => new Intl.DateTimeFormat("sv-SE", { timeZone: db.time_zone }).format(new Date(time));
  const slotOf = (id) => db.slots.find((s) => s.id === id);
  const activeIn = (slot) => db.bookings.filter((b) => b.slot_id === slot.id && b.status === "BOOKED").length;
  const started = (slot) => ms(db.now) >= ms(slot.starts_at);
  const refuse = (status, code) => ({ status, body: { code } });

  const slotView = (slot) => {
    const free = slot.capacity - activeIn(slot);
    const state = started(slot) || slot.capacity === 0 ? "CLOSED" : free === 0 ? "FULL" : "OPEN";
    return { ...slot, free, state };
  };
  const bookingView = (b) => {
    const { room, starts_at, ends_at } = slotOf(b.slot_id);
    const visitor_name = db.visitors.find((v) => v.id === b.visitor_id).name;
    return { id: b.id, slot_id: b.slot_id, room, starts_at, ends_at, visitor_id: b.visitor_id, visitor_name, status: b.status, cancelled_at: b.cancelled_at };
  };

  const isId = (x) => typeof x === "string" && x.length > 0 && x.length <= 40;
  const isDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(ms(x + "T00:00:00Z")) && new Date(x + "T00:00:00Z").toISOString().startsWith(x);
  const isCapacity = (x) => Number.isInteger(x) && x >= 0 && x <= 10;

  const everyone = ["visitor", "receptionist", "manager"];
  // Each operation: allowed roles, exact input fields, then the command itself.
  const operations = {
    listSlots: {
      roles: everyone,
      fields: () => ({ date: isDate }),
      run: (_, { date }) => ({
        status: 200,
        body: { date, time_zone: db.time_zone, slots: db.slots.filter((s) => dayOf(s.starts_at) === date).sort((a, b) => ms(a.starts_at) - ms(b.starts_at)).map(slotView) },
      }),
    },
    listBookings: {
      roles: everyone,
      fields: () => ({ date: isDate }),
      run: (actor, { date }) => ({
        status: 200,
        body: {
          date,
          bookings: db.bookings
            .filter((b) => b.status === "BOOKED" && (actor.role !== "visitor" || b.visitor_id === actor.visitor_id))
            .map(bookingView)
            .filter((b) => dayOf(b.starts_at) === date)
            .sort((a, b) => ms(a.starts_at) - ms(b.starts_at)),
        },
      }),
    },
    createBooking: {
      roles: everyone,
      // A visitor books for the signed-in person. Staff must name a visitor.
      fields: (actor) => (actor.role === "visitor" ? { slot_id: isId } : { slot_id: isId, visitor_id: isId }),
      run: (actor, input) => {
        const slot = slotOf(input.slot_id);
        const visitor_id = actor.role === "visitor" ? actor.visitor_id : input.visitor_id;
        if (!slot || !db.visitors.some((v) => v.id === visitor_id)) return refuse(404, "NOT_FOUND");
        const overlaps = db.bookings.some((b) => {
          const other = slotOf(b.slot_id);
          return b.visitor_id === visitor_id && b.status === "BOOKED" && ms(other.starts_at) < ms(slot.ends_at) && ms(slot.starts_at) < ms(other.ends_at);
        });
        // Checked first, so a repeated request finds its own booking and not a full slot.
        if (overlaps) return refuse(409, "ALREADY_BOOKED");
        if (slotView(slot).state === "CLOSED") return refuse(409, "SLOT_CLOSED");
        if (activeIn(slot) >= slot.capacity) return refuse(409, "SLOT_FULL");
        const booking = { id: "bk-" + (101 + db.bookings.length), slot_id: slot.id, visitor_id, status: "BOOKED", cancelled_at: null };
        db.bookings.push(booking);
        return { status: 201, body: bookingView(booking) };
      },
    },
    cancelBooking: {
      roles: everyone,
      fields: () => ({ booking_id: isId }),
      run: (actor, { booking_id }) => {
        const booking = db.bookings.find((b) => b.id === booking_id);
        // Someone else's booking gives the same answer as an unknown one.
        if (!booking || (actor.role === "visitor" && booking.visitor_id !== actor.visitor_id)) return refuse(404, "NOT_FOUND");
        if (booking.status === "CANCELLED") return { status: 200, body: bookingView(booking) };
        const slot = slotOf(booking.slot_id);
        const late = actor.role === "visitor" ? ms(slot.starts_at) - ms(db.now) < 2 * 60 * 60 * 1000 : started(slot);
        if (late) return refuse(409, "CANCEL_TOO_LATE");
        booking.status = "CANCELLED";
        booking.cancelled_at = db.now;
        return { status: 200, body: bookingView(booking) };
      },
    },
    changeCapacity: {
      roles: ["manager"],
      fields: () => ({ slot_id: isId, capacity: isCapacity }),
      run: (_, { slot_id, capacity }) => {
        const slot = slotOf(slot_id);
        if (!slot) return refuse(404, "NOT_FOUND");
        if (started(slot)) return refuse(409, "SLOT_CLOSED");
        if (capacity < activeIn(slot)) return refuse(409, "CAPACITY_BELOW_BOOKED");
        slot.capacity = capacity;
        return { status: 200, body: slotView(slot) };
      },
    },
  };

  return {
    send(actor, operationId, input) {
      const { roles, fields, run } = operations[operationId];
      if (!actor) return refuse(401, "UNAUTHENTICATED");
      if (!roles.includes(actor.role)) return refuse(403, "FORBIDDEN");
      const expected = fields(actor);
      const valid = Object.keys(input).every((key) => key in expected) && Object.entries(expected).every(([key, test]) => test(input[key]));
      if (!valid) return refuse(400, "INVALID_REQUEST");
      return JSON.parse(JSON.stringify(run(actor, input)));
    },
    setNow: (time) => { db.now = time; },
    snapshot: () => JSON.stringify(db),
  };
}

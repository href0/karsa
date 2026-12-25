// What a client may decide by itself: how a time reads, which open time is
// nearest and what a refusal means. The server never relies on any of it.
const ZONE_NAMES = { "Asia/Jakarta": "WIB", "Asia/Makassar": "WITA", "Asia/Jayapura": "WIT" };
const clock = (time, zone) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(time));
const longDay = (time, zone) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(time));

// Open times on the same day, nearest first. The earlier one wins a tie. Times
// that overlap the person's own bookings are left out, because the server would refuse them.
function nearestOpen(slots, chosen, bookings, limit = 3) {
  const clashes = (slot) => bookings.some((b) => Date.parse(b.starts_at) < Date.parse(slot.ends_at) && Date.parse(slot.starts_at) < Date.parse(b.ends_at));
  const gap = (slot) => Math.abs(Date.parse(slot.starts_at) - Date.parse(chosen.starts_at));
  return slots
    .filter((slot) => slot.state === "OPEN" && slot.id !== chosen.id && !clashes(slot))
    .sort((a, b) => gap(a) - gap(b) || Date.parse(a.starts_at) - Date.parse(b.starts_at))
    .slice(0, limit);
}

const MESSAGES = {
  UNAUTHENTICATED: "Sign in again. Nothing was changed.",
  FORBIDDEN: "Only the clinic manager can change seats. Nothing was changed.",
  INVALID_REQUEST: "The request could not be read. Nothing was changed.",
  NOT_FOUND: "This time or booking no longer exists. Reload the list.",
  ALREADY_BOOKED: "You already have a booking at that time. It is listed under your bookings.",
  SLOT_CLOSED: "This time is closed. Nothing was changed.",
  SLOT_FULL: "The last seat was just taken. Nothing was booked for you.",
  CANCEL_TOO_LATE: "It is too late to cancel this booking. Until the visit starts, a visitor can still ask the front desk.",
  CAPACITY_BELOW_BOOKED: "More visitors are booked than that. Cancel a booking before removing seats.",
  NO_ANSWER: "We do not know yet whether that was saved. Check your bookings before you try again.",
};

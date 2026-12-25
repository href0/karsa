// The contract of order 1049 inside the page, so that the demo runs from disk without a server.
// It answers like the mock and the reference service, and test.mjs compares them. It protects nothing.
/** @type {{ business_date: string, now: string, order: RakaApi.Schemas.Order }} */
const SEED = {
  business_date: "2026-12-25", now: "2026-12-25T15:30:00+07:00",
  order: { id: 1049, customer_id: "sinar-jaya", status: "DRAFT", payment: "UNPAID", total: 164500, change: 0, due_date: null, paid_by: null, paid_at: null },
};

/** A replacement for fetch that keeps one order in memory. @param {typeof SEED} seed */
function inPage(seed) {
  const order = structuredClone(seed.order);
  const allowed = { "": ["cashier", "warehouse", "owner"], confirm: ["cashier", "owner"], ship: ["warehouse", "owner"], settle: ["cashier", "owner"] };
  /** @param {number} status @param {unknown} body */
  const answer = (status, body) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  /** @param {any} body @param {string[]} fields */
  const has = (body, ...fields) => Object.keys(body).sort().join() === fields.sort().join();
  /** @param {any} text */
  const isDay = (text) => typeof text === "string" && /^\d{4}-\d\d-\d\d$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);

  /** @param {string} url @param {RequestInit} init @returns {Promise<Response>} */
  return async (url, { method, headers, body: raw }) => {
    const role = new Headers(headers).get("X-Demo-Role") || "", [, id, action = ""] = url.match(/\/orders\/(\d+)(?:\/(confirm|ship|settle))?$/) || [];
    /** @param {number} status @param {RakaApi.Schemas.Error["code"]} code */
    const refuse = (status, code) => answer(status, { code });
    if (!id || (method === "POST") !== !!action) return refuse(404, "NOT_FOUND");
    if (!allowed[""].includes(role)) return refuse(401, "UNAUTHENTICATED");
    if (!allowed[/** @type {keyof typeof allowed} */ (action)].includes(role)) return refuse(403, "FORBIDDEN");
    if (id !== String(order.id)) return refuse(404, "NOT_FOUND");
    if (!action) return answer(200, order);

    let body;
    try { body = raw ? JSON.parse(String(raw)) : {}; } catch { return refuse(400, "INVALID_REQUEST"); }
    const object = body && typeof body === "object" && !Array.isArray(body);
    const cash = object && has(body, "method", "received") && body.method === "CASH" && Number.isInteger(body.received) && body.received >= 0 && body.received <= 1e9;
    const credit = object && action === "confirm" && has(body, "method", "due_date") && body.method === "CREDIT" && isDay(body.due_date);
    if (!object || (action === "ship" ? !has(body) : !cash && !credit)) return refuse(400, "INVALID_REQUEST");
    if (action === "settle" ? order.payment !== "CREDIT" : order.status !== (action === "ship" ? "PROCESSING" : "DRAFT")) return refuse(409, "INVALID_STATE");
    if (cash && body.received < order.total) return refuse(422, "INVALID_PAYMENT");
    if (credit && (body.due_date <= seed.business_date || !order.customer_id)) return refuse(422, "INVALID_PAYMENT");

    if (action === "ship") order.status = "SHIPPED";
    if (action === "confirm") order.status = "PROCESSING";
    if (credit) Object.assign(order, { payment: "CREDIT", due_date: body.due_date });
    if (cash) Object.assign(order, { payment: "PAID", change: body.received - order.total, due_date: null, paid_by: `demo-${role}`, paid_at: seed.now });
    return answer(200, order);
  };
}

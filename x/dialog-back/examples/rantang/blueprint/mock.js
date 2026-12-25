/* In-page mock of the contract in spec/openapi.yaml. Roles and the clock are simulated. */
const DATE = "2026-12-28", CLOSES = "10:00:00", MENU = ["soto", "pecel", "gudeg"], ORGANIZER = "Bram";
const seed = (now = "08:30:00") => ({ now, meals: { Bram: "gudeg", Citra: "soto" } });

function api(db, { method, path, role, body }) {
  const open = db.now < CLOSES, op = { [`GET /days/${DATE}`]: "getDay", [`PUT /days/${DATE}/meals/mine`]: "chooseMeal", [`GET /days/${DATE}/meals`]: "listMeals" }[`${method} ${path}`];
  const no = (status, code) => ({ status, op, body: { code } });
  if (!role) return no(401, "UNAUTHORIZED");
  if (op === "listMeals") {
    if (role !== ORGANIZER) return no(403, "FORBIDDEN");
    const meals = Object.entries(db.meals).sort().map(([person, meal]) => ({ person, meal }));
    return { status: 200, op, body: { date: DATE, open, totals: Object.fromEntries(MENU.map((m) => [m, meals.filter((x) => x.meal === m).length])), meals } };
  }
  if (op === "chooseMeal") {
    if (!open) return no(409, "DAY_CLOSED");
    if (!MENU.includes(body?.meal)) return no(422, "UNKNOWN_MEAL");
    db.meals[role] = body.meal;
  }
  return { status: 200, op, body: { date: DATE, closes_at: CLOSES.slice(0, 5), open, menu: MENU, mine: db.meals[role] || null } };
}
const getDay = (role) => ({ method: "GET", path: `/days/${DATE}`, role });
const choose = (role, meal) => ({ method: "PUT", path: `/days/${DATE}/meals/mine`, role, body: { meal } });
const list = (role) => ({ method: "GET", path: `/days/${DATE}/meals`, role });

/* The three tests of spec/TESTS.md, each from fresh data */
const TESTS = {
  "TC-01": (db) => { api(db, choose("Dewi", "soto")); const x = api(db, choose("Dewi", "pecel")); return x.status === 200 && x.body.mine === "pecel" && Object.keys(db.meals).length === 3; },
  "TC-02": (db) => { db.now = "09:59:59"; const a = api(db, choose("Dewi", "soto")); db.now = "10:00:00"; const b = api(db, choose("Dewi", "pecel")); return a.status === 200 && b.status === 409 && b.body.code === "DAY_CLOSED" && db.meals.Dewi === "soto"; },
  "TC-03": (db) => { const was = JSON.stringify(db), a = api(db, list("Dewi")), b = api(db, list("Bram")); return a.status === 403 && b.status === 200 && b.body.totals.soto === 1 && JSON.stringify(db) === was; },
};
const runTests = () => Object.entries(TESTS).map(([id, run]) => ({ id, pass: run(seed()) === true }));

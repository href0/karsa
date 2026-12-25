/* Helper for screenshots only. It opens the real pages of the examples in frames, clicks their own buttons and frames one screen. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ST = { lereng: "examples/lereng/studio/index.html", rantang: "examples/rantang/blueprint/index.html", expenses: "examples/expenses/blueprint/index.html", kos: "examples/kos-beres/blueprint/index.html", kos2: "examples/kos-beres-2/blueprint/index.html" };
const RAKA = "examples/raka-pos/studio/index.html", CLIENT = "examples/raka-pos/client/index.html", CLINIC = "examples/clinic-booking/index.html";

const b = (n, id, tall) => ({ n, board: id, tall }), sec = (n, h, wide) => ({ n, hash: h, w: 1440, h: 900, wide });
const full = (n, scene, acts = [], ptr = "") => ({ n, hash: "prototype", w: 1440, h: 900, scene, acts, ptr });
const dev = (n, scene, d, acts) => ({ n, hash: "prototype", w: 1440, h: 1200, scene, acts, dev: d });
const raka = (n, go, more) => ({ n, url: RAKA, w: 1240, h: 936, raka: go, theme: "dark", ...more });
const crop = (n, url, sel, acts, more) => ({ n, url, w: 1440, h: 1500, sel, acts, ...more });
const val = (sel, v) => (w) => { const e = w.document.querySelector(sel); e.value = v; e.dispatchEvent(new w.Event("input", { bubbles: true })); e.dispatchEvent(new w.Event("change", { bubbles: true })); };
const BOOK = '.k-dev.r [data-act="book"]', C = (a) => `.k-dev.c [data-act="${a}"]`;
const RACE = ['[data-k="help:konter"]', '[data-k="dev:r"]', BOOK, '.k-dev.r [data-act="alt"]', BOOK];
const TUTUP = ['[data-k="help:tolak"]', '.k-dev.wati [data-act="reject"]', '.k-dev.sari [data-act="list"]', '.k-dev.sari [data-act^="open"]', '.k-dev.sari [data-act="closing"]', '[data-k="help:tutup"]', '.k-dev.sari [data-act="decline"]', '.k-dev.rani [data-act="list"]', '.k-dev.rani [data-act^="open"]'];
const SETS = {
  lereng: [sec("00-canvas", "konter"), full("01-prototype", "rebutan"), b("02-choose", "scr-06", 962), b("03-check", "scr-07"), b("04-refused", "scr-08"), b("05-ticket", "scr-09"), b("06-board", "scr-01"), b("07-new", "scr-02", 962), b("08-handover", "scr-03"), b("09-return", "scr-04"), b("10-denied", "scr-05"), b("11-choose-dark", "scr-06d", 962), b("12-ticket-dark", "scr-09d"), b("13-board-dark", "scr-01d"),
    dev("14-lost", "putus", "r", [BOOK])],
  race: [full("f0", "rebutan", [], '[data-k="help:konter"]'), full("f1", "rebutan", RACE.slice(0, 2), BOOK), full("f2", "rebutan", RACE.slice(0, 3), '.k-dev.r [data-act="alt"]'), full("f3", "rebutan", RACE.slice(0, 4), BOOK), full("f4", "rebutan", RACE)],
  rantang: [sec("00-canvas", "screens", true), full("01-prototype", "late"), b("02-choose", "scr-01"), b("03-closed", "scr-02"), b("04-kitchen", "scr-03"), b("05-choose-dark", "scr-01d"), dev("06-refused", "late", "phone", ['.k-dev [data-act="pick:pecel"]', '[data-k="help:close"]', '.k-dev [data-act="save"]']), dev("07-lost", "change", "phone", ['[data-k="drop"]', '.k-dev [data-act="pick:gudeg"]', '.k-dev [data-act="save"]'])],
  expenses: [{ ...sec("00-canvas", "screens", true), w: 1920, h: 1200, k: 0.75 }, full("01-prototype", "own"), b("02-claims", "scr-01"), b("03-queue", "scr-02"), b("04-claim", "scr-03"), b("05-reason", "scr-04"), b("06-own", "scr-05"), b("07-decided-first", "scr-06"), b("08-claim-dark", "scr-03d"), b("09-own-dark", "scr-05d"), dev("10-lost", "lost", "m", ['.k-dev.m [data-act="open:C-204"]', '.k-dev.m [data-act="approve"]'])],
  kos: [{ ...sec("00-canvas", "screens", true), w: 1920, h: 1200, k: 0.75 }, full("01-prototype", "berubah"), b("02-report", "scr-01"), b("03-list", "scr-02"), b("04-technician", "scr-03"), b("05-cost", "scr-04"), b("06-work", "scr-05"), b("07-confirm", "scr-06"), b("08-report-dark", "scr-01d"), b("09-list-dark", "scr-02d"), b("10-cost-dark", "scr-04d"),
    dev("11-changed", "berubah", "wati", ['[data-k="help:naik"]', '[data-k="dev:wati"]', '.k-dev.wati [data-act="approve"]']), full("12-prototype-changed", "berubah", ['[data-k="help:naik"]', '[data-k="dev:wati"]', '.k-dev.wati [data-act="approve"]']), dev("13-lost", "hilang", "rani", ['[data-k="drop"]', '.k-dev.rani [data-act="create"]'])],
  kos2: [dev("14-owner-refused", "tutup", "wati", TUTUP.slice(0, 1)), dev("15-manager-reason", "tutup", "sari", TUTUP.slice(0, 6)), dev("16-tenant-reads", "tutup", "rani", TUTUP), full("17-prototype-closed", "tutup", TUTUP)],
  raka: [raka("01-cashier", (w) => w.go(0)), raka("02-credit", (w) => { w.go(0); w.pay(0, 1); }), raka("03-recorded", (w) => { w.go(0); w.pay(0, 1); w.save(2); }),
    raka("04-orders", (w) => { w.go(0); w.pay(0, 1); w.save(2); w.closeBox(); w.switchRole(1); }), raka("05-shipped", (w) => { w.go(0); w.pay(0, 1); w.save(2); w.switchRole(1); w.detail(1049); w.ship(1049); }),
    raka("06-owed", (w) => { w.go(0); w.pay(0, 1); w.save(2); w.switchRole(2); w.ship(1049); w.closeBox(); w.go(2); }), raka("07-collect", (w) => { w.go(0); w.pay(0, 1); w.save(2); w.switchRole(2); w.ship(1049); w.closeBox(); w.go(2); w.pay(1049); val("#cash", "200000")(w); }),
    raka("08-report", (w) => { w.switchRole(2); w.go(3); }), raka("09-cashier-light", (w) => w.go(0), { theme: "light" }), raka("10-owed-light", (w) => w.go(2), { theme: "light" }), raka("11-phone", (w) => { w.go(0); w.pay(0, 1); }, { w: 390, h: 910 }), raka("12-phone-report", (w) => { w.switchRole(2); w.go(3); }, { w: 390, h: 910 }),
    { n: "13-canvas", url: RAKA, w: 1440, h: 900, theme: "dark", bare: true },
    crop("14-client-doubt", CLIENT, "main", [val("#fault", "lost"), val("#confirm [name=received]", "200000"), "#confirm button.main"]), crop("15-client-denied", CLIENT, "main", ["#other", val("#confirm [name=received]", "200000"), "#confirm button.main"])],
  clinic: [crop("01-start", CLINIC, "body", []), crop("02-both-sent", CLINIC, "main", ["CLINIC"]), crop("03-booked", CLINIC, "#ayu", ["CLINIC"]), crop("04-refused", CLINIC, "#bima", ["CLINIC"]), crop("05-second-choice", CLINIC, "#bima", ["CLINIC", "ALT", "BOOKB"]), crop("06-lost", CLINIC, "#ayu", ["LOSE", "BOOKA"]), crop("07-checked", CLINIC, "#ayu", ["LOSE", "BOOKA", "CHECK"]), crop("08-front-desk", CLINIC, "#desk", ["CLINIC"]), crop("09-phone", CLINIC, "body", [], { w: 390, h: 844, whole: true })],
};
const byText = (scope, t) => (w) => { const e = [...w.document.querySelectorAll(scope + " button," + scope + " label")].find((n) => n.textContent.includes(t)); if (!e) throw Error("no " + t); e.click(); };
const NAMED = { CLINIC: byText(".controls", "Send both"), LOSE: byText(".controls", "Lose the next"), ALT: byText("#bima", "09:45 · Room B"), BOOKB: byText("#bima", "Book this time"), BOOKA: byText("#ayu", "Book this time"), CHECK: byText("#ayu", "Check my bookings") };
const css = (d, t) => { const s = d.createElement("style"); s.textContent = t; d.head.append(s); };
const NOW = "*,*::before,*::after{transition:none!important;animation:none!important;caret-color:transparent!important}";
async function shot(key, x, box, theme) {
  const PAD = x.tall ? 14 : 30;
  const f = document.createElement("iframe"), W = box.style;
  const iw = x.board ? 1440 : x.w, ih = x.board ? 1200 : x.h;
  f.style.cssText = `width:${iw}px;height:${ih}px`; W.width = iw + "px"; W.height = ih + "px"; if (x.k) { f.style.transform = `scale(${x.k})`; f.style.transformOrigin = "0 0"; W.width = iw * x.k + "px"; W.height = ih * x.k + "px"; }
  await new Promise((r) => { f.onload = r; f.src = (x.url || ST[key]) + (x.hash ? "#" + x.hash : ""); box.append(f); });
  const w = f.contentWindow, d = w.document; css(d, NOW);
  await d.fonts.ready; await wait(900);
  if (x.board) {
    css(d, `#bar,#tree,#insp,#dock,#imp,#wires,.k-lab,.k-sec,.k-fam,.k-wl,#cv>:not(#world){display:none!important}body{background:#e4e5e9!important}#cv{position:fixed!important;inset:0!important;z-index:99;background:#e4e5e9!important}#world{transform:none!important}.k-bw{display:none!important}.k-bw[data-b="${x.board}"]{display:block!important;left:${PAD}px!important;top:${PAD}px!important;opacity:1!important}`);
    const el = d.querySelector(`.k-bw[data-b="${x.board}"]`); if (!el) throw Error("no board " + x.board);
    if (x.tall) css(d, `.ph,.ct{height:${x.tall}px!important;max-height:none!important}`);
    if (el.classList.contains("t-pho")) css(d, ".k-brd{border-radius:46px!important;overflow:hidden;box-shadow:0 0 0 11px #17181A,0 0 0 12.5px #4A4D52,0 14px 40px rgb(0 0 0/.2)!important}");
    await wait(200); const r = el.querySelector(".k-brd").getBoundingClientRect(); W.width = Math.ceil(r.width) + 2 * PAD + "px"; W.height = Math.ceil(r.height) + 2 * PAD + "px"; f.style.height = Math.ceil(r.height) + 2 * PAD + 10 + "px"; return;
  }
  if (x.hash && x.hash !== "prototype") { const inside = [...w.eval("Object.keys(Studio.project().boards)")].filter((k) => w.eval(`Studio.project().sections["${x.hash}"].rows.flat()`).includes(k)); css(d, `.k-sec:not([data-s="${x.hash}"]),.k-fam{display:none!important}` + [...d.querySelectorAll(".k-bw")].map((n) => n.dataset.b).filter((k) => !inside.includes(k)).map((k) => `.k-bw[data-b="${k}"]`).join(",") + "{display:none!important}"); }
  if (x.wide) { css(d, "#tree,#insp{display:none!important}main{grid-template-columns:1fr!important}"); w.dispatchEvent(new w.Event("resize")); await wait(300); w.location.hash = "brief"; await wait(900); w.location.hash = x.hash; await wait(1200); }
  if (x.scene && !d.querySelector(".k-sc ol")?.closest("div")?.textContent.includes("\u0000")) { const s = d.querySelector(`[data-k="sc:${x.scene}"]`); if (s) { s.click(); await wait(400); } }
  if (x.theme) w.setTheme(x.theme);
  if (x.raka) { css(d, "body>header{display:none!important}"); d.querySelector("#run").click(); await wait(200); w.dispatchEvent(new w.Event("resize")); x.raka(w); await wait(300); css(d, "::-webkit-scrollbar{display:none}"); w.dispatchEvent(new w.Event("resize")); }
  if (x.bare) css(d, "body>header{display:none!important}");
  if (x.raka) {
    const ph = x.w < 500, r = ph ? 46 : 14, back = document.createElement("div"), cut = ph ? 59 : 66, h = x.h - cut;
    f.style.cssText += `;left:${PAD}px;top:${PAD}px;clip-path:inset(0 0 ${cut}px 0 round ${r}px)`; W.width = x.w + 2 * PAD + "px"; W.height = h + 2 * PAD + "px";
    back.style.cssText = `position:absolute;left:${PAD}px;top:${PAD}px;width:${x.w}px;height:${h}px;border-radius:${r}px;box-shadow:${ph ? "0 0 0 11px #17181A,0 0 0 12.5px #4A4D52," : ""}0 14px 40px rgb(0 0 0/.2)`; box.prepend(back);
  }
  for (const a of x.acts || []) { if (typeof a === "function") a(w); else if (NAMED[a]) NAMED[a](w); else { const e = d.querySelector(a); if (!e) throw Error("no " + a); e.click(); } await wait(1100); }
  if (x.dev) {
    css(d, `#bar,#side,.k-cap,.k-tabs,.k-sw{display:none!important}#play{position:fixed!important;inset:0!important;overflow:hidden!important;background:#e4e5e9!important}.k-dev{display:none!important}.k-dev[data-dev="${x.dev}"]{display:block!important;transform:translate(${PAD}px,${PAD}px)!important}`);
    await wait(200); const r = d.querySelector(`.k-dev[data-dev="${x.dev}"]>.k-sh`).getBoundingClientRect(); W.width = Math.ceil(r.width) + 2 * PAD + "px"; W.height = Math.ceil(r.height) + 2 * PAD + "px";
  }
  if (x.sel) { if (x.whole) { const h = d.documentElement.scrollHeight; f.style.height = h + "px"; W.height = h + "px"; return; } const r = d.querySelector(x.sel).getBoundingClientRect(), m = x.sel === "body" ? 0 : x.url === CLIENT ? 12 : 20; f.style.left = -(r.left - m) + "px"; f.style.top = -(r.top - m) + "px"; W.width = Math.ceil(r.width) + 2 * m + "px"; W.height = Math.ceil(r.height) + 2 * m + "px"; }
  if (x.ptr) { const e = d.querySelector(x.ptr); if (!e) throw Error("no pointer " + x.ptr); const r = e.getBoundingClientRect(), p = document.createElement("div"); p.style.cssText = `position:absolute;left:${r.right - 40}px;top:${r.bottom - 28}px;width:48px;height:48px;border-radius:50%;background:rgb(255 196 0/.55);border:3px solid #17181a;box-sizing:border-box`; box.append(p); }
}
(async () => {
  await wait(3000);
  const q = new URLSearchParams(location.search), key = q.get("set"), only = q.get("only")?.split(","), list = SETS[key].filter((x) => !only || only.some((o) => x.n.startsWith(o))), out = [];
  const jobs = list.map((x) => { const box = document.createElement("div"); box.className = "w"; box.setAttribute("role", "img"); box.setAttribute("aria-label", key + "-" + x.n); document.getElementById("all").append(box); return shot(key === "race" ? "lereng" : key, x, box).then(() => out.push(`${x.n} ${box.style.width}x${box.style.height}`), (e) => out.push(`FAIL ${x.n} ${e.message}`)); });
  await Promise.all(jobs); document.getElementById("s").textContent = "READY " + out.sort().join(" | ");
})();

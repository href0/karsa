/* Studio: camera, selection, inspector and impact trace. The prototype lives in proto.js. */
const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)"), slim = matchMedia("(max-width: 1040px)");
const kb = (t, i, a, cls = "", more = {}) => `<button type="button" class="k-b ${t ? "" : "ico"} ${cls}"${attr({ "data-k": a, ...more })}>${i ? ic(i) : ""}${t ? `<span>${t}</span>` : ""}</button>`;
const say = (t) => { $("say").textContent = t; };

/* Replace content without losing focus, caret position or scroll offsets. */
function put(el, html) {
  const a = document.activeElement, inside = a && a !== el && el.contains(a);
  const name = inside && ["in", "act", "k", "t"].find((n) => a.dataset[n] !== undefined), key = name && `[data-${name}="${CSS.escape(a.dataset[name])}"]`;
  const same = key ? [...el.querySelectorAll(key)].indexOf(a) : 0, end = inside && a.selectionStart === a.value?.length, at = inside && a.type === "text" ? a.selectionStart : null;
  const rolls = [...el.querySelectorAll("[data-scroll]")].map((n) => [n.dataset.scroll, n.scrollTop]);
  el.innerHTML = html;
  rolls.forEach(([k, t]) => { const n = el.querySelector(`[data-scroll="${k}"]`); if (n) n.scrollTop = t; });
  if (!inside) return;
  const n = (key && (el.querySelectorAll(key)[same] || el.querySelector(key))) || null;
  if (n && !n.disabled) { n.focus({ preventScroll: true }); if (at !== null && n.setSelectionRange) { const p = end ? n.value.length : Math.min(at, n.value.length); n.setSelectionRange(p, p); } }
  else { const h = el.querySelector('[role="alert"] button, [role="alert"], h1, h2, button:enabled'); if (h) { if (!h.matches("button")) h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}

/* ---------- Tokens ---------- */
const vars = (get, d) => Object.keys(TOK).map((k) => `${cssName(k)}:${get(k, d)}`).join(";") + ";" + Object.keys(DIM).map((k) => `${cssName(k)}:${get(k)}px`).join(";");
function paintTokens() {
  $("tok").textContent = `.lr{${vars(tokVal, 0)}}.dk .lr{${vars(tokVal, 1)}}:root{--k-t1:${tokVal("surface.brand")};--k-t1o:${tokVal("text.on-brand")};--k-t2:${tokVal("accent.now")};--k-t2o:${tokVal("accent.on")}}`;
  document.body.classList.toggle("dk", !!S.theme);
}
let before = null;
function setTok(k, v) {
  before ||= copy(S.tok);
  if (TOK[k]) { const pair = (S.tok[k] || [TOK[k][0], TOK[k][1]]).slice(); pair[S.theme] = v; if (pair[0].toLowerCase() === TOK[k][0].toLowerCase() && pair[1].toLowerCase() === TOK[k][1].toLowerCase()) delete S.tok[k]; else S.tok[k] = pair; }
  else if (v === DIM[k][0]) delete S.tok[k]; else S.tok[k] = v;
  paintTokens();
}
function commitTok() {
  if (before && JSON.stringify(before) !== JSON.stringify(S.tok)) S.undo.push(before);
  before = null;
  refreshBoards(["warna", "huruf"]); drawInsp(); boxes();
}
function tokRowEd(k) {
  if (DIM[k]) { const [, lo, hi, t] = DIM[k]; return `<label class="k-dm${changed(k) ? " ch" : ""}" title="${t}"><b>${k}</b><output>${tokVal(k)} px</output><input type="range" min="${lo}" max="${hi}" value="${tokVal(k)}" data-t="${k}"></label>`; }
  const v = tokVal(k), p = TOK[k][3], c = p && contrast(v, tokVal(p));
  return `<div class="k-tk${changed(k) ? " ch" : ""}"><input type="color" value="${v}" data-t="${k}" aria-label="Warna ${k}"><b title="${k}: ${TOK[k][2]}">${k}</b><small class="${c && c < 4.5 ? "bad" : ""}">${c ? conText(c) : TOK[k][2]}</small><input class="k-hex" data-t="hex:${k}" value="${v.toUpperCase()}" maxlength="7" spellcheck="false" aria-label="Kode warna ${k}"></div>`;
}
const conText = (c) => `${c.toFixed(1).replace(".", ",")} : 1${c < 4.5 ? ", kurang dari 4,5" : ", terbaca"}`;
const tokActs = () => `<div class="k-act">${kb("Urungkan", "undo-2", "undo", "ln", { disabled: !S.undo.length })}${kb("Kembalikan", "rotate-ccw", "reset", "ln", { disabled: !Object.keys(S.tok).length })}${kb("Salin JSON", "copy", "copytok", "ln", { disabled: !Object.keys(S.tok).length })}</div>`;

/* ---------- Canvas: layout ---------- */
const V = $("cv"), Wd = $("world"), rect = {}, labs = [];
const isScr = (b) => BOARDS[b].kind === "scr";
const boardName = (b) => { const x = BOARDS[b]; return `${x.id && x.kind !== "op" ? `<b>${x.id}</b> ` : ""}${x.kind === "op" ? `<b>${x.n}</b>` : x.n}`; };
function buildWorld() {
  Wd.innerHTML = '<svg id="wires" aria-hidden="true"></svg>' + Object.entries(SECS).map(([k, s]) => `<div class="k-sec" data-s="${k}"><div class="k-lab s" data-go="${k}"><b>${s.n}</b>  ${s.skill}</div></div>`).join("") +
    Object.entries(BOARDS).map(([k, b]) => `<div class="k-bw t-${b.kind || "doc"}${b.w === 390 && b.kind === "scr" ? " t-pho" : ""}" data-b="${k}" style="width:${b.w}px"><div class="k-lab" data-go="${k}">${boardName(k)}</div><div class="k-brd"${b.kind === "scr" || b.kind === "cmp" ? ' aria-hidden="true"' : ""}>${b.html()}</div></div>`).join("");
  mute(Wd);
  arrange();
}
const mute = (el) => el.querySelectorAll("button,input,a").forEach((n) => (n.tabIndex = -1));
const bw = (k) => Wd.querySelector(`.k-bw[data-b="${k}"]`);
function refreshBoards(keys) { keys.forEach((k) => { const n = bw(k).querySelector(".k-brd"); n.innerHTML = BOARDS[k].html(); mute(n); }); if (S.trace) markTrace(); }
function arrange() {
  let y = 0;
  labs.length = 0;
  for (const band of BANDS) {
    let x = 0, tall = 0;
    for (const s of band) {
      const scrs = isScr(SECS[s].rows[0][0]), pad = 80, top = 120, gx = scrs ? 280 : 70, gy = scrs ? 230 : 130;
      let yy = y + top, wide = 0;
      for (const row of SECS[s].rows) {
        let xx = x + pad;
        const els = row.map(bw), even = !scrs && row.length > 1;
        if (even) els.forEach((e) => (e.querySelector(".k-brd").style.minHeight = ""));
        const h = Math.max(...els.map((e) => e.offsetHeight));
        row.forEach((k, i) => {
          if (even) { els[i].querySelector(".k-brd").style.minHeight = h + "px"; const d = els[i].querySelector(".k-doc"); if (d) d.style.minHeight = h + "px"; }
          els[i].style.left = xx + "px"; els[i].style.top = yy + "px";
          rect[k] = { x: xx, y: yy, w: BOARDS[k].w, h: even ? h : els[i].offsetHeight };
          labs.push({ el: els[i].querySelector(".k-lab"), w: BOARDS[k].w, v: yy === y + top ? top : gy });
          xx += BOARDS[k].w + gx;
        });
        wide = Math.max(wide, xx - gx - x + pad);
        yy += h + gy;
      }
      const el = Wd.querySelector(`.k-sec[data-s="${s}"]`), h = yy - gy + pad - y;
      Object.assign(el.style, { left: x + "px", top: y + "px", width: wide + "px", height: h + "px" });
      rect[s] = { x, y, w: wide, h };
      labs.push({ el: el.querySelector(".k-lab"), w: wide, s: 1 });
      x += wide + 200; tall = Math.max(tall, h);
    }
    y += tall + 380;
  }
  rect.all = union(Object.keys(SECS));
  drawWires();
}
function union(keys) {
  const r = keys.map((k) => rect[k]).filter(Boolean), x = Math.min(...r.map((a) => a.x)), y = Math.min(...r.map((a) => a.y));
  return { x, y, w: Math.max(...r.map((a) => a.x + a.w)) - x, h: Math.max(...r.map((a) => a.y + a.h)) - y };
}
let wireEl = [];
function drawWires() {
  Wd.querySelectorAll(".k-wl").forEach((n) => n.remove());
  const keep = Wd.style.transform; Wd.style.transform = "none"; // measure at natural scale
  const W0 = Wd.getBoundingClientRect(), svg = $("wires");
  const paths = WIRES.map(([from, css, to, out, into, t]) => {
    const e = bw(from).querySelector(css).getBoundingClientRect(), x = e.left - W0.left, y = e.top - W0.top, f = rect[from], b = rect[to];
    // Start on the edge of the source board, aligned with the triggering element.
    const p = out === "r" ? [f.x + f.w, y + e.height / 2] : out === "l" ? [f.x, y + e.height / 2] : out === "t" ? [x + e.width / 2, f.y] : [b.x + b.w * 0.82, f.y + f.h];
    const q = into === "l" ? [b.x, out === "l" ? b.y + b.h * 0.86 : Math.max(b.y + 90, Math.min(b.y + b.h - 90, p[1]))] : [b.x + b.w * 0.82, b.y];
    const k = out === "t" ? 130 : out === "l" ? 150 : Math.max(50, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.45);
    const c1 = out === "r" ? [p[0] + k, p[1]] : out === "l" ? [p[0] - k, p[1]] : [p[0], p[1] + (out === "t" ? -k : k)], c2 = into === "l" ? [q[0] - k, q[1]] : [q[0], q[1] - k];
    const mid = [0, 1].map((i) => 0.125 * (p[i] + q[i]) + 0.375 * (c1[i] + c2[i]));
    const l = document.createElement("div"); l.className = "k-wl"; l.textContent = t; l.style.left = mid[0] + "px"; l.style.top = mid[1] + "px"; Wd.append(l); l._gap = out === "r" ? q[0] - p[0] : out === "b" ? (q[1] - p[1]) * 1.6 : 1e4;
    return `<path d="M${p} C${c1} ${c2} ${q}" marker-end="url(#wA)" marker-start="url(#wD)"/>`;
  });
  Wd.style.transform = keep;
  svg.innerHTML = `<defs><marker id="wA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M1 1 9 5 1 9" stroke="currentColor" stroke-width="1.8" fill="none"/></marker><marker id="wD" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4.5" markerHeight="4.5"><circle cx="5" cy="5" r="4.5" fill="currentColor"/></marker></defs>${paths.join("")}`;
  wireEl = [...Wd.querySelectorAll(".k-wl")].map((el) => ({ el, need: el.offsetWidth + 22, gap: el._gap }));
}

/* ---------- Camera ---------- */
const cam = { x: 0, y: 0, z: 0.2 };
let anim = 0;
function paint() {
  const { x, y, z } = cam, k = 1 / z;
  Wd.style.transform = `translate(${x}px,${y}px) scale(${z})`;
  for (const l of labs) { const w = l.w * z, hide = l.s ? w < 60 : w < 96 || l.v * z < 24; l.el.style.display = hide ? "none" : ""; if (!hide) { l.el.style.transform = `scale(${k})`; l.el.style.maxWidth = w + "px"; } }
  $("wires").style.strokeWidth = Math.min(2, 0.9 + z * 4) * k;
  for (const w of wireEl) { w.el.style.transform = `translate(-50%,-50%) scale(${k})`; w.el.style.visibility = z < 0.2 || w.need > w.gap * z ? "hidden" : ""; }
  const t = $("zval"); if (t) t.textContent = Math.round(z * 100) + "%";
  S.cam = { ...cam };
  boxes();
}
const clampZ = (z) => Math.max(0.04, Math.min(3, z));
function goal(r, max = 1.1) {
  const low = slim.matches ? 118 : 74, w = V.clientWidth, h = V.clientHeight - low, m = Math.min(56, w * 0.06), z = clampZ(Math.min((w - 2 * m) / r.w, (h - 2 * m - 12) / r.h, max));
  return { z, x: (w - r.w * z) / 2 - r.x * z, y: (h - r.h * z) / 2 - r.y * z + 14 };
}
function fly(r, max) {
  const g = goal(r, max), a = { ...cam }, w = V.clientWidth / 2, h = V.clientHeight / 2;
  cancelAnimationFrame(anim);
  if (calm.matches || document.hidden) { Object.assign(cam, g); return paint(); }
  const from = { cx: (w - a.x) / a.z, cy: (h - a.y) / a.z, l: Math.log(a.z) }, to = { cx: (w - g.x) / g.z, cy: (h - g.y) / g.z, l: Math.log(g.z) }, t0 = performance.now();
  const dz = to.l - from.l;
  const step = (now) => {
    const t = Math.min(1, (now - t0) / 480), e = 1 - (1 - t) ** 3, z = Math.exp(from.l + dz * e);
    const u = Math.abs(dz) < 0.02 ? e : (1 / a.z - 1 / z) / (1 / a.z - 1 / g.z); // keep the path to the target straight while zooming
    cam.z = z; cam.x = w - (from.cx + (to.cx - from.cx) * u) * z; cam.y = h - (from.cy + (to.cy - from.cy) * u) * z;
    if (t === 1) Object.assign(cam, g);
    paint();
    if (t < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}
function zoomAt(f, px = V.clientWidth / 2, py = V.clientHeight / 2) {
  cancelAnimationFrame(anim);
  const z = clampZ(cam.z * f), k = z / cam.z;
  cam.x = px - (px - cam.x) * k; cam.y = py - (py - cam.y) * k; cam.z = z;
  paint();
}

/* ---------- Selection and trace ---------- */
let hover = null;
const elOf = (s) => !s ? null : s.k === "cmp" ? bw(s.b)?.querySelectorAll("[data-c]")[s.i] : s.k === "board" ? bw(s.id)?.querySelector(".k-brd") : null;
const cmpName = (id) => `${id} ${CMP[id].n}`;
function boxes() {
  const o = V.getBoundingClientRect(), out = [];
  const add = (e, cls, t = "") => { if (!e) return; const r = e.getBoundingClientRect(); if (r.right < o.left - 50 || r.left > o.right + 50 || r.bottom < o.top - 50 || r.top > o.bottom + 50) return; out.push(`<div class="k-bx ${cls}" style="left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px">${cls === "s" ? "<i></i><i></i>" : ""}${t ? `<span>${t}</span>` : ""}</div>`); };
  if (S.trace) Wd.querySelectorAll(".k-bw.hit .k-brd").forEach((e) => add(e, "t"));
  else {
    if (S.sel?.k === "cmp") Wd.querySelectorAll(`.k-bw.t-scr [data-c="${S.sel.id}"]`).forEach((e) => add(e, "a"));
    const e = elOf(S.sel);
    if (e) add(e, "s", S.sel.k === "cmp" ? `${cmpName(S.sel.id)} · ${Math.round(e.offsetWidth)} × ${Math.round(e.offsetHeight)}` : "");
    if (hover && hover !== e && Wd.contains(hover)) add(hover, "h", hover.dataset.c ? cmpName(hover.dataset.c) : "");
  }
  $("ov").innerHTML = out.join("");
}
const boardId = (k) => BOARDS[k].ref || BOARDS[k].id;
function markTrace() {
  const on = !!S.trace;
  Wd.classList.toggle("tr", on);
  $("imp").hidden = !on;
  if (!on) return boxes();
  const i = impact(S.trace), set = new Set([...i.req, ...i.br, ...i.scr, ...i.op, ...i.tc, S.trace]), br = /^(REQ|BR)/.test(S.trace) ? i.br : [];
  const cmps = Object.keys(CMP).filter((c) => CMP[c].br.some((b) => br.includes(b)));
  cmps.forEach((c) => set.add(c));
  Wd.querySelectorAll(".k-doc [data-id]").forEach((n) => n.classList.toggle("hit", set.has(n.dataset.id)));
  Object.keys(BOARDS).forEach((k) => bw(k).classList.toggle("hit", set.has(boardId(k)) || (!BOARDS[k].kind && !!bw(k).querySelector("[data-id].hit") && k !== "jejak") || k === "jejak"));
  const n = (l, t) => (l.length ? `${l.length} ${t}` : "");
  $("imp").innerHTML = `<span>Dampak ${S.trace}: ${[n(i.scr, "layar"), n(i.op, "operasi"), n(i.tc, "tes"), n(cmps, "komponen")].filter(Boolean).join(", ")}</span>${kb("", "scan", "fithit", "", { "aria-label": "Tampilkan semua yang terdampak", title: "Tampilkan semua yang terdampak" })}${kb("", "x", "untrace", "", { "aria-label": "Tutup jejak", title: "Tutup jejak (Esc)" })}`;
  boxes();
}
function select(s, { to = false } = {}) {
  S.sel = s;
  if (s?.k === "cmp") { const n = elOf(s); if (n) S.st[s.id] = stateOf(s.id, n); }
  const tr = s?.k === "id" ? s.id : "";
  if (tr !== S.trace) { S.trace = tr; markTrace(); }
  Wd.querySelectorAll(".k-bw.on").forEach((n) => n.classList.remove("on"));
  const b = s?.k === "board" ? s.id : s?.k === "cmp" ? s.b : "";
  if (b) bw(b).classList.add("on");
  drawTree(); drawInsp(); boxes();
  if (to && b) fly(rect[b]);
  if (s?.k === "board") try { history.replaceState(null, "", "#" + s.id); } catch (e) { /* some viewers forbid changing the address */ }
}
/* Pick the example state that matches the clicked element. */
function stateOf(id, n) {
  const has = (c) => n.classList.contains(c), txt = n.textContent, l = CMP[id].states;
  const s = { "CMP-01": n.disabled ? "Nonaktif" : "", "CMP-02": has("bad") ? "Salah" : n.querySelector(":disabled") ? "Nonaktif" : "", "CMP-04": n.querySelector(".z:not(.a)") ? l[0] : n.querySelector(".a") ? l[1] : l[2], "CMP-05": has("out") ? "Habis" : n.querySelector(".one") ? "Sisa 1" : l[0], "CMP-06": has("unpaid") ? l[0] : has("booked") ? l[1] : has("out") ? l[2] : has("late") ? l[3] : has("wait") ? l[5] : has("back") ? l[4] : l[0], "CMP-07": l.find((x) => txt.startsWith(x)), "CMP-08": n.querySelector(".cut") ? l[1] : l[0], "CMP-09": n.querySelector(":disabled") ? l[3] : has("on") ? l[2] : l[0], "CMP-10": has("net") ? l[1] : has("empty") ? l[3] : txt.includes("keburu") ? l[2] : l[0], "CMP-12": has("on") ? l[2] : l[0] }[id];
  return Math.max(0, l.indexOf(s));
}
/* Turn any ID into the right selection. */
function open(id, opt) {
  if (BOARDS[id]) return select({ k: "board", id }, opt);
  if (/^SCR/.test(id)) return select({ k: "board", id: id.toLowerCase() }, { to: true });
  if (/^CMP/.test(id)) { const n = Wd.querySelector(`.k-bw.t-scr [data-c="${id}"]`) || Wd.querySelector(`[data-c="${id}"]`), b = n.closest(".k-bw"); return select({ k: "cmp", id, b: b.dataset.b, i: [...b.querySelectorAll("[data-c]")].indexOf(n) }, opt); }
  select({ k: "id", id });
}
function hitOf(t) {
  const l = t.closest(".k-lab"); if (l) return SECS[l.dataset.go] ? { k: "sec", id: l.dataset.go } : { k: "board", id: l.dataset.go };
  const w = t.closest(".k-bw"); if (!w) return null;
  const b = w.dataset.b, kind = BOARDS[b].kind, c = t.closest("[data-c]"), id = t.closest("[data-id]");
  if (c && kind) return { k: "cmp", id: c.dataset.c, b, i: [...w.querySelectorAll("[data-c]")].indexOf(c) };
  if (id && !(kind === "op" && !t.closest(".k-id"))) return /^(SCR|CMP)/.test(id.dataset.id) ? { k: "go", id: id.dataset.id } : { k: "id", id: id.dataset.id };
  return { k: "board", id: b };
}

/* ---------- Pointer and keyboard ---------- */
const ptr = new Map();
let moved = 0, pinch = 0, tap = { t: 0, x: 0, y: 0 };
V.addEventListener("wheel", (e) => {
  e.preventDefault();
  const o = V.getBoundingClientRect(), k = e.deltaMode === 1 ? 18 : 1;
  if (e.ctrlKey || e.metaKey) return zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * k)) * 0.011), e.clientX - o.left, e.clientY - o.top);
  cancelAnimationFrame(anim);
  cam.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k; cam.y -= (e.shiftKey ? 0 : e.deltaY) * k; hover = null; paint();
}, { passive: false });
V.addEventListener("pointerdown", (e) => {
  if (e.target.closest("#dock, #imp")) return;
  V.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 1) moved = 0; else { moved = 99; pinch = gap2(); }
  cancelAnimationFrame(anim);
});
const gap2 = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
V.addEventListener("pointermove", (e) => {
  const was = ptr.get(e.pointerId), o = V.getBoundingClientRect();
  if (!was) { if (e.pointerType !== "mouse" || S.tool === "h" || S.trace) return; const h = hitOf(e.target), n = h?.k === "cmp" ? elOf(h) : h?.k === "board" ? bw(h.id).querySelector(".k-brd") : null; if (n !== hover) { hover = n; boxes(); } return; }
  const dx = e.clientX - was[0], dy = e.clientY - was[1];
  moved += Math.abs(dx) + Math.abs(dy);
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) { const g = gap2(), [a, b] = [...ptr.values()]; cam.x += dx / 2; cam.y += dy / 2; if (pinch) zoomAt(g / pinch, (a[0] + b[0]) / 2 - o.left, (a[1] + b[1]) / 2 - o.top); pinch = g; return; }
  if (moved < 5) return;
  V.classList.add("drag"); hover = null; cam.x += dx; cam.y += dy; paint();
});
const lift = (e) => {
  if (!ptr.delete(e.pointerId)) return;
  V.classList.remove("drag");
  if (ptr.size || moved >= 5 || e.type === "pointercancel") return;
  const t = document.elementFromPoint(e.clientX, e.clientY);
  if (!t || !V.contains(t)) return;
  const h = hitOf(t), now = performance.now(), twice = now - tap.t < 360 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 14;
  tap = { t: twice ? 0 : now, x: e.clientX, y: e.clientY };
  if (twice) { const b = h && (h.k === "cmp" ? h.b : h.k === "board" ? h.id : h.k === "sec" ? h.id : ""); if (b) fly(rect[b]); return; }
  if (S.tool === "h") return;
  if (!h) select(null); else if (h.k === "go") open(h.id); else if (h.k === "sec") { select(h); fly(rect[h.id]); } else select(h);
};
V.addEventListener("pointerup", lift); V.addEventListener("pointercancel", lift);
V.addEventListener("pointerleave", () => { if (hover) { hover = null; boxes(); } });
Wd.addEventListener("mousedown", (e) => { e.preventDefault(); document.body.classList.remove("kbd"); V.focus({ preventScroll: true }); });
Wd.addEventListener("click", (e) => e.preventDefault(), true);
const setTool = (t) => { S.tool = t; V.classList.toggle("pan", t === "h"); hover = null; boxes(); drawDock(); };
function fitSel() { const s = S.sel; if (S.trace) return fly(union(Object.keys(BOARDS).filter((k) => bw(k).classList.contains("hit") && k !== "jejak"))); const e = elOf(s); if (!e) return fly(rect.all); const o = Wd.getBoundingClientRect(), r = e.getBoundingClientRect(); fly({ x: (r.left - o.left) / cam.z, y: (r.top - o.top) / cam.z, w: r.width / cam.z, h: r.height / cam.z }, 2.2); }
document.addEventListener("keydown", (e) => {
  document.body.classList.add("kbd");
  if (S.mode !== "canvas" || e.ctrlKey || e.metaKey || e.altKey || $("dlg").open) return;
  const a = document.activeElement, free = a === document.body || a === V;
  if (e.key === "Escape") { if (document.body.classList.contains("tree")) return tree(false); if (S.trace) return select(null); if (free) return select(null); }
  if (!free) return;
  const mv = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
  const does = { "+": () => zoomAt(1.25), "=": () => zoomAt(1.25), "-": () => zoomAt(0.8), 0: () => zoomAt(1 / cam.z), 1: () => fly(rect.all), 2: fitSel, v: () => setTool("v"), h: () => setTool("h"), f: () => { S.wires = !S.wires; wiresOn(); } }[e.key.toLowerCase()];
  if (mv) { cancelAnimationFrame(anim); cam.x += mv[0]; cam.y += mv[1]; paint(); e.preventDefault(); } else if (does) { does(); e.preventDefault(); }
});
const wiresOn = () => { Wd.classList.toggle("nw", !S.wires); drawDock(); };
function drawDock() {
  put($("dock"), kb("", "mouse-pointer-2", "toolv", S.tool === "v" ? "on" : "", { "aria-label": "Pilih", title: "Pilih (V)", "aria-pressed": String(S.tool === "v") }) + kb("", "hand", "toolh", S.tool === "h" ? "on" : "", { "aria-label": "Geser", title: "Geser (H)", "aria-pressed": String(S.tool === "h") }) + kb("Alur", "spline", "wires", S.wires ? "on" : "", { title: "Tampilkan alur antar-layar (F)", "aria-pressed": String(S.wires) }) + "<hr>" + kb("", "minus", "out", "opt", { "aria-label": "Perkecil", title: "Perkecil (−)" }) + `<button type="button" class="k-b z" data-k="full" title="Ukuran asli (0)" id="zval">${Math.round(cam.z * 100)}%</button>` + kb("", "plus", "in", "opt", { "aria-label": "Perbesar", title: "Perbesar (+)" }) + "<hr>" + kb("", "maximize", "all", "", { "aria-label": "Tampilkan semua", title: "Tampilkan semua (1)" }));
}

/* ---------- Left panel ---------- */
const INDEX = [
  ...Object.entries(BOARDS).filter(([, b]) => !b.ref).map(([k, b]) => ({ key: k, id: b.id && b.kind !== "op" ? b.id : "", t: b.n })),
  ...REQS.map((r) => ({ key: r.id, id: r.id, t: r.t })), ...RULES.map((r) => ({ key: r.id, id: r.id, t: r.n, q: r.t })), ...TESTS.map((r) => ({ key: r.id, id: r.id, t: r.t })),
  ...[...Object.keys(TOK), ...Object.keys(DIM)].map((k) => ({ key: "tok:" + k, id: "", t: k })),
];
let opened = null;
function drawTree() {
  const q = $("find").value.trim().toLowerCase(), cur = S.sel?.k === "board" ? S.sel.id : S.sel?.k === "cmp" ? S.sel.b : "", sec = Object.keys(SECS).find((k) => SECS[k].rows.flat().includes(cur)) || (S.sel?.k === "sec" && S.sel.id);
  const row = (key, id, t, on) => `<button type="button" class="k-row${on ? " on" : ""}" data-k="open:${key}"${on ? ' aria-current="true"' : ""}>${id ? `<small>${id}</small>` : ""}<span>${esc(t)}</span></button>`;
  if (q) { const r = INDEX.filter((x) => (x.id + " " + x.t + " " + (x.q || "")).toLowerCase().includes(q)).slice(0, 24); return put($("list"), r.map((x) => row(x.key, x.id, x.t.length > 74 ? x.t.slice(0, 72) + "…" : x.t)).join("") || "<p>Tidak ada yang cocok. Coba “jaminan”, “BR-02”, atau “tombol”.</p>"); }
  opened ||= new Set(["penyewa", "konter"]);
  if (sec) opened.add(sec);
  put($("list"), Object.entries(SECS).map(([k, s]) => `<details${opened.has(k) ? " open" : ""} data-sec="${k}"><summary data-t="sec:${k}">${ic("chevron-right")}${s.n}</summary>${s.rows.flat().map((b) => row(b, BOARDS[b].kind === "op" ? "" : BOARDS[b].id, BOARDS[b].n, b === cur)).join("")}</details>`).join(""));
}
$("list").addEventListener("toggle", (e) => { const k = e.target.dataset?.sec; if (k) e.target.open ? opened.add(k) : opened.delete(k); }, true);
$("list").addEventListener("click", (e) => { const s = e.target.closest("summary"); if (s) { const d = s.parentElement; if (!d.open) fly(rect[d.dataset.sec]); } });
$("find").addEventListener("input", drawTree);
$("find").addEventListener("keydown", (e) => { if (e.key === "Enter") $("list").querySelector(".k-row")?.click(); if (e.key === "Escape" && e.target.value) { e.target.value = ""; drawTree(); e.stopPropagation(); } });
const tree = (on) => { if (!slim.matches) { document.body.classList.toggle("notree"); $("tbtn").setAttribute("aria-expanded", !document.body.classList.contains("notree")); return; } document.body.classList.toggle("tree", on); $("tbtn").setAttribute("aria-expanded", on); if (on) $("find").focus(); };

/* ---------- Inspector ---------- */
const idBtn = (id) => `<button type="button" class="k-id" data-k="open:${id}">${id}</button>`;
const ids = (t, l) => (l.length ? `<section><h3>${t}</h3><div class="k-ids">${l.map(idBtn).join("")}</div></section>` : "");
const head = (id, t, p) => `<header>${id ? `<span class="k-id">${id}</span>` : ""}<h2>${t}</h2><p class="m">${p}</p></header>`;
function pTokens() {
  return ["Token desain", `<div class="k-in">${head("", "Token desain", "Ubah satu nilai, dan semua layar di kanvas ikut berubah. Klik komponen untuk melihat tokennya saja.")}${tokActs()}<section><h3>Ukuran</h3>${Object.keys(DIM).map(tokRowEd).join("")}</section><section><h3>Warna, tema ${S.theme ? "gelap" : "terang"}</h3>${Object.keys(TOK).map(tokRowEd).join("")}</section></div>`];
}
function pCmp(id) {
  const c = CMP[id], k = Math.min(S.st[id] || 0, c.states.length - 1), s = c.states[k], uses = [...Wd.querySelectorAll(`.k-bw.t-scr:not([data-b$="d"]) [data-c="${id}"]`)], at = [...new Set(uses.map((n) => boardId(n.closest(".k-bw").dataset.b)))].sort();
  const dirty = c.tok.some(changed), view = (w, st = "") => `<div class="lr k-cell" style="width:${c.w}px;zoom:${Math.min(1, w / c.w).toFixed(3)};${st}">${c.demo(s)}</div>`;
  const pre = dirty ? `<div class="k-cmp"><div>${view(116, esc(vars(baseVal, S.theme)))}<small>Sebelum</small></div><div>${view(116)}<small>Sesudah</small></div></div>` : view(id === "CMP-01" ? 210 : 254);
  return [cmpName(id), `<div class="k-in">${head(id, c.n, c.use)}<section><div class="k-pre" aria-hidden="true">${pre}</div></section>${c.states.length > 1 ? `<section><h3>Keadaan</h3><div class="k-st">${c.states.map((x, i) => `<button type="button" class="${i === k ? "on" : ""}" data-k="state:${id}:${i}" aria-pressed="${i === k}">${x}</button>`).join("")}</div></section>` : ""}<section><h3>Token yang dipakai</h3>${c.tok.map(tokRowEd).join("")}</section>${tokActs()}${at.length ? ids(`Dipakai ${uses.length} kali di`, at) : ""}${ids("Terikat aturan", c.br)}</div>`];
}
function pScr(k) {
  const id = boardId(k), s = SCREENS[id], i = impact(id), used = [...new Set([...bw(k).querySelectorAll("[data-c]")].map((n) => n.dataset.c))].sort();
  return [`${id} ${s.n}`, `<div class="k-in">${head(id, s.n, s.job)}<div class="k-act">${kb("Putar dari sini", "play", "play:" + id, "go")}${kb("Lihat dampak", "crosshair", "trace:" + id, "ln")}</div><section><h3>Pelaku</h3><p>${s.who}</p></section><section><h3>Jalan keluar bila gagal</h3><p>${s.back}</p></section>${ids("Operasi", i.op)}${ids("Aturan", i.br)}${ids("Tes", i.tc)}${ids("Komponen", used)}</div>`];
}
function pOp(id) {
  const o = OPS[id], n = S.ex[id] || 0, e = EX[id][n], r = runEx(e), i = impact(id), bad = r.status >= 400;
  return [id, `<div class="k-in">${head("", id, o.t)}<section><h3>Coba ke server tiruan</h3><div class="k-st">${EX[id].map((x, j) => `<button type="button" class="${j === n ? "on" : ""}" data-k="ex:${id}:${j}" aria-pressed="${j === n}">${x.t}</button>`).join("")}</div></section><section><h3>Permintaan, sebagai ${ROLE[e.req.role].toLowerCase()}</h3>${code(reqLine(e.req).replace(/([?&])/g, "\n  $1") + (e.req.body && Object.keys(e.req.body).length ? "\n\n" + pretty(e.req.body) : ""))}</section><section><h3>Jawaban <span class="k-res${bad ? " bad" : ""}">${r.status}</span></h3>${bad ? `<p style="padding-bottom:8px">${ERR[r.body.code]}</p>` : ""}${code(r.body)}</section>${ids("Layar", i.scr)}${ids("Aturan", i.br)}${ids("Tes", i.tc)}</div>`];
}
function pId(id) {
  if (OPS[id]) return pOp(id);
  const i = impact(id), k = kindOf(id), x = [...REQS, ...RULES, ...TESTS].find((r) => r.id === id), t = k === "Aturan" ? x.n : x.t, res = RESULT.find((r) => r.id === id);
  const more = k === "Kebutuhan" ? `<section><h3>Contoh</h3><p>${x.ok}</p></section><section><h3>Bila gagal</h3><p>${x.no}</p></section>` : k === "Tes" ? `<section><h3>Hasil terakhir</h3><p>${res.pass ? "Lolos terhadap server tiruan." : "Gagal terhadap server tiruan."}</p></section>${kb("Jalankan ulang semua tes", "rotate-ccw", "rerun", "ln")}` : "";
  const op = OPEN.filter((o) => o.ids.includes(id));
  return [`${id} ${t}`, `<div class="k-in">${head(id, t, k === "Aturan" ? x.t : k === "Kebutuhan" ? x.who : "Tes penerimaan, dijalankan dari data awal yang baru.")}${more}${op.map((o) => `<section><h3>Belum diputuskan</h3><p>${o.q}</p><p class="m">Sementara: ${o.a}</p></section>`).join("")}${k !== "Kebutuhan" ? ids("Kebutuhan", i.req) : ""}${k !== "Aturan" ? ids("Aturan", i.br) : ""}${ids("Layar", i.scr)}${ids("Operasi", i.op)}${k !== "Tes" ? ids("Tes", i.tc) : ""}</div>`];
}
function pSec(k) {
  const s = SECS[k];
  return [s.n, `<div class="k-in">${head("", s.n, `${s.rows.flat().length} papan`)}<section><h3>Dihasilkan oleh skill</h3><p>${s.skill}</p></section><section><h3>Berkas</h3><p>${s.file}</p></section>${kb("Buka " + s.file, "file-text", "file:" + s.file, "ln")}</div>`];
}
function drawInsp() {
  const s = S.sel, b = s?.k === "board" && BOARDS[s.id];
  const [t, h] = !s ? pTokens() : s.k === "cmp" ? pCmp(s.id) : s.k === "id" ? pId(s.id) : s.k === "sec" ? pSec(s.id) : b.kind === "scr" ? pScr(s.id) : b.kind === "op" ? (b.id ? pOp(b.id) : pSec("kontrak")) : b.kind === "cmp" ? pCmp(b.id) : ["warna", "huruf", "bentuk"].includes(s.id) ? pTokens() : pSec(Object.keys(SECS).find((k) => SECS[k].rows.flat().includes(s.id)));
  put($("insp"), `<button type="button" id="grab" data-k="sheet" aria-expanded="${document.body.classList.contains("sheet")}"><span>${esc(t)}</span>${ic("chevron-up")}</button>${h}`);
}
const I = $("insp");
I.addEventListener("input", (e) => {
  const t = e.target.dataset.t; if (!t) return;
  if (e.target.type === "range") { setTok(t, +e.target.value); e.target.parentElement.querySelector("output").value = e.target.value + " px"; return boxes(); }
  const k = t.replace("hex:", ""), v = e.target.value.trim(), good = isHex(v), box = e.target.closest(".k-tk");
  if (t.startsWith("hex:")) e.target.setAttribute("aria-invalid", String(!good));
  if (!good) return;
  setTok(k, v.toLowerCase());
  if (t.startsWith("hex:")) box.querySelector("[type=color]").value = v; else box.querySelector(".k-hex").value = v.toUpperCase();
  const p = TOK[k][3], c = p && contrast(v, tokVal(p)), n = box.querySelector("small");
  if (c) { n.textContent = conText(c); n.classList.toggle("bad", c < 4.5); }
});
I.addEventListener("change", (e) => { if (e.target.dataset.t) commitTok(); });

/* ---------- Files ---------- */
function drawFiles() {
  put($("dlg"), `<header><h2 id="dlgT">Berkas blueprint</h2>${kb("Salin", "copy", "copyfile", "ln")}${kb("", "x", "closedlg", "", { "aria-label": "Tutup" })}</header><div><nav aria-label="Berkas">${Object.keys(FILES).map((f) => `<button type="button" class="k-b${f === S.file ? " on" : ""}" data-k="file:${f}"${f === S.file ? ' aria-current="true"' : ""}>${f}</button>`).join("")}</nav><pre tabindex="0">${esc(FILES[S.file]())}</pre></div>`);
}
async function clip(text, what) {
  try { await navigator.clipboard.writeText(text); say(what + " disalin."); return true; } catch (e) { say("Peramban menolak menyalin."); return false; }
}
const flash = async (b, p) => { const ok = await p, s = b.querySelector("span"), was = s.textContent; s.textContent = ok ? "Tersalin" : "Gagal menyalin"; setTimeout(() => { s.textContent = was; }, 1400); };

/* ---------- Studio controls ---------- */
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-k]"); if (!b) { if (document.body.classList.contains("tree") && !e.target.closest("#tree, #tbtn")) tree(false); return; }
  const [a, x, y] = b.dataset.k.split(/:(.*)/s).filter(Boolean).flatMap((v, i) => (i && /^(state|ex):/.test(b.dataset.k) ? v.split(":") : [v]));
  const run = {
    toolv: () => setTool("v"), toolh: () => setTool("h"), wires: () => { S.wires = !S.wires; wiresOn(); }, in: () => zoomAt(1.25), out: () => zoomAt(0.8), full: () => zoomAt(1 / cam.z), all: () => fly(rect.all),
    fithit: fitSel, untrace: () => select(null), sheet: () => { const on = document.body.classList.toggle("sheet"); b.setAttribute("aria-expanded", on); },
    open: () => { if (slim.matches) tree(false); if (x.startsWith("tok:")) { select(null); const n = I.querySelector(`[data-t="${x.slice(4)}"]`); if (slim.matches) document.body.classList.add("sheet"); n?.scrollIntoView({ block: "center" }); n?.focus(); } else open(x, { to: true }); },
    trace: () => { S.sel = { k: "board", id: x.toLowerCase() }; S.trace = x; markTrace(); say($("imp").textContent); },
    state: () => { S.st[x] = +y; drawInsp(); }, ex: () => { S.ex[x] = +y; drawInsp(); },
    undo: () => { S.tok = S.undo.pop(); paintTokens(); commitTok(); }, reset: () => { S.undo.push(copy(S.tok)); S.tok = {}; paintTokens(); commitTok(); },
    copytok: () => flash(b, clip(JSON.stringify(Object.fromEntries(Object.entries(S.tok).map(([k, v]) => [k, Array.isArray(v) ? { light: v[0], dark: v[1] } : { value: v, unit: "px" }])), null, 2), "Token yang berubah")),
    rerun: () => { RESULT = runTests(); refreshBoards(["tes"]); drawInsp(); say(RESULT.filter((r) => r.pass).length + " tes lolos."); },
    file: () => { S.file = x; drawFiles(); if (!$("dlg").open) $("dlg").showModal(); $("dlg").querySelector("pre").scrollTop = 0; }, copyfile: () => flash(b, clip(FILES[S.file](), S.file)), closedlg: () => $("dlg").close(),
    play: () => { const s = FX[x](); P = { ...s, log: [], keys: {}, n: 0, drop: false, sc: "", mine: s.r.booking?.code || "", last: null }; P.dev = s.dev; setMode("play"); },
    dev: () => { P.dev = x; drawPlay(); }, sc: () => startScene(x), help: () => HELP[x](), role: () => act("c", "role", x), nextday: () => jump(day(P.db.today) + 1), drop: () => { P.drop = !P.drop; drawSide(); },
  }[a];
  run?.();
});
$("dlg").addEventListener("click", (e) => { if (e.target === $("dlg")) $("dlg").close(); });
$("tbtn").innerHTML = ic("panel-left"); $("tbtn").onclick = () => tree(!document.body.classList.contains("tree"));
$("files").innerHTML = ic("file-text") + "<span>Berkas</span>"; $("files").title = "Berkas blueprint"; $("files").dataset.k = "file:PRD.md";
const drawTheme = () => { $("theme").innerHTML = ic(S.theme ? "moon" : "sun") + `<span>Produk ${S.theme ? "gelap" : "terang"}</span>`; $("theme").title = "Ganti tema produk, bukan tema studio"; };
$("theme").onclick = () => { S.theme = S.theme ? 0 : 1; paintTokens(); drawTheme(); refreshBoards(["warna"]); drawInsp(); };
$("mCanvas").onclick = () => setMode("canvas"); $("mPlay").onclick = () => setMode("play");

let stale = false; // boards need measuring again if fonts finished loading while the canvas was hidden
function setMode(m) {
  S.mode = m;
  document.body.classList.toggle("play", m === "play"); document.body.classList.remove("sheet", "tree");
  for (const [n, k] of [["mCanvas", "canvas"], ["mPlay", "play"]]) { $(n).classList.toggle("on", m === k); $(n).setAttribute("aria-pressed", m === k); }
  if (m === "play") { if (!P) return startScene("rebutan"); drawPlay(); } else { if (stale) { stale = false; arrange(); Object.assign(cam, goal(home())); } drawInsp(); paint(); }
}

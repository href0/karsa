/* Studio engine: canvas, selection, inspector, impact trace, token edits and prototype stage.
   It holds no product content. A project hands over its content once with Studio.define(). See README.md. */
const Studio = (() => {
  const MIN = 4.5; // contrast target for text, WCAG AA
  let X = { lang: "en", tokens: { color: {}, dimension: {} }, items: {}, trace: [], components: {}, boards: {}, sections: {}, bands: [] }, T = STUDIO_TEXT.en;
  let boardOf = {};

  /* Studio state (S) and prototype state (P). Plain JSON so a session can be restored. */
  const S = { mode: "canvas", theme: 0, tok: {}, undo: [], sel: null, trace: "", back: null, wires: true, tool: "v", st: {}, ex: {}, file: "", cam: null };
  let P = null;

  /* ---------- Helpers without a page ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const attr = (o) => Object.entries(o).map(([k, v]) => (v === false || v == null || v === "" ? "" : v === true ? ` ${k}` : ` ${k}="${esc(v)}"`)).join("");
  const copy = (o) => JSON.parse(JSON.stringify(o));
  const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${STUDIO_ICONS[n] || ""}</svg>`;
  const flat = (v) => v === null || typeof v !== "object";
  function pretty(v, ind = "") {
    if (flat(v)) return JSON.stringify(v);
    const arr = Array.isArray(v), ent = arr ? v.map((x) => ["", x]) : Object.entries(v), key = (k) => (arr ? "" : JSON.stringify(k) + ": ");
    if (!ent.length) return arr ? "[]" : "{}";
    if (ent.every(([, x]) => flat(x)) && (arr || ent.length <= 4)) {
      const one = (arr ? "[" : "{ ") + ent.map(([k, x]) => key(k) + JSON.stringify(x)).join(", ") + (arr ? "]" : " }");
      if (one.length < 50) return one;
    }
    const n = ind + "  ";
    return (arr ? "[" : "{") + "\n" + ent.map(([k, x]) => n + key(k) + pretty(x, n)).join(",\n") + "\n" + ind + (arr ? "]" : "}");
  }
  const code = (v) => `<pre class="k-code">${esc(typeof v === "string" ? v : pretty(v))}</pre>`;
  const plain = (html) => html.replace(/&(?:amp|lt|gt|quot|#39);/g, (c) => ({ "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" })[c]);
  const chip = (id, t = id) => `<span class="k-id" data-id="${esc(id)}">${esc(t)}</span>`;
  const chips = (ids) => ids.map((i) => chip(i)).join(" ");

  /* Colors and sizes. A changed token lives in S.tok until it is reset. */
  const COLOR = () => X.tokens.color, DIM = () => X.tokens.dimension;
  const themeOf = (c, d) => (d ? c.dark : c.light);
  const baseVal = (k, d = S.theme) => (COLOR()[k] ? themeOf(COLOR()[k], d) : DIM()[k].value);
  const tokVal = (k, d = S.theme) => (COLOR()[k] ? (S.tok[k] && S.tok[k][d]) || baseVal(k, d) : S.tok[k] ?? baseVal(k));
  const changed = (k) => S.tok[k] !== undefined;
  const cssName = (t) => "--" + t.replace(/\./g, "-");
  const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const isHex = (s) => /^#[0-9a-f]{6}$/i.test(s);
  const dec = (n) => String(n).replace(".", T.decimal);
  const vars = (get, d) => Object.keys(COLOR()).map((k) => `${cssName(k)}:${get(k, d)}`).join(";") + ";" + Object.keys(DIM()).map((k) => `${cssName(k)}:${get(k)}px`).join(";");
  /* A color names what it is used with: `on` for one other color, or `pairs` with a target for each. */
  const pairsOf = (k) => COLOR()[k].pairs || (COLOR()[k].on ? [{ on: COLOR()[k].on, min: MIN }] : []);
  const ratio = (k, on, d) => contrast(tokVal(k, d), tokVal(on, d));
  const tight = (k, d) => pairsOf(k).map((p) => ({ ...p, r: ratio(k, p.on, d) })).sort((a, b) => a.r / a.min - b.r / b.min)[0]; // the pair closest to its target, or below it
  const allPairs = () => { const seen = new Set(); return Object.keys(COLOR()).flatMap((k) => pairsOf(k).map((p) => ({ k, ...p }))).filter(({ k, on, min }) => { const key = [k, on].sort().join(" ") + min; return !seen.has(key) && seen.add(key); }); };
  const times = (r) => `${dec((Math.floor(r * 10 + 1e-6) / 10).toFixed(1))} : 1`; // rounded down, so a shown value never claims more than was measured

  /* Relations. X.trace is a list of rows, each a list of IDs that belong together. */
  const kindOf = (id) => X.items[id]?.kind || (X.components[id] ? "cmp" : "");
  function impact(id) {
    const all = X.trace.filter((r) => r.includes(id)).flat(), of = (kind) => [...new Set(all.filter((x) => kindOf(x) === kind))].sort();
    return { req: of("req"), br: of("br"), scr: of("scr"), op: of("op"), tc: of("tc") };
  }

  /* Links that are not there. TRACEABILITY.md, or X.trace, is the only source, as for the impact view. X.leftOut holds
     the IDs left out on purpose with their reason (HTML), X.unknown the IDs that a file names and none defines. */
  const LINKED = ["req", "br", "scr", "op", "tc"];
  let G = { lost: [], loose: [], untested: [], left: [] }, uses = [];
  function gaps() {
    const own = Object.keys(X.items).filter((id) => LINKED.includes(kindOf(id))), traced = new Set(X.trace.filter((r) => r.length > 1).flat()), left = Object.keys(X.leftOut);
    uses = LINKED.filter((k) => X.trace.some((r) => r.some((id) => kindOf(id) === k)));
    return {
      lost: [...new Set([...X.trace.flat(), ...Object.keys(X.unknown)])].filter((id) => !kindOf(id)).sort(),
      loose: X.trace.length ? own.filter((id) => !traced.has(id) && !left.includes(id)) : [],
      untested: uses.includes("tc") ? own.filter((id) => ["req", "br"].includes(kindOf(id)) && traced.has(id) && !impact(id).tc.length) : [],
      left: left.filter(kindOf),
    };
  }
  const near = (id) => [...new Set([...X.trace.filter((r) => r.includes(id)).flat(), ...(Object.hasOwn(X.unknown, id) ? X.unknown[id] : [])])].filter((o) => o !== id);
  /* Why something is absent around one ID, one sentence each, as HTML. */
  function missing(id) {
    const m = T.miss, kind = kindOf(id), by = near(id);
    if (!kind) return [m.lost(by.filter(kindOf).map((o) => chip(o)).join(", "))];
    if (kind === "cmp" || kind === "oq") return [m[kind]];
    if (!X.trace.length) return [m.noTrace];
    if (G.left.includes(id)) return [`${m.left} ${X.leftOut[id]}`];
    if (G.loose.includes(id)) return [m.loose];
    const i = impact(id);
    const wrong = G.lost.filter((o) => by.includes(o) || (Object.hasOwn(X.unknown, o) && X.unknown[o].includes(id)));
    return [...wrong.map((o) => m.names(chip(o))), ...uses.filter((k) => k !== kind && !i[k].length).map((k) => m.none[k])];
  }
  const gapOf = (id) => (G.lost.includes(id) ? "lost" : G.loose.includes(id) ? "loose" : G.left.includes(id) ? "left" : "");
  /* Every gap of the project in one table. */
  function gapBoard() {
    const m = T.miss, row = (id, text) => `<tr data-id="${esc(id)}"><td>${chip(id)}</td><td>${text}</td></tr>`, open = G.lost.length + G.loose.length;
    const rows = [...[...G.lost, ...G.loose, ...G.left].map((id) => row(id, missing(id)[0])), ...G.untested.map((id) => row(id, m.none.tc))];
    return `<div class="k-doc"><h2>${m.title}</h2><p class="k-lead">${open ? m.some(open) : m.all}</p>${rows.length ? `<table class="k-tab k-gaps"><thead><tr><th>ID</th><th>${m.why}</th></tr></thead><tbody>${rows.join("")}</tbody></table>` : ""}</div>`;
  }

  /* Boards that every project can use */
  const swatch = (k, d) => { const v = tokVal(k, d), p = tight(k, d); return `<div><i style="background:${v}"></i><b>${k}</b><span>${v.toUpperCase()}</span><span>${p ? times(p.r) : ""}</span></div>`; };
  const palette = () => { const all = allPairs().map((p) => ({ ...p, r: [0, 1].map((d) => ratio(p.k, p.on, d)) })), low = all.filter((p) => Math.min(...p.r) < p.min); return `<div class="k-two k-pal"><div class="k-tl"><h3>${T.light}</h3>${Object.keys(COLOR()).map((k) => swatch(k, 0)).join("")}</div><div class="k-td"><h3>${T.dark}</h3>${Object.keys(COLOR()).map((k) => swatch(k, 1)).join("")}</div></div>${all.length ? `<p class="k-note">${low.length ? T.ratiosLow(low.length, all.length) : T.ratiosOk(all.length)}</p><table class="k-tab k-pairs"><thead><tr>${[T.pair, T.target, T.light, T.dark, T.result].map((x) => `<th>${x}</th>`).join("")}</tr></thead><tbody>${all.map((p) => `<tr><td>${T.pairOf(p.k, p.on)}</td><td>${dec(p.min)} : 1</td>${p.r.map((r) => `<td${r < p.min ? ' class="bad"' : ""}>${times(r)}</td>`).join("")}<td>${low.includes(p) ? T.fail : T.pass}</td></tr>`).join("")}</tbody></table>` : ""}`; };
  const sizes = () => `<div class="k-dims">${Object.entries(DIM()).map(([k, x]) => `<div><b>${k}</b><span>${tokVal(k)} px</span><small>${esc(x.role || "")}</small></div>`).join("")}</div>`;
  const root = (more = "") => `${(X.scope || ".product").slice(1)}${more}`;
  const kit = (id) => {
    const c = X.components[id], all = c.states?.length ? c.states : [T.states];
    const cell = (s) => `<figure><div class="${root(" k-cell")}">${c.demo(s)}</div><figcaption>${esc(s)}</figcaption></figure>`;
    const body = c.variants
      ? `<div class="k-mx" style="--n:${all.length}"><span></span>${all.map((s) => `<b>${esc(s)}</b>`).join("")}${c.variants.map(([v, n]) => `<b>${esc(n)}</b>${all.map((s) => `<div class="${root(" k-cell")}">${c.demo(s, v)}</div>`).join("")}`).join("")}</div>`
      : `<div class="k-cells" style="--cw:${c.width}px">${all.map(cell).join("")}</div>`;
    // Sizes are compared in the first state. Try shows every other combination.
    const sized = c.sizes?.length ? `<h3>${T.sizes}</h3><div class="k-cells" style="--cw:${c.width}px">${c.sizes.map(([z, n]) => `<figure><div class="${root(" k-cell")}">${c.demo(all[0], c.variants?.[0][0], z)}</div><figcaption>${esc(n)}</figcaption></figure>`).join("")}</div>` : "";
    return `<div class="k-doc k-kit"><header>${chip(id)}<h2>${esc(c.title)}</h2>${c.lead ? `<p>${c.lead}</p>` : ""}</header>${body}${sized}</div>`;
  };

  /* ---------- Page ---------- */
  let V, Wd, I, stage, calm, slim;
  const $ = (id) => document.getElementById(id);
  const kb = (t, i, a, cls = "", more = {}) => `<button type="button" class="k-b ${t ? "" : "ico"} ${cls}"${attr({ "data-k": a, ...more })}>${i ? ic(i) : ""}${t ? `<span>${esc(t)}</span>` : ""}</button>`;
  /* Spoken messages. A modal dialog silences the rest of the page, so the line moves into it. */
  let voice = null;
  const say = (t) => { voice.textContent = t; };
  /* Name a focused control, so that focus can return after its panel was drawn again. */
  const spot = (a) => { const box = a?.closest?.("#tree, #insp, #side"), key = box && keyOf(a); return a?.id ? `#${a.id}` : key ? `#${box.id} ${key}` : ""; };
  /* A project marks the message of a refused field with data-error, inside the same label. It is read out while the reader types. */
  let faulty = false;
  function tell(box) {
    const a = document.activeElement, e = box.contains(a) && a.getAttribute("aria-invalid") === "true" && a.closest("label, [data-field]")?.querySelector("[data-error]");
    if (e || faulty) say(e ? e.textContent.trim() : "");
    faulty = !!e;
  }
  let backTo = "";
  function pop(d) { backTo = spot(document.activeElement); d.showModal(); d.append(voice); }
  /* The browser returns focus to the element that had it. If the panel was drawn again meanwhile, that element is gone. */
  function bindDialog(d, closed) {
    d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    d.addEventListener("close", () => { document.body.append(voice); closed?.(); const a = document.activeElement; if (backTo && (!a || a === document.body || d.contains(a))) document.querySelector(backTo)?.focus({ preventScroll: true }); });
  }
  const MARK = '<svg class="mk" viewBox="0 0 28 28" aria-hidden="true"><path d="M5 5h18v18H5Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M2.500 2.500h5v5h-5Zm18 0h5v5h-5Zm-18 18h5v5h-5Zm18 0h5v5h-5Z" fill="currentColor"/><path d="M11 9.500v9M17.500 9.500 11.500 14l6 4.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const shell = () => `<header id="bar">
  <button class="k-b ico" id="tbtn" aria-label="${T.contents}" aria-expanded="false">${ic("panel-left")}</button>
  ${MARK}
  <h1>${esc(X.name)}<span>${esc(X.tagline || "")}</span></h1>
  <div class="k-seg" role="group" aria-label="${T.mode}"${X.prototype ? "" : " hidden"}><button class="k-b" id="mCanvas">${T.canvas}</button><button class="k-b" id="mPlay">${T.play}</button></div>
  <button class="k-b" id="theme"></button>
  <button class="k-b" id="files" title="${T.filesTitle}" data-k="file:${esc(S.file)}">${ic("file-text")}<span>${T.files}</span></button>
</header>
<main>
  <nav id="tree" aria-label="${T.contents}">
    <div class="k-find"><input id="find" type="search" placeholder="${T.find}" aria-label="${T.findLabel}" autocomplete="off"></div>
    <div id="list"></div>
    <p class="k-foot" id="about">${esc(X.about || "")}</p>
  </nav>
  <section id="cv" tabindex="0" aria-label="${T.canvasHelp}">
    <div id="world"></div>
    <div id="ov"></div>
    <div id="imp" role="status" hidden></div>
    <div id="dock" role="toolbar" aria-label="${T.tools}"></div>
  </section>
  <aside id="insp" aria-label="${T.inspector}"></aside>
  <section id="play" aria-label="${T.play}"><div class="k-tabs"></div><div id="stage"></div></section>
  <aside id="side" aria-label="${T.side}"></aside>
</main>
<dialog id="dlg" aria-labelledby="dlgT"></dialog>
<dialog id="try" aria-labelledby="tryT"><header></header><div id="tryBox" tabindex="-1" autofocus role="group" aria-label="${T.trial.example}"></div><div id="tryUi"></div><p id="tryAct" role="status"></p></dialog>
<p id="say" role="status"></p>`;

  /* Replace content without losing focus, caret position or scroll offsets. When the focused control is gone or disabled, focus
     goes on, in this order: into a panel that has just opened, back to what opened a panel that has just closed, to a new message,
     back to the control that waited for an answer, beside a control that is disabled, and else to the heading of the same region.
     A project marks a panel with data-panel="name". `land` lists where to go last, and `near` says that the region comes first. */
  const kept = new WeakMap();
  const keyOf = (n) => { const k = ["in", "act", "k", "t"].find((x) => n?.dataset?.[x] !== undefined); return k ? `[data-${k}="${CSS.escape(n.dataset[k])}"]` : ""; };
  function put(el, html, land = "h1, h2", near = false) {
    const a = document.activeElement, inside = !!a && a !== el && el.contains(a), all = (s) => (s ? [...el.querySelectorAll(s)] : []);
    const key = inside ? keyOf(a) : "", twins = key || (inside && a.tagName.toLowerCase()), same = Math.max(0, all(twins).indexOf(a)), end = inside && a.selectionStart === a.value?.length, at = inside ? a.selectionStart ?? null : null, roll = a?.scrollTop;
    const keep = kept.get(el) || { from: "", waits: null, opener: {} }, waited = inside && keep.waits === a, REGION = "section, aside";
    const was = !inside ? null : { panel: a.closest("[data-panel]")?.dataset.panel, panels: all("[data-panel]").map((n) => n.dataset.panel), told: all('[role="alert"]').map((n) => n.textContent), message: !!a.closest('[role="alert"]'), region: all(REGION).indexOf(a.closest(REGION)), text: a.textContent };
    const rolls = all("[data-scroll]").map((n) => [n.dataset.scroll, n.scrollTop]);
    el.innerHTML = html;
    rolls.forEach(([k, t]) => { const n = el.querySelector(`[data-scroll="${k}"]`); if (n) n.scrollTop = t; });
    if (!inside) return;
    kept.set(el, keep); keep.waits = null;
    const go = (n) => { if (!n || n.disabled) return false; if (!n.matches("button, input, select, textarea, summary, a[href], [tabindex]")) n.tabIndex = -1; n.focus({ preventScroll: true }); if (document.activeElement !== n) return false; n.scrollIntoView({ block: "nearest", inline: "nearest" }); return true; };
    const now = all("[data-panel]"), open = now.find((n) => !was.panels.includes(n.dataset.panel)), left = was.panel !== undefined && !now.some((n) => n.dataset.panel === was.panel);
    if (open) { keep.opener[open.dataset.panel] = left ? keep.opener[was.panel] : waited ? keep.from : key; if (go(open.querySelector(land)) || go(open)) return; }
    if (left && go(all(keep.opener[was.panel])[0])) return;
    const n = waited ? null : all(twins)[same] || (key && all(key)[0]);
    if (n && !n.disabled && (key || n.textContent === was.text)) { n.focus({ preventScroll: true }); if (document.activeElement === n) { if (at !== null && n.setSelectionRange) { const p = end ? n.value.length : Math.min(at, n.value.length); n.setSelectionRange(p, p); n.scrollTop = end ? n.scrollHeight : roll; } return; } }
    if (!waited && !was.message) keep.from = key;
    if (go(all('[role="alert"]').find((m) => !was.told.includes(m.textContent)))) return;
    const from = all(keep.from)[0];
    if ((waited || was.message) && go(from)) return;
    // Focus beside a disabled control, not on a neighbor, so that the next key does not press something else.
    const off = all('[aria-busy="true"]')[0] || (from?.disabled ? from : null);
    if (off) { const p = off.parentElement; if (p !== el || el.tabIndex < 0) p.tabIndex = -1; p.focus({ preventScroll: true }); keep.waits = p; return; }
    if (near && was.region >= 0 && all(REGION)[was.region] && go(all(REGION)[was.region].querySelector("h1, h2, h3"))) return;
    for (const s of land.split(", ")) for (const h of all(s)) if (go(h)) return; // a hidden one cannot take focus
  }

  /* ---------- Tokens ---------- */
  const papered = () => X.paper?.length === 2 && X.paper.every((k) => COLOR()[k]);
  function paintTokens() {
    const at = X.scope || ".product";
    $("tok").textContent = `:where(${at}){color-scheme:light}:where(.dk ${at}){color-scheme:dark}${at},.k-tok{${vars(tokVal, 0)}}.dk ${at},.dk .k-tok{${vars(tokVal, 1)}}` + (papered() ? `:root{${[0, 1].map((d) => `--k-p${d}:${tokVal(X.paper[0], d)};--k-i${d}:${tokVal(X.paper[1], d)}`).join(";")}}` : "");
    document.body.classList.toggle("dk", !!S.theme);
  }
  let before = null;
  function setTok(k, v) {
    before ||= copy(S.tok);
    if (COLOR()[k]) { const pair = [0, 1].map((d) => tokVal(k, d)); pair[S.theme] = v; if ([0, 1].every((d) => pair[d].toLowerCase() === baseVal(k, d).toLowerCase())) delete S.tok[k]; else S.tok[k] = pair; }
    else if (v === baseVal(k)) delete S.tok[k]; else S.tok[k] = v;
    paintTokens();
  }
  const flagged = (flag) => Object.keys(X.boards).filter((k) => X.boards[k][flag]);
  const edited = () => !!before && JSON.stringify(before) !== JSON.stringify(S.tok);
  const drawTok = () => { refreshBoards(flagged("tokens")); drawInsp(); boxes(); };
  function commitTok() { if (edited()) S.undo.push(before); before = null; }
  /* Tab and a press on another control end an edit before they arrive there. Drawing the panel at that moment would take their target away, so it waits. */
  let pressing = false;
  const whenFree = (fn) => setTimeout(() => (pressing ? whenFree(fn) : fn()), pressing ? 40 : 0);
  const conText = ({ r, min }) => times(r) + (r < min ? T.weak(dec(min)) : min < MIN ? T.enough(dec(min)) : T.clear);
  function tokRowEd(k) {
    if (DIM()[k]) { const { min, max, role } = DIM()[k]; return `<label class="k-dm${changed(k) ? " ch" : ""}" title="${esc(role)}"><b>${k}</b><output>${tokVal(k)} px</output><input type="range" min="${min}" max="${max}" value="${tokVal(k)}" data-t="${k}"></label>`; }
    if (!COLOR()[k]) return "";
    const v = tokVal(k), p = tight(k), role = esc(COLOR()[k].role || "");
    return `<div class="k-tk${changed(k) ? " ch" : ""}"><input type="color" value="${v.slice(0, 7)}" data-t="${k}" aria-label="${T.colorOf} ${k}"><b title="${k}: ${role}">${k}</b><small id="con-${k}" class="${p && p.r < p.min ? "bad" : ""}">${p ? conText(p) : role}</small><input class="k-hex" data-t="hex:${k}" value="${v.slice(0, 7).toUpperCase()}" maxlength="7" spellcheck="false" aria-label="${T.codeOf} ${k}" aria-describedby="con-${k}"></div>`;
  }
  /* Pairs below their target in either theme, if one of their colors was changed here. */
  const lowPairs = () => allPairs().filter((p) => changed(p.k) || changed(p.on)).flatMap(({ k, on, min }) => [0, 1].filter((d) => ratio(k, on, d) < min).map((d) => ({ pair: [k, on], theme: d ? "dark" : "light", ratio: Math.floor(ratio(k, on, d) * 100 + 1e-6) / 100, target: min })));
  /* The changed tokens as entries of tokens.json: same groups, and every field that the file has. A value that the build would refuse stays out. */
  function tokenChanges() {
    let file = {}; try { file = JSON.parse(X.files["tokens.json"]()) || {}; } catch (e) { /* the project has no such file, so an entry is made from what the studio knows */ }
    const out = {}, low = lowPairs();
    for (const k of Object.keys(S.tok)) {
      const c = COLOR()[k], x = DIM()[k], v = S.tok[k]; let entry;
      if (c && [v[0], v[1]].every((h) => /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(h))) entry = Object.fromEntries(["light", "dark"].map((d, i) => [d, v[i].toLowerCase() === c[d].toLowerCase() ? c[d] : v[i].toUpperCase()]));
      else if (!c && x && Number.isFinite(v) && v >= x.min && v <= x.max) entry = { value: v };
      else continue;
      const group = c ? Object.keys(file).filter((g) => file[g]?.[k]?.light).at(-1) || "color" : "dimension";
      (out[group] ||= {})[k] = { ...(file[group]?.[k] || (c ? { light: "", dark: "", role: c.role } : { value: 0, unit: "px", min: x.min, max: x.max, role: x.role })), ...entry };
    }
    return low.length ? { ...out, belowTarget: low } : out;
  }
  const lowNote = () => { const n = lowPairs().length; return n ? T.lowPairs(n) : ""; };
  const tokActs = () => `<div class="k-act">${kb(T.undo, "undo-2", "undo", "ln", { disabled: !S.undo.length })}${kb(T.reset, "rotate-ccw", "reset", "ln", { disabled: !Object.keys(S.tok).length })}${kb(T.copyTokens, "copy", "copytok", "ln", { disabled: !Object.keys(S.tok).length })}</div>${lowNote() ? `<p class="k-low">${lowNote()}</p>` : ""}`;

  /* ---------- Canvas: layout ---------- */
  const rect = {}, labs = [];
  const isScr = (b) => X.boards[b].kind === "scr";
  const boardName = (b) => { const x = X.boards[b], gap = x.id ? gapOf(x.id) : ""; return (x.kind === "op" ? `<b>${esc(x.title)}</b>` : `${x.id ? `<b>${esc(x.id)}</b> ` : ""}${esc(x.title)}`) + (gap ? ` <em class="${gap}">${T.miss.tag[gap]}</em>` : ""); };
  function buildWorld() {
    Wd.innerHTML = '<svg id="wires" aria-hidden="true"></svg>' + Object.entries(X.sections).map(([k, s]) => `<div class="k-sec" data-s="${k}"><div class="k-lab s" data-go="${k}"><b>${esc(s.title)}</b>  ${s.skill || ""}</div></div>`).join("") + families().map((f) => `<div class="k-fam" data-f="${f.key}">${esc(f.title)}</div>`).join("") +
      Object.entries(X.boards).map(([k, b]) => `<div class="k-bw t-${b.kind || "doc"}${b.width < 500 && b.kind === "scr" ? " t-pho" : ""}" data-b="${k}" style="width:${b.width}px"><div class="k-lab" data-go="${k}">${boardName(k)}</div><div class="k-brd"${b.kind === "scr" || b.kind === "cmp" ? ' aria-hidden="true"' : ""}>${b.html()}</div></div>`).join("");
    mute(Wd);
    arrange();
  }
  /* A board is a picture: its controls leave the tab order, and an ID with a gap says so. */
  const mute = (el) => {
    el.querySelectorAll("button,input,select,textarea,a").forEach((n) => (n.tabIndex = -1));
    el.querySelectorAll(".k-id[data-id]").forEach((n) => { const gap = gapOf(n.dataset.id); if (gap) { n.classList.add("gap", gap); n.title = T.miss.tag[gap]; } });
  };
  /* A section may group its rows. A group with a title, such as a family of components, gets a heading above its first row. */
  const families = (only) => Object.entries(X.sections).filter(([k, s]) => s.groups && (!only || k === only)).flatMap(([k, s]) => { let row = 0; return s.groups.map((g, i) => { const from = row; row += g.rows.length; return { key: `${k}:${i}`, title: g.title, from, boards: g.rows.flat() }; }); }).filter((f) => f.title);
  const bw = (k) => Wd.querySelector(`.k-bw[data-b="${k}"]`);
  /* A document keeps the height of its row, which arrange() gave it. */
  function refreshBoards(keys) { keys.forEach((k) => { const n = bw(k).querySelector(".k-brd"), doc = () => n.querySelector(".k-doc")?.style || {}, tall = doc().minHeight || ""; n.innerHTML = X.boards[k].html(); doc().minHeight = tall; mute(n); }); if (S.trace) markTrace(); }
  function arrange(gap = 380) {
    let y = 0;
    labs.length = 0;
    for (const band of X.bands) {
      let x = 0, tall = 0;
      for (const s of band) {
        const scrs = isScr(X.sections[s].rows[0][0]), pad = 80, top = 120, gx = scrs ? 280 : 70, gy = scrs ? 230 : 130, fams = families(s);
        let yy = y + top, wide = 0;
        for (const [n, row] of X.sections[s].rows.entries()) {
          const fam = fams.find((f) => f.from === n), over = fam ? top : n ? gy : top; // the free space above this row, where the names of its boards go
          if (fam) { const e = Wd.querySelector(`.k-fam[data-f="${fam.key}"]`); e.style.left = x + pad + "px"; e.style.top = yy - (n ? gy - 120 : 60) + "px"; yy += (n ? 120 - gy : -60) + 60 + top; }
          let xx = x + pad;
          const els = row.map(bw), even = !scrs && row.length > 1;
          if (even) els.forEach((e) => (e.querySelector(".k-brd").style.minHeight = ""));
          const h = Math.max(...els.map((e) => e.offsetHeight));
          row.forEach((k, i) => {
            if (even) { els[i].querySelector(".k-brd").style.minHeight = h + "px"; const d = els[i].querySelector(".k-doc"); if (d) d.style.minHeight = h + "px"; }
            els[i].style.left = xx + "px"; els[i].style.top = yy + "px";
            rect[k] = { x: xx, y: yy, w: X.boards[k].width, h: even ? h : els[i].offsetHeight };
            labs.push({ el: els[i].querySelector(".k-lab"), w: X.boards[k].width, v: over });
            xx += X.boards[k].width + gx;
          });
          wide = Math.max(wide, xx - gx - x + pad);
          yy += h + gy;
        }
        const el = Wd.querySelector(`.k-sec[data-s="${s}"]`), h = yy - gy + pad - y;
        Object.assign(el.style, { left: x + "px", top: y + "px", width: wide + "px", height: h + "px" });
        rect[s] = { x, y, w: wide, h };
        for (const f of fams) { const r = union(f.boards); rect[f.key] = { ...r, y: r.y - top - 60, h: r.h + top + 60 }; }
        labs.push({ el: el.querySelector(".k-lab"), w: wide, s: 1 });
        x += wide + 200; tall = Math.max(tall, h);
      }
      y += tall + gap;
    }
    rect.all = union(Object.keys(X.sections));
    // Section names keep their size on screen. When the whole canvas only fits at a small zoom, they need more room above them.
    const room = Math.ceil(32 / goal(rect.all).z);
    if (gap === 380 && room > gap) return arrange(room);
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
    const paths = (X.flow || []).map(({ from, on, to, exit = "r", enter = "l", label }) => {
      const e = (bw(from).querySelector(on) || bw(from)).getBoundingClientRect(), x = e.left - W0.left, y = e.top - W0.top, f = rect[from], b = rect[to];
      // Start on the edge of the source board, aligned with the triggering element.
      const p = exit === "r" ? [f.x + f.w, y + e.height / 2] : exit === "l" ? [f.x, y + e.height / 2] : exit === "t" ? [x + e.width / 2, f.y] : [b.x + b.w * 0.82, f.y + f.h];
      const q = enter === "l" ? [b.x, exit === "l" ? b.y + b.h * 0.86 : Math.max(b.y + 90, Math.min(b.y + b.h - 90, p[1]))] : [b.x + b.w * 0.82, b.y];
      const k = exit === "t" ? 130 : exit === "l" ? 150 : Math.max(50, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.45);
      const c1 = exit === "r" ? [p[0] + k, p[1]] : exit === "l" ? [p[0] - k, p[1]] : [p[0], p[1] + (exit === "t" ? -k : k)], c2 = enter === "l" ? [q[0] - k, q[1]] : [q[0], q[1] - k];
      const mid = [0, 1].map((i) => 0.125 * (p[i] + q[i]) + 0.375 * (c1[i] + c2[i]));
      const l = document.createElement("div"); l.className = "k-wl"; l.textContent = label; l.style.left = mid[0] + "px"; l.style.top = mid[1] + "px"; Wd.append(l); l._gap = exit === "r" ? q[0] - p[0] : exit === "b" ? (q[1] - p[1]) * 1.6 : 1e4;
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
  const fly = (r, max) => glide(goal(r, max));
  function glide(g) {
    const a = { ...cam }, w = V.clientWidth / 2, h = V.clientHeight / 2;
    cancelAnimationFrame(anim);
    if (calm.matches || document.hidden) { Object.assign(cam, g); return paint(); }
    const from = { cx: (w - a.x) / a.z, cy: (h - a.y) / a.z, l: Math.log(a.z) }, to = { cx: (w - g.x) / g.z, cy: (h - g.y) / g.z, l: Math.log(g.z) }, t0 = performance.now();
    const dz = to.l - from.l;
    const step = (now) => {
      const t = Math.max(0, Math.min(1, (now - t0) / 480)), e = 1 - (1 - t) ** 3, z = Math.exp(from.l + dz * e);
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
  const cmpName = (id) => `${id} ${esc(X.components[id].title)}`;
  function boxes() {
    const o = V.getBoundingClientRect(), out = [];
    const add = (e, cls, t = "") => { if (!e) return; const r = e.getBoundingClientRect(); if (r.right < o.left - 50 || r.left > o.right + 50 || r.bottom < o.top - 50 || r.top > o.bottom + 50) return; out.push(`<div class="k-bx ${cls}" style="left:${r.left - o.left}px;top:${r.top - o.top}px;width:${r.width}px;height:${r.height}px">${cls === "s" ? "<i></i><i></i>" : ""}${t ? `<span>${t}</span>` : ""}</div>`); };
    if (S.trace) Wd.querySelectorAll(".k-bw.hit .k-brd").forEach((e) => add(e, "t"));
    else {
      if (S.sel?.k === "cmp") Wd.querySelectorAll(`.k-bw.t-scr [data-c="${S.sel.id}"]`).forEach((e) => add(e, "a"));
      const e = elOf(S.sel);
      if (e) add(e, "s", S.sel.k === "cmp" ? `${cmpName(S.sel.id)} · ${Math.round(e.offsetWidth)} × ${Math.round(e.offsetHeight)}` : "");
      if (hover && hover !== e && Wd.contains(hover)) add(hover, "h", X.components[hover.dataset.c] ? cmpName(hover.dataset.c) : "");
    }
    $("ov").innerHTML = out.join("");
  }
  const boardId = (k) => X.boards[k].ref || X.boards[k].id;
  /* Components follow rules, so they light up for a rule and for a requirement with that rule. */
  const boundTo = (id) => (["req", "br"].includes(kindOf(id)) ? Object.keys(X.components).filter((c) => (X.components[c].rules || []).some((b) => impact(id).br.includes(b))).sort() : []);
  const usedAt = (id) => [...Wd.querySelectorAll(`.k-bw.t-scr [data-c="${id}"]`)].map((n) => n.closest(".k-bw").dataset.b).filter((b) => !X.boards[b].ref);
  const words = (html) => html.replace(/<[^>]+>/g, ""); // the text of trusted markup, still escaped
  /* A filter remembers where the reader was: the middle of the view, zoom, selection and focused control. */
  function remember() {
    if (S.trace) return; // moving from one ID to the next keeps the first view
    S.back = { x: (V.clientWidth / 2 - cam.x) / cam.z, y: (V.clientHeight / 2 - cam.y) / cam.z, z: cam.z, sel: S.sel, key: spot(document.activeElement?.closest?.("#tree, #insp") ? document.activeElement : null) };
  }
  function filter(id) { remember(); S.trace = id; markTrace(); drawInsp(); say($("imp").textContent); reach(); }
  /* Bring what is lit into view, but only if none of it is there yet. */
  function reach() {
    const lit = Object.keys(X.boards).filter((k) => !X.boards[k].trace && bw(k).classList.contains("hit")), x0 = -cam.x / cam.z, y0 = -cam.y / cam.z, w = V.clientWidth / cam.z, h = V.clientHeight / cam.z;
    if (lit.length && !lit.some((k) => { const r = rect[k]; return r.x < x0 + w && r.x + r.w > x0 && r.y < y0 + h && r.y + r.h > y0; })) fitSel();
  }
  function unfilter() {
    const b = S.back;
    select(b?.sel || null);
    if (!b) return;
    glide({ z: b.z, x: V.clientWidth / 2 - b.x * b.z, y: V.clientHeight / 2 - b.y * b.z });
    const n = b.key ? document.querySelector(b.key) : null;
    n?.focus({ preventScroll: true });
    if (!n || document.activeElement !== n) V.focus({ preventScroll: true }); // the control is gone or hidden
  }
  function markTrace() {
    const on = !!S.trace;
    Wd.classList.toggle("tr", on);
    $("imp").hidden = !on;
    if (!on) return boxes();
    const id = S.trace, kind = kindOf(id), set = new Set([...Object.values(impact(id)).flat(), ...near(id), ...(X.items[id]?.about || []), ...boundTo(id), id]);
    if (kind === "cmp") [...(X.components[id].rules || []), ...usedAt(id).map(boardId)].forEach((o) => set.add(o));
    Wd.querySelectorAll(".k-doc [data-id]").forEach((n) => n.classList.toggle("hit", set.has(n.dataset.id)));
    Object.entries(X.boards).forEach(([k, b]) => bw(k).classList.toggle("hit", set.has(boardId(k)) || (!b.kind && !!bw(k).querySelector("[data-id].hit")) || !!b.trace));
    const found = [...LINKED, "cmp", "oq"].map((k) => [k, [...set].filter((o) => o !== id && kindOf(o) === k).length]).filter(([, n]) => n).map(([k, n]) => T.count(n, k)).join(", "), why = missing(id), some = !!Wd.querySelector(".k-bw.hit");
    put($("imp"), `<p><span>${T.impactOf} ${esc(id)}: ${found || T.miss.nothing}</span>${why.length ? `<small>${why.slice(0, 2).map(words).join(" ")}${why.length > 2 ? " " + T.miss.more(why.length - 2) : ""}</small>` : ""}</p>${kb("", "scan", "fithit", "", { "aria-label": T.impactAll, title: T.impactAll, disabled: !some })}${kb("", "x", "untrace", "", { "aria-label": T.impactClose, title: `${T.impactClose} (Esc)` })}`);
    boxes();
  }
  function select(s, { to = false } = {}) {
    if (s?.k === "id") remember(); else S.back = null; // anything else than an ID closes the filter and stays in place
    S.sel = s;
    if (s?.k === "cmp") { const n = elOf(s); if (n) S.st[s.id] = Math.max(0, (X.components[s.id].states || []).indexOf(X.components[s.id].stateOf?.(n))); }
    const tr = s?.k === "id" ? s.id : "";
    if (tr !== S.trace) { S.trace = tr; markTrace(); }
    Wd.querySelectorAll(".k-bw.on").forEach((n) => n.classList.remove("on"));
    const b = s?.k === "board" ? s.id : s?.k === "cmp" ? s.b : "";
    if (b) bw(b).classList.add("on");
    drawTree(); drawInsp(); boxes();
    if (tr) reach();
    if (to && b) fly(rect[b]);
    if (s?.k === "board") try { history.replaceState(null, "", "#" + s.id); } catch (e) { /* some viewers forbid changing the address */ }
  }
  /* Turn any ID into the right selection. */
  function open(id, opt) {
    if (X.boards[id]) return select({ k: "board", id }, opt);
    if (kindOf(id) === "scr") return select({ k: "board", id: boardOf[id] }, { to: true });
    if (X.components[id]) { const at = S.sel?.b || S.sel?.id, n = (X.boards[at]?.kind === "scr" && bw(at).querySelector(`[data-c="${id}"]`)) || Wd.querySelector(`.k-bw.t-scr [data-c="${id}"]`) || Wd.querySelector(`[data-c="${id}"]`), b = n?.closest(".k-bw"); return b ? select({ k: "cmp", id, b: b.dataset.b, i: [...b.querySelectorAll("[data-c]")].indexOf(n) }, opt) : select({ k: "board", id: boardOf[id] }, { to: true }); }
    select({ k: "id", id });
  }
  /* From the keyboard: Enter steps through the components of the selected board, Escape goes back to the board. */
  function stepCmp(by) {
    const s = S.sel, b = s?.k === "cmp" ? s.b : s?.k === "board" ? s.id : "", every = b && X.boards[b].kind ? [...bw(b).querySelectorAll("[data-c]")] : [], list = every.filter((n) => X.components[n.dataset.c]);
    if (!list.length) return say(T.noParts);
    const n = list[s.k === "cmp" ? (list.indexOf(elOf(s)) + by + list.length) % list.length : by > 0 ? 0 : list.length - 1], id = n.dataset.c;
    select({ k: "cmp", id, b, i: every.indexOf(n) });
    const r = n.getBoundingClientRect(), o = V.getBoundingClientRect();
    if (r.right < o.left || r.left > o.right || r.bottom < o.top || r.top > o.bottom) fitSel();
    say(T.partAt(`${id} ${X.components[id].title}`, list.indexOf(n) + 1, list.length));
  }
  const openFam = (key) => { select({ k: "sec", id: key.split(":")[0] }); fly(rect[key]); };
  function hitOf(t) {
    const f = t.closest(".k-fam"); if (f) return { k: "fam", id: f.dataset.f };
    const l = t.closest(".k-lab"); if (l) return X.sections[l.dataset.go] ? { k: "sec", id: l.dataset.go } : { k: "board", id: l.dataset.go };
    const w = t.closest(".k-bw"); if (!w) return null;
    const b = w.dataset.b, kind = X.boards[b].kind, c = t.closest("[data-c]"), id = t.closest("[data-id]");
    if (c && kind && X.components[c.dataset.c]) return { k: "cmp", id: c.dataset.c, b, i: [...w.querySelectorAll("[data-c]")].indexOf(c) };
    if (id && !(kind === "op" && !t.closest(".k-id"))) return ["scr", "cmp"].includes(kindOf(id.dataset.id)) ? { k: "go", id: id.dataset.id } : { k: "id", id: id.dataset.id };
    return { k: "board", id: b };
  }

  /* ---------- Pointer and keyboard ---------- */
  const setTool = (t) => { S.tool = t; V.classList.toggle("pan", t === "h"); hover = null; boxes(); drawDock(); };
  function fitSel() {
    if (S.trace) { const all = Object.keys(X.boards).filter((k) => bw(k).classList.contains("hit")), hits = all.filter((k) => !X.boards[k].trace); return all.length ? fly(union(hits.length ? hits : all)) : undefined; }
    const e = elOf(S.sel); if (!e) return fly(rect.all);
    const o = Wd.getBoundingClientRect(), r = e.getBoundingClientRect();
    fly({ x: (r.left - o.left) / cam.z, y: (r.top - o.top) / cam.z, w: r.width / cam.z, h: r.height / cam.z }, 2.2);
  }
  function bindCanvas() {
    const ptr = new Map(), gap2 = () => { const [a, b] = [...ptr.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    let moved = 0, pinch = 0, tap = { t: 0, x: 0, y: 0 };
    V.addEventListener("wheel", (e) => {
      e.preventDefault();
      const o = V.getBoundingClientRect(), k = e.deltaMode === 1 ? 18 : 1;
      if (e.ctrlKey || e.metaKey) return zoomAt(Math.exp(-Math.max(-60, Math.min(60, e.deltaY * k)) * 0.011), e.clientX - o.left, e.clientY - o.top);
      cancelAnimationFrame(anim);
      cam.x -= (e.shiftKey ? e.deltaY : e.deltaX) * k; cam.y -= (e.shiftKey ? 0 : e.deltaY) * k; hover = null; paint();
    }, { passive: false });
    V.addEventListener("pointerdown", (e) => {
      if (e.button > 0 || e.target.closest("#dock, #imp")) return;
      V.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 1) moved = 0; else { moved = 99; pinch = gap2(); }
      cancelAnimationFrame(anim);
    });
    V.addEventListener("pointermove", (e) => {
      const was = ptr.get(e.pointerId), o = V.getBoundingClientRect();
      if (!was) { if (e.pointerType !== "mouse" || S.tool === "h" || S.trace) return; const h = hitOf(e.target), n = h?.k === "cmp" ? elOf(h) : h?.k === "board" ? bw(h.id).querySelector(".k-brd") : null; if (n !== hover) { hover = n; boxes(); } return; }
      if (e.pointerType === "mouse" && !e.buttons) { ptr.delete(e.pointerId); return V.classList.remove("drag"); } // the release happened where the page could not see it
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
      if (twice) { const b = h && (h.k === "cmp" ? h.b : ["board", "sec", "fam"].includes(h.k) ? h.id : ""); if (b) fly(rect[b]); return; }
      if (S.tool === "h") return;
      if (!h) S.trace ? unfilter() : select(null); else if (h.k === "go") open(h.id); else if (h.k === "fam") openFam(h.id); else if (h.k === "sec") { select(h); fly(rect[h.id]); } else select(h);
    };
    V.addEventListener("pointerup", lift); V.addEventListener("pointercancel", lift);
    V.addEventListener("pointerleave", () => { if (hover) { hover = null; boxes(); } });
    Wd.addEventListener("mousedown", (e) => { e.preventDefault(); document.body.classList.remove("kbd"); V.focus({ preventScroll: true }); });
    Wd.addEventListener("click", (e) => e.preventDefault(), true);
    document.addEventListener("focusin", (e) => { if (document.body.classList.contains("tree") && !e.target.closest("#tree, #tbtn")) tree(false); }); // Tab has left the contents panel, which covers the page
    document.addEventListener("keydown", (e) => {
      document.body.classList.add("kbd");
      const low = e.key === "Escape" && document.body.classList.contains("sheet") && document.activeElement?.closest?.("#insp, #side");
      if (low) { document.body.classList.remove("sheet"); const grab = low.querySelector("#grab"); grab.setAttribute("aria-expanded", "false"); return grab.focus(); }
      if (e.defaultPrevented || S.mode !== "canvas" || e.ctrlKey || e.metaKey || e.altKey || $("dlg").open || $("try").open) return;
      const a = document.activeElement, free = a === document.body || a === V;
      if (e.key === "Escape") { if (document.body.classList.contains("tree")) return tree(false); if (S.trace) return unfilter(); if (free) return select(S.sel?.k === "cmp" ? { k: "board", id: S.sel.b } : null); }
      if (!free) return;
      const mv = { ArrowLeft: [90, 0], ArrowRight: [-90, 0], ArrowUp: [0, 90], ArrowDown: [0, -90] }[e.key];
      const does = { enter: () => stepCmp(e.shiftKey ? -1 : 1), "+": () => zoomAt(1.25), "=": () => zoomAt(1.25), "-": () => zoomAt(0.8), 0: () => zoomAt(1 / cam.z), 1: () => fly(rect.all), 2: fitSel, v: () => setTool("v"), h: () => setTool("h"), f: () => { S.wires = !S.wires; wiresOn(); } }[e.key.toLowerCase()];
      if (mv) { cancelAnimationFrame(anim); cam.x += mv[0]; cam.y += mv[1]; paint(); e.preventDefault(); } else if (does) { does(); e.preventDefault(); }
    });
  }
  const wiresOn = () => { Wd.classList.toggle("nw", !S.wires); drawDock(); };
  function drawDock() {
    const tool = (t, icon, k, name) => kb("", icon, k, S.tool === t ? "on" : "", { "aria-label": name, title: `${name} (${t.toUpperCase()})`, "aria-pressed": String(S.tool === t) });
    put($("dock"), tool("v", "mouse-pointer-2", "toolv", T.pick) + tool("h", "hand", "toolh", T.pan) + (X.flow?.length ? kb(T.flow, "spline", "wires", S.wires ? "on" : "", { title: T.flowTitle, "aria-pressed": String(S.wires) }) : "") + "<hr>" + kb("", "minus", "out", "opt", { "aria-label": T.out, title: `${T.out} (−)` }) + `<button type="button" class="k-b z" data-k="full" title="${T.full}" id="zval">${Math.round(cam.z * 100)}%</button>` + kb("", "plus", "in", "opt", { "aria-label": T.in, title: `${T.in} (+)` }) + "<hr>" + kb("", "maximize", "all", "", { "aria-label": T.all, title: `${T.all} (1)` }));
  }

  /* ---------- Left panel ---------- */
  let INDEX = [], opened = null;
  const buildIndex = () => [
    ...Object.entries(X.boards).filter(([, b]) => !b.ref).map(([k, b]) => ({ key: k, id: b.id && b.kind !== "op" ? b.id : "", t: b.title, q: X.components[b.id]?.family })),
    ...Object.entries(X.items).filter(([id]) => !boardOf[id]).map(([id, x]) => ({ key: id, id, t: x.label || x.title, q: x.search })),
    ...G.lost.map((id) => ({ key: id, id, t: T.miss.tag.lost })),
    ...[...Object.keys(COLOR()), ...Object.keys(DIM())].map((k) => ({ key: "tok:" + k, id: "", t: k })),
  ];
  function drawTree() {
    const q = $("find").value.trim().toLowerCase(), cur = S.sel?.k === "board" ? S.sel.id : S.sel?.k === "cmp" ? S.sel.b : "", sec = sectionOf(cur) || (S.sel?.k === "sec" && S.sel.id);
    const row = (key, id, t, on) => `<button type="button" class="k-row${on ? " on" : ""}" data-k="open:${esc(key)}"${on ? ' aria-current="true"' : ""}>${id ? `<small>${esc(id)}</small>` : ""}<span>${esc(t)}</span></button>`;
    if (q) { const r = INDEX.filter((x) => (x.id + " " + x.t + " " + (x.q || "")).toLowerCase().includes(q)).sort((a, b) => (b.id.toLowerCase() === q) - (a.id.toLowerCase() === q)).slice(0, 24); return put($("list"), r.map((x) => row(x.key, x.id, x.t.length > 74 ? x.t.slice(0, 72) + "…" : x.t)).join("") || `<p>${T.noMatch}${X.hint ? " " + esc(X.hint) : ""}</p>`); }
    opened ||= new Set(X.opened || Object.keys(X.sections).slice(0, 1));
    if (sec) opened.add(sec);
    put($("list"), Object.entries(X.sections).map(([k, s]) => `<details${opened.has(k) ? " open" : ""} data-sec="${k}"><summary data-t="sec:${k}">${ic("chevron-right")}${esc(s.title)}</summary>${(s.groups || [{ rows: s.rows }]).map((g, i) => (g.title ? `<button type="button" class="k-row k-fm" data-k="fam:${k}:${i}">${esc(g.title)}</button>` : "") + g.rows.flat().map((b) => row(b, X.boards[b].kind === "op" ? "" : X.boards[b].id, X.boards[b].title, b === cur)).join("")).join("")}</details>`).join(""));
  }
  const sectionOf = (b) => Object.keys(X.sections).find((k) => X.sections[k].rows.flat().includes(b));
  const tree = (on, to = $("tbtn")) => { const inside = $("tree").contains(document.activeElement); if (!slim.matches) { document.body.classList.toggle("notree"); $("tbtn").setAttribute("aria-expanded", !document.body.classList.contains("notree")); return; } document.body.classList.toggle("tree", on); $("tbtn").setAttribute("aria-expanded", on); if (on) $("find").focus(); else if (inside) to.focus({ preventScroll: true }); };
  function bindTree() {
    $("list").addEventListener("toggle", (e) => { const k = e.target.dataset?.sec; if (k) e.target.open ? opened.add(k) : opened.delete(k); }, true);
    $("list").addEventListener("click", (e) => { const s = e.target.closest("summary"); if (s) { const d = s.parentElement; if (!d.open) fly(rect[d.dataset.sec]); } });
    $("find").addEventListener("input", drawTree);
    $("find").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("list").querySelector(".k-row")?.click(); } if (e.key === "Escape" && e.target.value) { e.target.value = ""; drawTree(); e.stopPropagation(); } });
    $("tbtn").onclick = () => tree(!document.body.classList.contains("tree"));
  }

  /* ---------- Inspector ---------- */
  const idBtn = (id) => `<button type="button" class="k-id${gapOf(id) ? ` gap ${gapOf(id)}` : ""}" data-k="open:${esc(id)}">${esc(id)}</button>`;
  const ids = (t, l) => (l.length ? `<section><h3>${t}</h3><div class="k-ids">${l.map(idBtn).join("")}</div></section>` : "");
  const related = (i, not = []) => ["req", "br", "scr", "op", "tc"].filter((k) => !not.includes(k)).map((k) => ids(T.kinds[k], i[k])).join("");
  const linked = (html) => html.replace(/<span class="k-id" data-id="([^"]+)">([^<]*)<\/span>/g, (all, id) => (kindOf(plain(id)) || G.lost.includes(plain(id)) ? idBtn(plain(id)) : all));
  const impactBtn = (id) => kb(T.impact, "crosshair", "trace:" + id, S.trace === id ? "ln on" : "ln", { "aria-pressed": String(S.trace === id) });
  const misses = (id) => { const l = missing(id); return l.length ? `<section><h3>${T.miss.head}</h3>${l.map((t) => `<p class="m">${linked(t)}</p>`).join("")}</section>` : ""; };
  const head = (id, t, p) => `<header>${id ? `<span class="k-id">${esc(id)}</span>` : ""}<h2>${esc(t)}</h2>${p ? `<p class="m">${linked(p)}</p>` : ""}</header>`;
  const fields = (x) => (x.fields || []).filter(([, v]) => v).map(([k, v]) => `<section>${k ? `<h3>${esc(k)}</h3>` : ""}<p>${linked(v)}</p></section>`).join("");
  function pTokens() {
    return [T.tokens, `<div class="k-in">${head("", T.tokens, T.tokensLead)}${tokActs()}${Object.keys(DIM()).length ? `<section><h3>${T.sizes}</h3>${Object.keys(DIM()).map(tokRowEd).join("")}</section>` : ""}<section><h3>${T.colors(S.theme)}</h3>${Object.keys(COLOR()).map(tokRowEd).join("")}</section></div>`];
  }
  const named = (t, l) => (l?.length ? `<section><h3>${t}</h3><p>${l.map(([, n]) => esc(n)).join(", ")}</p></section>` : "");
  function pCmp(id) {
    const c = X.components[id], states = c.states || [], k = Math.min(S.st[id] || 0, Math.max(0, states.length - 1)), s = states[k], tok = c.tokens || [];
    const used = usedAt(id), at = [...new Set(used.map(boardId))].sort();
    const view = (w, st = "") => `<div class="${root(" k-cell")}" style="width:${c.width}px;zoom:${Math.min(1, w / c.width).toFixed(3)};${st}">${c.demo(s)}</div>`;
    const pre = !c.demo ? "" : tok.some(changed) ? `<div class="k-cmp"><div${papered() ? attr({ style: `background:${baseVal(X.paper[0])};color:${baseVal(X.paper[1])}` }) : ""}>${view(116, esc(vars(baseVal, S.theme)))}<small>${T.before}</small></div><div>${view(116)}<small>${T.after}</small></div></div>` : view(254);
    return [`${id} ${c.title}`, `<div class="k-in">${head(id, c.title, c.lead)}<div class="k-act">${canTry(id) ? kb(T.trial.open, "play", "try:" + id, "k-pri", { "aria-haspopup": "dialog" }) : ""}${impactBtn(id)}</div>${pre ? `<section><div class="k-pre" aria-hidden="true" inert>${pre}</div></section>` : ""}${states.length > 1 ? `<section><h3>${T.states}</h3><div class="k-st">${states.map((x, i) => `<button type="button" class="${i === k ? "on" : ""}" data-k="state:${id}:${i}" aria-pressed="${i === k}">${esc(x)}</button>`).join("")}</div></section>` : ""}${named(T.variants, c.variants)}${named(T.sizes, c.sizes)}${c.family ? `<section><h3>${T.family}</h3><p>${esc(c.family)}</p></section>` : ""}${fields(c)}${tok.length ? `<section><h3>${T.tokensUsed}</h3>${tok.map(tokRowEd).join("")}</section>${tokActs()}` : ""}${at.length ? ids(T.usedAt(used.length), at) : ""}${ids(T.boundTo, c.rules || [])}</div>`];
  }
  function pScr(k) {
    const id = boardId(k), s = X.items[id], i = impact(id), used = [...new Set([...bw(k).querySelectorAll("[data-c]")].map((n) => n.dataset.c))].filter((c) => X.components[c]).sort();
    return [`${id} ${s.title}`, `<div class="k-in">${head(id, s.title, s.lead)}<div class="k-act">${X.prototype?.from?.(id) ? kb(T.playHere, "play", "play:" + id, "k-pri") : ""}${impactBtn(id)}</div>${fields(s)}${misses(id)}${ids(T.kinds.op, i.op)}${ids(T.kinds.br, i.br)}${ids(T.kinds.tc, i.tc)}${ids(T.kinds.cmp, used)}</div>`];
  }
  function pOp(id) {
    const o = X.items[id], n = Math.min(S.ex[id] || 0, Math.max(0, o.examples.length - 1)), r = o.examples[n]?.run(), i = impact(id), bad = r?.status >= 400;
    const tried = !r ? "" : `<section><h3>${o.live ? T.tryMock : T.contractExamples}</h3><div class="k-st">${o.examples.map((x, j) => `<button type="button" class="${j === n ? "on" : ""}" data-k="ex:${esc(id)}:${j}" aria-pressed="${j === n}">${esc(x.title)}</button>`).join("")}</div></section><section><h3>${T.request}${r.as ? T.asRole(esc(r.as)) : ""}</h3>${code(r.line.replace(/([?&])/g, "\n  $1") + (r.body && Object.keys(r.body).length ? "\n\n" + pretty(r.body) : ""))}</section><section><h3>${T.answer} <span class="k-res${bad ? " bad" : ""}">${esc(r.status)}</span></h3>${bad && r.why ? `<p style="padding-bottom:8px">${r.why}</p>` : ""}${r.reply === undefined ? "" : code(r.reply)}</section>`;
    return [id, `<div class="k-in">${head("", id, o.lead)}<div class="k-act">${impactBtn(id)}</div>${tried}${fields(o)}${misses(id)}${ids(T.kinds.scr, i.scr)}${ids(T.kinds.br, i.br)}${ids(T.kinds.tc, i.tc)}</div>`];
  }
  /* IDs that an open decision names. No trace row holds them. */
  const about = (x) => Object.fromEntries(x.about ? LINKED.map((k) => [k, x.about.filter((o) => kindOf(o) === k)]) : []);
  function pId(id) {
    const x = X.items[id];
    if (!kindOf(id)) return [`${id} ${T.miss.tag.lost}`, `<div class="k-in">${head(id, T.miss.tag.lost)}${misses(id)}</div>`];
    if (x.kind === "op") return pOp(id);
    const i = impact(id), res = x.kind === "tc" && X.tests ? X.tests.results().find((r) => r.id === id) : null, title = x.label ? T.kinds[x.kind] || id : x.title;
    const tried = res ? `<section><h3>${T.lastResult}</h3><p>${res.pass ? T.passed : T.failed}</p></section>${kb(T.rerun, "rotate-ccw", "rerun", "ln")}` : "";
    const wait = (X.decisions || []).filter((o) => o.affects.includes(id)).map((o) => `<section><h3>${T.undecided}</h3><p>${o.question}</p>${o.until ? `<p class="m">${T.meanwhile}: ${o.until}</p>` : ""}</section>`).join("");
    return [`${id} ${x.label ? "" : title}`.trim(), `<div class="k-in">${head(id, title, x.lead)}${fields(x)}${tried}${wait}${misses(id)}${related({ ...i, ...about(x) }, [x.kind])}${ids(T.kinds.cmp, boundTo(id))}${ids(T.kinds.oq, x.links || [])}</div>`];
  }
  function pSec(k) {
    const s = X.sections[k];
    return [s.title, `<div class="k-in">${head("", s.title, `${s.rows.flat().length} ${T.boards}`)}${s.skill ? `<section><h3>${T.madeBy}</h3><p>${s.skill}</p></section>` : ""}${s.file ? `<section><h3>${T.file}</h3><p>${s.file}</p></section>${kb(`${T.open} ${s.file}`, "file-text", "file:" + s.file, "ln")}` : ""}</div>`];
  }
  function drawInsp() {
    const s = S.sel, b = s?.k === "board" && X.boards[s.id];
    const [t, h] = !s ? pTokens() : s.k === "cmp" ? pCmp(s.id) : s.k === "id" ? pId(s.id) : s.k === "sec" ? pSec(s.id) : b.kind === "scr" ? pScr(s.id) : b.kind === "op" ? pOp(b.id) : b.kind === "cmp" ? pCmp(b.id) : b.tokens || b.look ? pTokens() : pSec(sectionOf(s.id));
    put(I, `<button type="button" id="grab" data-k="sheet" aria-expanded="${document.body.classList.contains("sheet")}"><span>${esc(t)}</span>${ic("chevron-up")}</button>${h}`);
  }
  function bindInsp() {
    for (const [name, on] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false]]) document.addEventListener(name, () => { pressing = on; }, true);
    const ready = () => { const any = !!Object.keys(S.tok).length; for (const [k, on] of [["undo", S.undo.length || edited()], ["reset", any], ["copytok", any]]) I.querySelector(`[data-k="${k}"]`).disabled = !on; };
    I.addEventListener("input", (e) => {
      const t = e.target.dataset.t; if (!t) return;
      if (e.target.type === "range") { setTok(t, +e.target.value); ready(); e.target.parentElement.querySelector("output").value = e.target.value + " px"; return boxes(); }
      const k = t.replace("hex:", ""), v = e.target.value.trim(), good = isHex(v), box = e.target.closest(".k-tk");
      if (t.startsWith("hex:")) e.target.setAttribute("aria-invalid", String(!good));
      const n = box.querySelector("small");
      if (!good) { n.textContent = T.badColor; n.classList.add("bad"); return; }
      setTok(k, v.toLowerCase() + baseVal(k).slice(7)); // keep a transparency that the field does not show
      ready();
      if (t.startsWith("hex:")) box.querySelector("[type=color]").value = v; else box.querySelector(".k-hex").value = v.toUpperCase();
      const p = tight(k);
      n.textContent = p ? conText(p) : COLOR()[k].role || ""; n.classList.toggle("bad", !!p && p.r < p.min);
    });
    I.addEventListener("change", (e) => { const t = e.target.dataset.t; if (!t) return; if (t.startsWith("hex:") && !isHex(e.target.value.trim())) say(T.colorKept(e.target.value.trim())); commitTok(); whenFree(drawTok); });
  }

  /* ---------- Try a component ----------
     One component, live, in a dialog. It works on a copy of its own data, so neither the prototype nor a board can change.
     c.try may hold make(state), html(data, variant, size), act(data, action, value, later) and input(data, field, value).
     Without them the component still takes focus, hover and typing, and the dialog names the action that the product would get. */
  let trial = null;
  const canTry = (id) => !!X.components[id].demo && !X.components[id].todo;
  function startTrial(id, was = {}) {
    const c = X.components[id], start = was.start ?? c.states?.[Math.min(S.st[id] || 0, c.states.length - 1)] ?? T.states;
    trial = { id, start, variant: was.variant ?? c.variants?.[0][0], size: was.size ?? c.sizes?.[0][0], data: { state: start, ...copy(c.try?.make?.(start) || {}) }, last: "" };
  }
  const trialHtml = () => { const c = X.components[trial.id], { data, variant, size } = trial; return c.try?.html ? c.try.html(data, variant, size) : c.demo(data.state, variant, size); };
  function drawTrial() {
    const { id, start, variant, size, data } = trial, c = X.components[id], box = $("tryBox"), inside = box.contains(document.activeElement);
    const pills = (t, key, l, now) => (l?.length > 1 ? `<section><h3 id="try-${key}">${t}</h3><div class="k-st" role="group" aria-labelledby="try-${key}">${l.map(([v, n], i) => `<button type="button" class="${v === now ? "on" : ""}" data-k="try-${key}:${i}" aria-pressed="${v === now}">${esc(n)}</button>`).join("")}</div></section>` : "");
    put($("try").querySelector("header"), `<h2 id="tryT">${T.trial.title(esc(id), esc(c.title))}</h2>${kb(S.theme ? T.dark : T.light, S.theme ? "moon" : "sun", "theme", "ln", { title: T.themeTitle })}${kb(T.trial.reset, "rotate-ccw", "try-reset", "ln")}${kb("", "x", "try-close", "", { "aria-label": T.close })}`);
    put(box, `<div class="${root(" k-cell")}" style="width:min(${c.width}px,100%)">${trialHtml()}</div>`, "", true);
    put($("tryUi"), `${pills(T.states, "state", (c.states || []).map((s) => [s, s]), data.state)}${pills(T.variants, "variant", c.variants, variant)}${pills(T.sizes, "size", c.sizes, size)}<p class="m">${box.querySelector("button,input,select,textarea,a,[tabindex]") ? T.trial.lead : T.trial.still}</p>`);
    $("tryAct").innerHTML = trial.last;
    if (inside && !box.contains(document.activeElement)) box.focus({ preventScroll: true });
  }
  function bindTrial() {
    const box = $("tryBox"), later = (fn) => { const now = trial; setTimeout(() => { if (trial === now) { fn(); drawTrial(); } }, LAG); };
    box.addEventListener("click", (e) => {
      if (e.target.closest("a")) e.preventDefault();
      const n = e.target.closest("[data-act]") || e.target.closest("button, a"); if (!n || n.disabled) return;
      const does = n.dataset.act || "", m = does.match(/^([a-z]+):?(.*)$/s) || ["", "", ""], act = X.components[trial.id].try?.act;
      trial.last = act ? "" : does ? T.trial.asked(`<code>${esc(does)}</code>`) : T.trial.pressed;
      if (!act) { $("tryAct").innerHTML = trial.last; return; } // nothing to redraw, so a ticked box stays ticked
      act(trial.data, m[1], m[2], later); drawTrial();
    });
    box.addEventListener("input", (e) => { const k = e.target.dataset.in, input = X.components[trial.id].try?.input; if (k && input) { input(trial.data, k, e.target.value); drawTrial(); tell(box); } });
    box.addEventListener("submit", (e) => e.preventDefault());
    bindDialog($("try"), () => { trial = null; }); // an answer that is still on its way finds nothing to change
  }
  const again = (change = {}) => { startTrial(trial.id, { ...trial, ...change }); drawTrial(); };

  /* ---------- Files ---------- */
  let loose = null; // a text that is no file, shown because the browser refused to copy it
  function drawFiles() {
    fileList();
    if ($("dlg").open) $("dlg").append(voice);
  }
  function fileList() {
    if (loose) return put($("dlg"), `<header><h2 id="dlgT">${T.tokensCopied}</h2>${kb("", "x", "closedlg", "", { "aria-label": T.close })}</header><div class="k-one"><p>${T.byHand}</p><pre tabindex="0">${esc(loose)}</pre></div>`);
    put($("dlg"), `<header><h2 id="dlgT">${T.filesTitle}</h2>${kb(T.copy, "copy", "copyfile", "ln")}${kb("", "x", "closedlg", "", { "aria-label": T.close })}</header><div><nav aria-label="${T.files}">${Object.keys(X.files).map((f) => `<button type="button" class="k-b${f === S.file ? " on" : ""}" data-k="file:${esc(f)}"${f === S.file ? ' aria-current="true"' : ""}>${esc(f)}</button>`).join("")}</nav><pre tabindex="0">${esc(X.files[S.file]())}</pre></div>`);
  }
  async function clip(text, what) {
    try { await navigator.clipboard.writeText(text); say(`${what} ${T.copied}`); return true; } catch (e) { say(T.noCopy); return false; }
  }
  const flash = async (b, p) => {
    const ok = await p; await new Promise(whenFree); // the panel may be drawn again in between
    const s = (b.isConnected ? b : document.querySelector(`[data-k="${b.dataset.k}"]`))?.querySelector("span"); if (!s) return;
    const was = (s.dataset.was ||= s.textContent); s.textContent = ok ? T.copyDone : T.copyFail; setTimeout(() => { s.textContent = was; }, 1400);
  };
  /* Copy the changed tokens. If the browser refuses, show them selected, so that the keyboard can copy them. */
  async function copyTokens() {
    const text = JSON.stringify(tokenChanges(), null, 2), ok = await clip(text, T.tokensCopied);
    if (ok) say(`${T.tokensCopied} ${T.copied} ${lowNote()}`.trim());
    else { loose = text; drawFiles(); pop($("dlg")); const pre = $("dlg").querySelector("pre"); pre.focus(); getSelection()?.selectAllChildren(pre); }
    return ok;
  }

  /* ---------- Controls ---------- */
  function onClick(e) {
    const b = e.target.closest("[data-k]"); if (!b) { if (document.body.classList.contains("tree") && !e.target.closest("#tree, #tbtn")) tree(false); return; }
    const [, a, x, y] = b.dataset.k.match(/^(state|ex):(.*):(\d+)$/s) || b.dataset.k.match(/^([^:]*)(?::(.+))?$/s), one = trial && X.components[trial.id];
    const run = {
      toolv: () => setTool("v"), toolh: () => setTool("h"), wires: () => { S.wires = !S.wires; wiresOn(); }, in: () => zoomAt(1.25), out: () => zoomAt(0.8), full: () => zoomAt(1 / cam.z), all: () => fly(rect.all),
      fithit: fitSel, untrace: unfilter, sheet: () => { const on = document.body.classList.toggle("sheet"); b.setAttribute("aria-expanded", on); },
      open: () => { if (slim.matches) tree(false, V); if (x.startsWith("tok:")) { select(null); const n = I.querySelector(`[data-t="${x.slice(4)}"]`); if (slim.matches) document.body.classList.add("sheet"); n?.scrollIntoView({ block: "center" }); n?.focus(); } else open(x, { to: true }); },
      trace: () => (S.trace === x ? unfilter() : filter(x)),
      state: () => { S.st[x] = +y; drawInsp(); }, ex: () => { S.ex[x] = +y; drawInsp(); },
      undo: () => { commitTok(); S.tok = S.undo.pop() || {}; paintTokens(); drawTok(); }, reset: () => { commitTok(); S.undo.push(copy(S.tok)); S.tok = {}; paintTokens(); drawTok(); },
      copytok: () => flash(b, copyTokens()),
      rerun: () => { X.tests.rerun(); refreshBoards(flagged("tests")); drawInsp(); say(`${X.tests.results().filter((r) => r.pass).length} ${T.passCount}`); },
      file: () => { loose = null; S.file = x; drawFiles(); if (!$("dlg").open) pop($("dlg")); $("dlg").querySelector("pre").scrollTop = 0; }, copyfile: () => flash(b, clip(X.files[S.file](), S.file)), closedlg: () => $("dlg").close(),
      try: () => { startTrial(x); drawTrial(); pop($("try")); $("tryBox").scrollTop = 0; }, "try-reset": () => again(), "try-close": () => $("try").close(), theme: flipTheme, fam: () => { if (slim.matches) tree(false, V); openFam(x); },
      "try-state": () => again({ start: one.states[x] }), "try-variant": () => again({ variant: one.variants[x][0] }), "try-size": () => again({ size: one.sizes[x][0] }),
      play: () => { begin({ ...X.prototype.from(x)(), sc: "" }); enter(); }, dev: () => { const tab = b.closest(".k-tabs"); P.dev = x; drawPlay(); if (!tab) enter(); }, sc: () => startScene(x), rescene: () => startScene(P.sc), help: () => X.prototype.help[x](), drop: () => { P.drop = !P.drop; drawSide(); },
    }[a] || (X.prototype?.commands?.[a] && (() => X.prototype.commands[a](x)));
    run?.();
  }
  const drawTheme = () => { $("theme").innerHTML = ic(S.theme ? "moon" : "sun") + `<span>${T.product} ${S.theme ? T.darkLow : T.lightLow}</span>`; $("theme").title = T.themeTitle; };
  function flipTheme() { S.theme = S.theme ? 0 : 1; paintTokens(); drawTheme(); refreshBoards(flagged("tokens")); drawInsp(); if (trial) drawTrial(); }
  let stale = false; // boards need measuring again if fonts finished loading while the canvas was hidden
  function setMode(m) {
    S.mode = m;
    document.body.classList.toggle("play", m === "play"); document.body.classList.remove("sheet", "tree");
    for (const [n, k] of [["mCanvas", "canvas"], ["mPlay", "play"]]) { $(n).classList.toggle("on", m === k); $(n).setAttribute("aria-pressed", m === k); }
    if (m === "play") { if (!P) return startScene(X.prototype.first); drawPlay(); } else { if (stale) { stale = false; arrange(); Object.assign(cam, goal(home())); } drawInsp(); paint(); }
  }

  /* ---------- Prototype: one or more clients on one mock ---------- */
  const LAG = 420, openLog = new Set();
  const devs = () => Object.keys(X.prototype.devices);
  function record(dev, req, res, lost) { P.log.unshift({ n: ++P.n, dev, role: req.role, method: req.method, path: req.path, req: req.body, op: res.op, status: lost ? 0 : res.status, res: res.body }); P.log.length = Math.min(P.log.length, 40); }
  /* A retry reuses its idempotency key until a response actually arrives. */
  function send(dev, req, then) {
    const sig = JSON.stringify([req.role, req.path, req.body]);
    req.key = P.keys[sig] ||= `k-${dev}-${++P.n}`;
    const lost = P.drop; P.drop = false; P.last = { dev, req, then };
    const res = X.prototype.api(P.db, req);
    record(dev, req, res, lost);
    const now = P;
    drawPlay();
    setTimeout(() => {
      if (P !== now) return;
      if (!lost) delete P.keys[sig];
      P[dev].busy = "";
      X.prototype.then[then](lost ? { status: 0, body: { code: "OFFLINE" } } : res, req);
      drawPlay();
    }, LAG);
  }
  function begin(state) {
    P = { log: [], keys: {}, n: 0, drop: false, last: null, ...state };
    P.dev ||= devs()[0];
    X.prototype.begin(P);
    if (S.mode !== "play") setMode("play"); else drawPlay();
  }
  const startScene = (k) => begin({ ...X.prototype.scenes[k].make(), sc: k });
  function bindStage() {
    stage.addEventListener("click", (e) => { const n = e.target.closest("[data-act]"), dv = e.target.closest(".k-dev"); if (!n || !dv || n.disabled) return; const m = n.dataset.act.match(/^([a-z]+):?(.*)$/s); X.prototype.act(dv.dataset.dev, m[1], m[2]); });
    stage.addEventListener("input", (e) => { const k = e.target.dataset.in, dv = e.target.closest(".k-dev"); if (k && dv) { X.prototype.input?.(dv.dataset.dev, k, e.target.value); tell(stage); } });
    stage.addEventListener("keydown", (e) => { const dv = e.target.closest(".k-dev"); if (e.key === "Escape" && dv) X.prototype.escape?.(dv.dataset.dev); });
    $("side").addEventListener("toggle", (e) => { const n = +e.target.dataset?.n; if (n) e.target.open ? openLog.add(n) : openLog.delete(n); }, true);
  }

  /* Stage layout: the active device is large, the others stay visible. */
  function drawPlay() {
    if (S.mode !== "play") return;
    const D = X.prototype.devices;
    if (!stage.firstChild) stage.innerHTML = devs().map((d) => `<div class="k-cap" data-cap="${d}"></div><div class="k-dev ${d}${D[d].phone ? " pho" : ""}" data-dev="${d}" style="width:${D[d].width}px"><div class="k-sh" role="group" tabindex="-1" aria-label="${esc(D[d].name)}"></div><button type="button" class="k-sw" data-k="dev:${d}"></button></div>`).join("");
    for (const d of devs()) {
      const el = stage.querySelector(`.k-dev[data-dev="${d}"]`);
      put(el.firstChild, D[d].html(P), "h1, h2", true);
      el.classList.toggle("on", P.dev === d); el.firstChild.inert = P.dev !== d; el.lastChild.setAttribute("aria-label", D[d].use || D[d].name);
    }
    placeDevs(); drawSide();
  }
  function placeDevs() {
    // Devices share the stage while there is room. A wide screen beside a phone needs more, or it would be too small to use.
    const D = X.prototype.devices, all = devs(), tabs = document.querySelector(".k-tabs"), box = $("play"), w = box.clientWidth, h = box.clientHeight, on = P.dev, set = {};
    const [a, b] = all, mixed = all.length === 2 && D[a].phone && !D[b].phone, thin = w < (mixed ? 1000 : 760), W = (d) => D[d].width, Hh = (d) => D[d].height;
    if (thin) {
      const H = h - 156, r = Math.min(1, (w - 44) / W(on), H / Hh(on)), c = Math.max(0.8, Math.min(1, (w - 24) / W(on))); // smaller than this, its controls are hard to hit
      set[on] = D[on].phone ? [(w - W(on) * r) / 2, 24, Math.max(r, 0.72)] : [12, 20, c];
      if (D[on].phone && r < 0.72) set[on][0] = (w - W(on) * 0.72) / 2;
    } else if (mixed) {
      const H = h - 104, g = 40, pr = on === a ? Math.min(1, H / Hh(a)) : Math.min(0.52, Math.max(0.36, (w * 0.17) / W(a))), rest = w - W(a) * pr - g * 3, pc = Math.min(rest / W(b), H / Hh(b), 1.15);
      const total = W(a) * pr + g + W(b) * pc, x = Math.max(g, (w - total) / 2);
      set[a] = [x, 62 + (H - Hh(a) * pr) / 2, pr]; set[b] = [x + W(a) * pr + g, 62 + (H - Hh(b) * pc) / 2, pc];
    } else {
      const H = h - 104, g = 56, sum = all.reduce((s, d) => s + W(d), 0), z = Math.min(1, (w - g * (all.length + 1)) / sum, H / Math.max(...all.map(Hh)));
      let x = (w - sum * z - g * (all.length - 1)) / 2;
      for (const d of all) { set[d] = [x, 62 + (H - Hh(d) * z) / 2, z]; x += W(d) * z + g; }
    }
    let right = 0, low = 0;
    for (const d of all) {
      const n = stage.querySelector(`.k-dev[data-dev="${d}"]`), cap = stage.querySelector(`[data-cap="${d}"]`), s = set[d];
      n.style.display = cap.style.display = s ? "" : "none"; if (!s) continue;
      n.style.transform = `translate(${s[0]}px,${s[1]}px) scale(${s[2]})`;
      cap.style.left = s[0] + "px"; cap.style.top = s[1] - (D[d].phone ? 40 : 30) + "px"; cap.style.display = thin ? "none" : "";
      cap.innerHTML = `<b>${D[d].name}</b> ${D[d].user?.(P) || ""}`;
      right = Math.max(right, s[0] + W(d) * s[2] + 12); low = Math.max(low, s[1] + Hh(d) * s[2] + (thin ? 76 : 20));
    }
    stage.style.width = right > w ? right + "px" : ""; stage.style.height = low > h ? low + "px" : "";
    tabs.hidden = !thin || all.length < 2;
    put(tabs, `<div class="k-seg" role="group" aria-label="${T.device}">${all.map((d) => `<button type="button" class="k-b${P.dev === d ? " on" : ""}" data-k="dev:${d}" aria-pressed="${P.dev === d}">${D[d].tab || D[d].name}</button>`).join("")}</div>`);
  }
  /* Go into a device, for a control that disappears once the device is on. */
  const enter = () => stage.querySelector(".k-dev.on > .k-sh")?.focus({ preventScroll: true });
  function drawSide() {
    const { devices: D, scenes, controls, api } = X.prototype, s = scenes[P.sc]; let going = true;
    const list = s ? s.steps.map(({ on, text, done, help, label }) => { const ok = going && !!done(P), now = going && !ok; if (!ok) going = false; return `<li class="${ok ? "done" : now ? "now" : ""}"${now ? ' aria-current="step"' : ""}><div>${text}${now && help ? `<br>${kb(label, "", "help:" + help, "k-pri")}` : now && P.dev !== on ? `<br>${kb(D[on].open || D[on].name, D[on].phone ? "smartphone" : "monitor", "dev:" + on, "ln")}` : ""}</div></li>`; }).join("") : "";
    const menu = Object.entries(scenes).map(([k, x]) => (k === P.sc ? `<div><b>${esc(x.title)}</b><p>${x.text}</p><ol>${list}</ol></div>` : `<button type="button" data-k="sc:${k}">${esc(x.title)}${ic("play")}</button>`)).join("");
    const log = P.log.map((l) => `<details data-n="${l.n}"${openLog.has(l.n) ? " open" : ""}><summary data-t="log:${l.n}"><span class="k-res${l.status >= 400 || !l.status ? " bad" : ""}">${l.status || T.lost}</span><b>${esc(l.op)}</b><small>${D[l.dev].log?.(l) || D[l.dev].name.toLowerCase()}</small></summary><div><p>${l.method} ${esc(l.path)}</p>${l.req && Object.keys(l.req).length ? code(l.req) : ""}<p>${l.status ? T.answer : `${T.lostTo} ${D[l.dev].name.toLowerCase()}`}</p>${code(l.res)}</div></details>`).join("");
    const lose = api ? `<label><div class="k-line"><span>${T.drop}</span><span class="k-tg"><input type="checkbox" data-k="drop"${P.drop ? " checked" : ""}></span></div></label>` : "";
    put($("side"), `<button type="button" id="grab" data-k="sheet" aria-expanded="${document.body.classList.contains("sheet")}"><span>${s ? esc(s.title) : T.free}</span>${ic("chevron-up")}</button><section class="k-sc"><h2>${T.scenes}</h2>${menu}</section><section class="k-sim"><h2>${T.simulation}</h2>${controls?.(P) || ""}${lose}${P.sc ? kb(T.again, "rotate-ccw", "rescene", "ln") : ""}</section>${api ? `<section class="k-log"><h2>${T.log}</h2>${log || `<p>${T.noLog}</p>`}</section>` : ""}`, '[aria-current="step"], h2');
  }

  /* ---------- Start ---------- */
  function goHash(at = location.hash) {
    const h = at.slice(1).toLowerCase();
    if (X.prototype && ["prototipe", "prototype"].includes(h)) return setMode("play"), true;
    if (X.boards[h]) { if (S.mode !== "canvas") setMode("canvas"); select({ k: "board", id: h }, { to: true }); return true; }
    if (X.sections[h]) { if (S.mode !== "canvas") setMode("canvas"); select({ k: "sec", id: h }); fly(rect[h]); return true; }
    return false;
  }
  const home = () => X.home?.(rect, slim.matches) || (slim.matches && rect[X.first]) || rect.all;
  function define(project) {
    X = { items: {}, trace: [], leftOut: {}, unknown: {}, components: {}, boards: {}, sections: {}, files: {}, ...project };
    T = STUDIO_TEXT[X.lang] || STUDIO_TEXT.en;
    G = gaps();
    for (const s of Object.values(X.sections)) if (s.groups) s.rows = s.groups.flatMap((g) => g.rows);
    boardOf = {};
    for (const [k, b] of Object.entries(X.boards)) if (b.id && !b.ref) boardOf[b.id] = k;
    X.bands ||= [Object.keys(X.sections)];
    S.file ||= Object.keys(X.files)[0] || "";
    if (X.first) S.sel = { k: "board", id: X.first };
    return X;
  }
  function run(old) {
    const firstHash = location.hash;
    if (old?.S) { Object.assign(S, old.S); P = old.P || null; if (P) X.prototype?.begin(P); }
    document.head.insertAdjacentHTML("beforeend", '<style id="tok"></style>');
    document.body.insertAdjacentHTML("afterbegin", shell());
    voice = $("say"); V = $("cv"); Wd = $("world"); I = $("insp"); stage = $("stage"); calm = matchMedia("(prefers-reduced-motion: reduce)"); slim = matchMedia("(max-width: 1040px)");
    INDEX = buildIndex();
    bindCanvas(); bindTree(); bindInsp(); bindStage(); bindTrial();
    document.addEventListener("click", onClick);
    bindDialog($("dlg"));
    $("theme").onclick = flipTheme;
    $("mCanvas").onclick = () => setMode("canvas"); $("mPlay").onclick = () => setMode("play");
    paintTokens(); drawTheme(); drawDock(); buildWorld();
    setMode(S.mode); wiresOn();
    if (old?.S && S.cam) Object.assign(cam, S.cam); else Object.assign(cam, goal(home()));
    paint(); select(S.sel);
    if (S.trace) markTrace();
    if (!old?.S && firstHash.length > 1) goHash(firstHash);
    document.fonts.ready.then(() => { if (S.mode === "play") { stale = true; return; } arrange(); if (!old?.S && !anim) Object.assign(cam, goal(rect[firstHash.slice(1).toLowerCase()] || home())); paint(); });
    addEventListener("hashchange", () => goHash());
    let seen = V.clientWidth > 0 || S.mode === "play";
    const ro = new ResizeObserver(() => { if (S.mode === "play" && P) return placeDevs(); if (!seen && V.clientWidth) { seen = true; Object.assign(cam, goal(home())); } paint(); });
    ro.observe(V); ro.observe($("play"));
  }
  function start() {
    if (!Object.keys(X.sections).length) { document.body.innerHTML = `<div class="k-none"><h1>${T.noData}</h1><p>${T.noDataHelp}</p>${code("node studio/build.mjs .")}</div>`; return; }
    const hot = self.claude?.hot; // lets a host that reloads the page restore the session
    hot?.snapshot?.(() => ({ S, P }));
    if (hot?.ready) hot.ready(run); else run(hot?.data);
  }

  return {
    define, start, tool: STUDIO_TOOL, project: () => X, text: () => T,
    esc, attr, copy, ic, code, pretty, flat, chip, chips, kb,
    tokVal, contrast, cssName, tokenChanges, palette, sizes, kit, impact, kindOf, missing, gapBoard,
    say, send, record, draw: drawPlay, last: () => P.last,
  };
})();

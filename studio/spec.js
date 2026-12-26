/* Reads the specification files of a project and turns them into boards.
   Studio.files is the raw text of each file, written to data.js by build.mjs.
   Studio.fromSpec(views) adds what the files cannot hold: drawn screens, components and a prototype. */
Object.assign(Studio, (() => {
  const { esc, chip, code } = Studio;
  const KIND = { REQ: "req", BR: "br", SCR: "scr", CMP: "cmp", TC: "tc", OQ: "oq" };
  const NAME = /^[a-z0-9][\w.-]*$/i, HEX = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i; // a token name becomes a CSS variable and a color goes into a style
  const ID = /\b[A-Z]{2,4}-\d{2,3}\b/g, STARTS = /^([A-Z]{2,4}-\d{2,3})\b[\s·.:|-]*(.*)$/s;
  const bare = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").trim();

  /* ---------- Markdown: headings, paragraphs, lists, tables and code ---------- */
  const cells = (line) => line.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
  function markdown(text) {
    const lines = text.replace(/\r/g, "").split("\n"), doc = { title: "", parts: [{ title: "", blocks: [] }] };
    const add = (b) => doc.parts.at(-1).blocks.push(b);
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i], h = l.match(/^(#{1,6})\s+(.*)$/);
      if (h) { if (h[1].length === 1) doc.title ||= bare(h[2]); else if (h[1].length === 2) doc.parts.push({ title: h[2].trim(), blocks: [] }); else add({ t: "h", text: h[2] }); }
      else if (l.startsWith("```")) { const from = ++i; while (i < lines.length && !lines[i].startsWith("```")) i++; add({ t: "code", lang: l.slice(3).trim(), text: lines.slice(from, i).join("\n") }); }
      else if (/^\s*\|/.test(l) && /^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1] || "")) { const head = cells(l), rows = []; for (i += 2; /^\s*\|/.test(lines[i] || ""); i++) rows.push(cells(lines[i])); i--; add({ t: "table", head, rows }); }
      else if (/^\s*([-*]|\d+\.)\s/.test(l)) { const items = [], ordered = /^\s*\d/.test(l); for (; /\S/.test(lines[i] || "") && !/^(#|```|\s*\|)/.test(lines[i]); i++) { const m = lines[i].match(/^\s*(?:[-*]|\d+\.)\s+(.*)$/); if (m) items.push(m[1]); else items[items.length - 1] += " " + lines[i].trim(); } i--; add({ t: "list", ordered, items }); }
      else if (/\S/.test(l)) { const from = i; while (/\S/.test(lines[i + 1] || "") && !/^(#|```|\s*\||\s*([-*]|\d+\.)\s)/.test(lines[i + 1])) i++; add({ t: "p", text: lines.slice(from, i + 1).join(" ") }); }
    }
    return doc;
  }

  /* ---------- YAML: the block and flow forms that OpenAPI files use. Tags and several documents are refused. ---------- */
  function yaml(text) {
    const lines = [];
    text.replace(/\r/g, "").split("\n").forEach((raw, n) => lines.push({ n: n + 1, raw, pad: raw.search(/\S/), s: raw.trim() }));
    let at = 0;
    const fail = (l, why) => { throw new Error(`line ${l?.n ?? lines.length}: ${why}`); };
    const skip = () => { while (at < lines.length && (lines[at].pad < 0 || lines[at].s[0] === "#" || (lines[at].s === "---" && !at))) at++; return lines[at]; };
    const noNote = (s) => { let q = ""; for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if ((c === "\\" && q === '"') || (c === "'" && q === c && s[i + 1] === c)) i++; else if (c === q) q = ""; } else if ((c === '"' || c === "'") && (!i || /[\s[{,:]/.test(s[i - 1]))) q = c; else if (c === "#" && (!i || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd(); } return s; };
    const plain = (s) => (/^(~|null|Null|NULL|)$/.test(s) ? null : /^(true|True|TRUE)$/.test(s) ? true : /^(false|False|FALSE)$/.test(s) ? false : /^[-+]?(0|[1-9]\d*)(\.\d*)?(e[-+]?\d+)?$/i.test(s) || /^[-+]?\.\d+(e[-+]?\d+)?$/i.test(s) ? Number(s) : s);
    // Only completed mappings in this document can be reused. Charge every
    // occurrence, including nested aliases, before a board can stringify it.
    const anchors = new Map();
    let remaining = 1000000;
    const invalid = (l, why) => fail(l, `${why}, write the mapping inline instead`);
    function anchor(name, l, read) {
      anchors.set(name, null);
      const value = read();
      if (!value || typeof value !== "object" || Array.isArray(value)) invalid(l, `&${name} is not supported on non-mappings`);
      anchors.set(name, value);
      return value;
    }
    function alias(name, l) {
      if (!anchors.has(name)) invalid(l, `undefined alias *${name}`);
      const value = anchors.get(name);
      if (!value) invalid(l, `recursive alias *${name}`);
      function count(item, depth) {
        remaining -= typeof item === "string" ? item.length + 1 : 1;
        if (remaining < 0 || depth > 100) invalid(l, "alias expansion limit exceeded");
        if (item && typeof item === "object") for (const key of Object.keys(item)) {
          remaining -= key.length;
          count(item[key], depth + 1);
        }
      }
      count(value, 0);
      return value;
    }
    const marker = /^([&*])([^\s,\[\]{}]+)/;
    function flow(s, l) {
      let i = 0;
      const ws = () => { while (/\s/.test(s[i] || "")) i++; };
      const quoted = () => { const q = s[i], from = i++; for (; i < s.length; i++) { if (q === '"' && s[i] === "\\") i++; else if (s[i] === q) { if (q === "'" && s[i + 1] === "'") i++; else break; } } if (s[i] !== q) fail(l, "a quote is not closed"); const t = s.slice(from, ++i); try { return q === '"' ? JSON.parse(t) : t.slice(1, -1).replace(/''/g, "'"); } catch { return fail(l, "unsupported escape in a quoted text"); } };
      const value = (inside) => {
        ws();
        if (s[i] === "&" || s[i] === "*") {
          const token = s.slice(i).match(marker);
          if (!token) invalid(l, "missing anchor or alias name");
          i += token[0].length;
          return token[1] === "*" ? alias(token[2], l) : anchor(token[2], l, () => value(inside));
        }
        if (s[i] === '"' || s[i] === "'") return quoted();
        if (s[i] === "[") { const out = []; i++; for (ws(); s[i] !== "]"; ws()) { if (i >= s.length) fail(l, "a list is not closed"); out.push(value(true)); ws(); if (s[i] === ",") i++; else if (s[i] !== "]") fail(l, "expected , or ] in a list"); } i++; return out; }
        if (s[i] === "{") {
          const out = {};
          i++;
          for (ws(); s[i] !== "}"; ws()) {
            if (i >= s.length) fail(l, "a map is not closed");
            let k;
            if (/["']/.test(s[i])) k = quoted();
            else {
              const from = i;
              while (i < s.length && !/[:,}]/.test(s[i])) i++;
              k = s.slice(from, i).trim();
              if (k === "<<") invalid(l, "unsupported merge key <<");
            }
            ws();
            if (s[i] !== ":") fail(l, "expected : in a map");
            i++;
            out[k] = value(true);
            ws();
            if (s[i] === ",") i++;
            else if (s[i] !== "}") fail(l, "expected , or } in a map");
          }
          i++;
          return out;
        }
        const from = i; while (i < s.length && !(inside && /[,\]}]/.test(s[i]))) i++;
        return plain(s.slice(from, i).trim());
      };
      const v = value(false); ws();
      if (i < s.length) fail(l, `unexpected text "${s.slice(i, i + 20)}"`);
      return v;
    }
    /* A value that starts on this line and may continue on deeper ones. */
    function scalar(first, pad, l) {
      const block = first.match(/^([|>])(\S*)\s*(#.*)?$/);
      if (block) {
        if (!["", "-"].includes(block[2])) fail(l, `"${block[1]}${block[2]}" is not supported, use ${block[1]} or ${block[1]}-`);
        const body = []; let base = -1;
        for (; at < lines.length && (lines[at].pad < 0 || lines[at].pad > pad); at++) { if (base < 0 && lines[at].pad >= 0) base = lines[at].pad; body.push(lines[at].pad < 0 ? "" : lines[at].raw.slice(base)); }
        while (body.length && !body.at(-1)) body.pop();
        const t = block[1] === "|" ? body.join("\n") : body.join("\n").replace(/([^\n])\n(?=[^\n\s])/g, "$1 ").replace(/\n\n/g, "\n");
        return block[2] === "-" ? t : t + "\n";
      }
      if (/^[&*]/.test(first)) {
        const token = noNote(first).match(marker);
        if (!token) invalid(l, "missing anchor or alias name");
        const tail = noNote(first).slice(token[0].length).trim();
        if (token[1] === "*") {
          if (tail) invalid(l, "unexpected text after alias");
          return alias(token[2], l);
        }
        return anchor(token[2], l, () => tail ? scalar(tail, pad, l) : node(pad + 1));
      }
      if (/^[!%@]/.test(first)) fail(l, `"${first.slice(0, 12)}" is not supported`);
      let s = noNote(first);
      const open = (t) => { let q = "", d = 0; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if ((c === "\\" && q === '"') || (c === "'" && q === c && t[i + 1] === c)) i++; else if (c === q) q = ""; } else if (/["']/.test(c) && (!i || /[\s[{,:]/.test(t[i - 1]))) q = c; else if (/[[{]/.test(c)) d++; else if (/[\]}]/.test(c)) d--; } return q || d > 0; };
      const special = /^["'[{]/.test(s);
      while (at < lines.length && (special ? open(s) : true)) { const next = lines[at]; if (next.pad < 0) { if (special) { at++; continue; } break; } if (next.pad <= pad && !(special && /^[\]}]/.test(next.s))) break; if (next.s[0] === "#") { at++; continue; } s += " " + noNote(next.s); at++; }
      if (!special && /:(\s|$)/.test(s)) fail(l, "put quotes around a text that contains a colon, and check the indentation");
      return special ? flow(s, l) : plain(s);
    }
    const KEY = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#[\]{},"'&*!|>%@`-][^#]*?|-[^\s#][^#]*?):(?:\s+(.*))?$/;
    function node(pad) {
      const l = skip();
      if (!l || l.pad < pad) return null;
      if (/^ *\t/.test(l.raw)) fail(l, "indent with spaces, not tabs");
      if (/^-(\s|$)/.test(l.s)) {
        const out = [], own = l.pad;
        for (let x = skip(); x && x.pad === own && /^-(\s|$)/.test(x.s); x = skip()) {
          const rest = x.s.slice(1), inner = own + 1 + rest.search(/\S/);
          if (!rest.trim() || rest.trim()[0] === "#") { at++; out.push(node(own + 1)); }
          else if (KEY.test(rest.trim()) || /^-\s/.test(rest.trim())) { x.pad = inner; x.s = rest.trim(); out.push(node(inner)); }
          else { at++; out.push(scalar(rest.trim(), own, x)); }
        }
        return out;
      }
      if (!KEY.test(l.s)) { at++; return scalar(l.s, l.pad - 1, l); }
      const out = {}, own = l.pad;
      for (let x = skip(); x && x.pad >= own; x = skip()) {
        const m = x.pad === own && x.s.match(KEY);
        if (!m) fail(x, "expected a key at this indentation");
        const k = /^["']/.test(m[1]) ? flow(m[1], x) : m[1], v = m[2] === undefined || m[2][0] === "#" ? "" : m[2];
        if (m[1] === "<<") invalid(x, "unsupported merge key <<");
        if (k in out) fail(x, `"${k}" appears twice`);
        at++;
        if (v) out[k] = scalar(v, own, x);
        else { const next = skip(); out[k] = next && (next.pad > own || (next.pad === own && /^-(\s|$)/.test(next.s))) ? node(next.pad) : null; }
      }
      return out;
    }
    const v = node(0);
    if (skip()) fail(lines[at], "this line does not belong to the document above");
    return v;
  }

  /* ---------- Contract ---------- */
  function operations(api) {
    const at = (v) => { for (let n = 0; v?.$ref && n < 9; n++) v = v.$ref.startsWith("#/") ? v.$ref.split("/").slice(1).reduce((o, k) => o?.[k.replace(/~1/g, "/").replace(/~0/g, "~")], api) : undefined; return v; };
    const samples = (o) => { const c = Object.values(at(o)?.content || {})[0]; if (!c) return []; if (c.example !== undefined) return [["", c.example]]; const l = Object.entries(c.examples || {}).flatMap(([k, x]) => { const sample = at(x); return sample ? [[sample.summary || k, sample.value]] : []; }); return l.length ? l : at(c.schema)?.example !== undefined ? [["", at(c.schema).example]] : []; };
    const out = Object.create(null); // a word such as "constructor" is not an operation
    for (const [path, item] of Object.entries(api?.paths || {})) for (const m of ["get", "put", "post", "patch", "delete", "head", "options"]) {
      const o = item[m]; if (!o) continue;
      const params = [...(item.parameters || []), ...(o.parameters || [])].map(at).filter(Boolean), sent = samples(o.requestBody);
      const show = (p) => p.example ?? at(p.schema)?.example ?? Object.values(p.examples || {})[0]?.value;
      const url = path.replace(/\{([^}]+)\}/g, (all, n) => { const v = show(params.find((p) => p.in === "path" && p.name === n) || {}); return v === undefined ? all : v; });
      const query = params.filter((p) => p.in === "query" && show(p) !== undefined).map((p) => `${p.name}=${show(p)}`).join("&");
      const answers = Object.entries(o.responses || {}).flatMap(([status, r]) => { const l = samples(r), d = at(r)?.description || ""; return (l.length ? l : [["", undefined]]).map(([name, body]) => ({ status: +status || status, title: `${status} ${name || d}`.trim(), why: d, body })); });
      out[o.operationId || `${m} ${path}`] = { method: m.toUpperCase(), path, summary: o.summary || o.description || "", line: `${m.toUpperCase()} ${url}${query ? "?" + query : ""}`, sent, answers };
    }
    return out;
  }

  /* ---------- Facts: one entry per ID, taken from the first table, heading or list that defines it ---------- */
  const ORDER = ["PRD.md", "DOMAIN.md", "DESIGN.md", "COMPONENTS.md", "ARCHITECTURE.md", "TESTS.md"];
  function read(files) {
    const docs = {}, items = Object.create(null), trace = [], leftOut = Object.create(null), unknown = Object.create(null), problems = [], twice = {};
    const names = [...ORDER.filter((f) => files[f]), ...Object.keys(files).filter((f) => /\.md$/.test(f) && !ORDER.includes(f))];
    for (const f of names) docs[f] = markdown(files[f]);
    let ops = {}, tokens = { color: {}, dimension: {} };
    if (files["openapi.yaml"]) try { ops = operations(yaml(files["openapi.yaml"])); } catch (e) { problems.push(`openapi.yaml, ${e.message}`); }
    if (files["tokens.json"]) try { tokens = colors(JSON.parse(files["tokens.json"]), problems); } catch (e) { problems.push(`tokens.json, ${e.message}`); }

    const define = (id, title, fields, file, where) => {
      const kind = KIND[id.split("-")[0]];
      if (!kind) return;
      if (items[id]) { if (items[id].file === file && where !== items[id].where && kind !== "cmp") twice[id] = file; return; }
      items[id] = { kind, title: bare(title) || id, fields: fields.filter(([, v]) => v && v !== "–" && v !== "—"), file, where };
    };
    const unread = (s, f) => { const m = bare(s).match(/^([A-Z]+)-(\d+)\b/); if (m && KIND[m[1]] && !/^\d{2,3}$/.test(m[2])) problems.push(`${m[0]} in ${f} is not read, use two or three digits such as ${m[1]}-01`); };
    for (const f of ORDER) docs[f]?.parts.forEach((p) => {
      const h = p.title.match(STARTS);
      unread(p.title, f);
      for (const b of p.blocks) for (const s of b.t === "table" ? b.rows.map((r) => r[0]) : b.t === "list" ? b.items : []) unread(s, f);
      if (h) define(h[1], h[2], p.blocks.flatMap((b) => (b.t === "list" ? b.items.map((x) => { const m = x.match(/^([^:]{2,40}):\s+(.*)$/s); return m ? [bare(m[1]), m[2]] : ["", x]; }) : b.t === "p" ? [["", b.text]] : [])), f, p);
      for (const b of p.blocks) {
        if (b.t === "table") for (const r of b.rows) { const m = bare(r[0]).match(STARTS); if (m) define(m[1], m[2] || r[1] || "", b.head.map((k, i) => [bare(k), r[i]]).slice(m[2] ? 1 : 2), f, b); }
        if (b.t === "list") for (const x of b.items) { const m = bare(x).match(STARTS); if (m) define(m[1], x.replace(/^[^A-Z]*[A-Z]+-\d+[\s·.:*-]*/, ""), [], f, b); }
      }
    });
    for (const [id, f] of Object.entries(twice)) problems.push(`${id} is defined twice in ${f}`);
    for (const [id, o] of Object.entries(ops)) items[id] = { kind: "op", title: id, op: o, fields: [], file: "openapi.yaml" };
    // The first table row that names an operation says who may call it.
    for (const id of Object.keys(ops)) for (const p of docs["DOMAIN.md"]?.parts || []) for (const b of p.blocks) if (b.t === "table" && !items[id].fields.length) { const r = b.rows.find((x) => bare(x[0]) === id); if (r) items[id].fields = b.head.map((k, i) => [bare(k), r[i]]).slice(1); }

    const idsIn = (s) => [...new Set([...(s.match(ID) || []).filter((x) => KIND[x.split("-")[0]]), ...bare(s).split(/[\s,;()]+/).filter((w) => ops[w])])];
    /* "TC-01 to TC-03" names three tests. */
    const spread = (s) => s.replace(/\b([A-Z]{2,4})-(\d{2,3})\s*(?:to|through|until|sampai|hingga|–|—|\.{2,3})\s*\1-(\d{2,3})\b/g, (all, k, a, z) => (+z > +a ? Array.from({ length: z - a + 1 }, (_, i) => `${k}-${String(+a + i).padStart(a.length, "0")}`).join(", ") : all));
    /* The columns follow docs/TRACEABILITY.md in the source repository, so this view and that check read the same links: a column holds one
       kind of ID, the first column of a kind counts, and text in other columns, such as an owner, links nothing. */
    const leads = (s) => { const m = bare(s).match(STARTS); return m ? KIND[m[1].split("-")[0]] : ops[bare(s).split(/[\s,;]/)[0]] ? "op" : ""; };
    const opsIn = (s) => [...new Set(bare(s).split(/[\s,;/&+]+/).filter((w) => ops[w] || (Object.keys(ops).length && !/[<>]/.test(s) && /^[a-z_][\w.-]*$/i.test(w) && !/^(and|dan|n)$/i.test(w))))];
    for (const p of docs["TRACEABILITY.md"]?.parts || []) for (const b of p.blocks) if (b.t === "table") {
      const kinds = b.head.reduce((all, h, c) => {
        const filled = b.rows.map((r) => r[c] || "").filter((s) => /\w/.test(s)), kind = /^op[eé]r/i.test(bare(h)) ? "op" : [...new Set(filled.map(leads))].find((k) => k && filled.filter((s) => leads(s) === k).length * 2 >= filled.length) || "";
        return [...all, all.includes(kind) ? "" : kind];
      }, []);
      // One column of IDs and a reason is the list of IDs that are left out on purpose.
      if (kinds.filter(Boolean).length < 2) { for (const r of b.rows) for (const id of idsIn(spread(r[0]))) leftOut[id] = r[1] || ""; continue; }
      for (const r of b.rows) {
        const row = [...new Set(kinds.flatMap((k, c) => (k === "op" ? opsIn(r[c] || "") : k ? idsIn(spread(r[c] || "")).filter((id) => KIND[id.split("-")[0]] === k) : [])))];
        if (row.length < 2) continue;
        trace.push(row);
        // Without a TESTS.md the trace row describes the test. With one, a test that it lacks is missing.
        if (!docs["TESTS.md"]) for (const id of row) if (id.startsWith("TC-") && !items[id]) { const rest = b.head.map((k, i) => [bare(k), r[i] || ""]).filter(([, v]) => v && !idsIn(v).length); items[id] = { kind: "tc", title: bare(rest[0]?.[1] || id), fields: rest.slice(1), file: "TRACEABILITY.md" }; }
      }
    }
    const said = (id) => { const x = items[id]; return idsIn([x.title, ...x.fields.map(([, v]) => v)].join(" ")).filter((o) => o !== id); };
    for (const id of Object.keys(items)) for (const o of said(id)) if (!items[o]) { problems.push(`${id} names ${o}, which no file defines`); (unknown[o] ||= []).push(id); }
    for (const o of new Set(trace.flat())) if (!items[o]) problems.push(`the trace names ${o}, which no file defines`);
    if (trace.length) for (const [id, x] of Object.entries(items)) if (["req", "br", "scr", "op", "tc"].includes(x.kind) && !(id in leftOut) && !trace.some((r) => r.includes(id))) problems.push(`${id} is not linked in TRACEABILITY.md`);
    return { docs, items, trace, leftOut, unknown, ops, tokens, problems, said };
  }
  /* tokens.json holds color.{name}.{light,dark,role} in any group, dimension.{name}.{value,min,max,role}, contrast [[text, [backgrounds], minimum]] */
  function colors(t, problems) {
    const color = {}, dimension = {}, left = (why) => { problems.push(`tokens.json, ${why}. It is left out`); };
    const named = (k) => NAME.test(k) || left(`the name ${JSON.stringify(k)} may only hold letters, digits, dots, dashes and underscores`);
    for (const [k, v] of Object.values(t).flatMap((group) => Object.entries(group || {})).filter(([, x]) => x?.light)) {
      const x = { light: v.light, dark: v.dark || v.light, role: String(v.role || v.use || ""), pairs: [] }, bad = ["light", "dark"].filter((d) => !HEX.test(x[d]));
      if (named(k)) { if (bad.length) left(`${k} needs a ${bad.join(" and a ")} color such as #1A2B3C`); else color[k] = x; }
    }
    for (const [k, v] of Object.entries(t.dimension || {})) {
      const x = { value: v?.value, min: v?.min ?? 0, max: v?.max ?? Math.max(32, v?.value * 2), role: String(v?.role || v?.use || "") };
      if (named(k)) { if ([x.value, x.min, x.max].every(Number.isFinite)) dimension[k] = x; else left(`${k} needs a number of pixels as value, min and max`); }
    }
    for (const [fg, on, min = 4.5] of t.contrast || []) for (const bg of [].concat(on)) {
      if (!color[fg] || !color[bg]) { problems.push(`tokens.json, contrast names ${color[fg] ? bg : fg}, which is not a color`); continue; }
      if (!(min >= 1 && min <= 21)) { problems.push(`tokens.json, contrast of ${fg} needs a target between 1 and 21`); continue; }
      color[fg].pairs.push({ on: bg, min });
      for (const d of ["light", "dark"]) { const r = Studio.contrast(color[fg][d], color[bg][d]); if (r < min) problems.push(`tokens.json, ${fg} on ${bg} is ${r.toFixed(2)}:1 in ${d}, below ${min}:1`); }
    }
    return { color, dimension };
  }

  /* ---------- Boards ---------- */
  function fromSpec(views = {}) {
    const files = Studio.files || {}, spec = read(files), { items, docs, trace, tokens, problems } = spec;
    const T = STUDIO_TEXT[views.lang] || STUDIO_TEXT.en, skill = (...n) => n.map((x) => `${Studio.tool.prefix}-${x}`).join(", ");
    const known = (id) => items[id] || spec.unknown[id] || (!items[id] && trace.some((r) => r.includes(id))); // an undefined ID stays an ID, so that it can say what is wrong
    /* Inline Markdown. Finished pieces are set aside, so a later step cannot change what is inside them. */
    const link = (s) => {
      const done = [], keep = (html) => `\u0001${done.push(html) - 1}\u0002`, id = (x) => (known(x) ? keep(chip(x)) : x);
      return esc(String(s).replace(/[\u0001\u0002]/g, "")).replace(/`([^`]+)`/g, (all, x) => (known(x) ? id(x) : keep(`<code>${x}</code>`))).replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(ID, id)
        .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\*([^*\s][^*]*)\*/g, "<em>$1</em>").replace(/\u0001(\d+)\u0002/g, (all, n) => done[n]);
    };
    const cell = (s) => { const all = bare(s).split(/\s*,\s*/); return all.every(known) ? all.map((x) => chip(x)).join(" ") : link(s); };
    const show = {
      p: (b) => `<p>${link(b.text)}</p>`, h: (b) => `<h3 class="k-h">${link(b.text)}</h3>`,
      list: (b) => `<${b.ordered ? "ol" : "ul"}>${b.items.map((x) => `<li${rowId(x)}>${link(x)}</li>`).join("")}</${b.ordered ? "ol" : "ul"}>`,
      table: (b) => `<table class="k-tab"><thead><tr>${b.head.map((x) => `<th>${link(x)}</th>`).join("")}</tr></thead><tbody>${b.rows.map((r) => `<tr${rowId(r[0])}>${b.head.map((_, i) => `<td>${cell(r[i] || "")}</td>`).join("")}</tr>`).join("")}</tbody></table>`,
      code: (b) => (/^stateDiagram/.test(b.text.trim()) ? steps(b.text) : code(b.text)),
    };
    const rowId = (s) => { const m = bare(s).match(STARTS); return m && known(m[1]) ? ` data-id="${m[1]}"` : ""; };
    const steps = (t) => `<ul class="k-steps">${t.split("\n").map((l) => l.match(/^\s*(\S+)\s*-->\s*(\S+)(?:\s*:\s*(.*))?$/)).filter(Boolean).map(([, a, b, by]) => `<li><b>${a === "[*]" ? "●" : esc(a)}</b><i>→</i><b>${b === "[*]" ? "■" : esc(b)}</b>${by ? `<span>${link(by)}</span>` : ""}</li>`).join("")}</ul>`;
    const boards = {}, rows = { brief: [], rules: [], base: [], parts: [], screens: [], contract: [], tests: [], work: [] };
    const slug = (s) => bare(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
    const put = (section, key, board) => { let k = key; for (let n = 2; boards[k] || rows[k]; n++) k = `${key}-${n}`; boards[k] = board; rows[section].push(k); return k; };
    const page = (section, file) => docs[file]?.parts.forEach((p, i) => {
      if (!p.blocks.length || (i && STARTS.test(p.title) && file === "TESTS.md")) return;
      const cols = Math.max(0, ...p.blocks.map((b) => (b.t === "table" ? b.head.length : 0))), title = i ? bare(p.title) : docs[file].title || T.overview;
      put(section, `${slug(file.replace(/\.md$/, "")) || "page"}${i ? "-" + slug(p.title) : ""}`, { title, width: cols > 5 ? 1180 : cols > 3 ? 980 : 640, trace: file === "TRACEABILITY.md" && cols > 0, html: () => `<div class="k-doc k-page"><h2>${link(title)}</h2>${p.blocks.map((b) => show[b.t](b)).join("")}</div>` });
    });

    page("brief", "PRD.md"); page("rules", "DOMAIN.md"); page("rules", "ARCHITECTURE.md");
    if (Object.keys(tokens.color).length) put("base", "tokens", { title: T.palette, width: 1180, tokens: true, html: () => `<div class="k-doc"><h2>${T.palette}</h2>${Studio.palette()}${Studio.sizes()}</div>` });
    page("base", "DESIGN.md");

    /* Components: the files name them, views.js draws them */
    const drawn = views.components || {}, components = {}, column = (x, name) => x.fields.find(([k]) => name.test(k)), kin = Object.create(null);
    const FAMILY = /^(family|group|keluarga|kelompok)$/i, DRAWN = [[/^(states?|keadaan)$/i, "state", (v) => v.states], [/^(variants?|varian)$/i, "variant", (v) => v.variants?.map((l) => l[1])], [/^(sizes?|ukuran)$/i, "size", (v) => v.sizes?.map((l) => l[1])]];
    for (const [id, x] of Object.entries(items)) if (x.kind === "cmp") {
      const v = drawn[id] || {}, family = bare(column(x, FAMILY)?.[1] || "");
      const about = x.fields.filter(([k]) => !FAMILY.test(k) && !DRAWN.some(([name, , list]) => name.test(k) && list(v))).map(([k, t]) => [k, link(t)]); // the inspector lists the family and what is drawn by itself
      // What the files promise and what is drawn must be the same list. A placeholder such as <states> promises nothing yet.
      if (v.demo) for (const [name, word, list] of DRAWN) {
        const said = column(x, name)?.[1], has = list(v) || [], low = (l) => l.map((t) => t.toLowerCase());
        if (!said || /[<>]/.test(said)) continue;
        const wanted = bare(said).split(/\s*[,;]\s*/).filter(Boolean), miss = wanted.filter((t) => !low(has).includes(t.toLowerCase())), more = has.filter((t) => !low(wanted).includes(t.toLowerCase()));
        for (const t of miss) problems.push(`${id} lists the ${word} ${t} in ${x.file}, which views.js does not draw`);
        for (const t of more) problems.push(`${id} draws the ${word} ${t}, which ${x.file} does not list`);
      }
      components[id] = { ...v, family, title: v.title || x.title, lead: v.lead || "", width: v.width || 320, fields: about, rules: v.rules || spec.said(id).filter((o) => items[o]?.kind === "br") };
      if (!v.demo) Object.assign(components[id], { todo: true, demo: () => `<p class="k-todo">${T.notDrawn}</p>` });
      const n = components[id].states?.length || 1;
      (kin[family] ||= []).push(put("parts", id.toLowerCase(), { id, title: components[id].title, width: Math.max(440, Math.min(1180, 68 + n * components[id].width + (n - 1) * 30)), kind: "cmp", html: () => Studio.kit(id) }));
    }
    page("parts", "COMPONENTS.md");
    const { "": alone = [], ...named } = kin, pages = rows.parts.filter((k) => !boards[k].kind);
    const families = Object.keys(named).length ? [...Object.entries(named), [T.noFamily, alone], ["", pages]].filter(([, keys]) => keys.length) : null; // without a single family the section stays one list

    /* Screens */
    const art = views.screens || {};
    for (const [id, x] of Object.entries(items)) if (x.kind === "scr") {
      const v = art[id], w = v?.width || 390, title = x.title, add = (more) => put("screens", id.toLowerCase() + (more ? "d" : ""), { ...(more ? { ref: id } : { id }), title: more ? T.darkOf(title) : title, width: w, kind: "scr", html: () => `<div class="${more ? "dk" : ""}">${v ? v.html() : `<div class="k-doc k-todo"><h2>${esc(title)}</h2>${x.fields.map(([k, t]) => `<h3>${esc(k)}</h3><p>${link(t)}</p>`).join("")}<p class="k-note">${T.notDrawn}</p></div>`}</div>` });
      add(false); if (v?.dark) add(true);
    }

    /* Contract */
    for (const [id, o] of Object.entries(spec.ops)) {
      const bad = o.answers.filter((a) => +a.status >= 400), ok = o.answers.find((a) => +a.status < 400);
      put("contract", "op-" + slug(id), { id, title: id, width: 640, kind: "op", html: () => `<div class="k-doc k-op" data-id="${esc(id)}"><header><p class="k-path"><b class="${o.method}">${o.method}</b>${esc(o.path)}</p><h2>${esc(id)}</h2><p>${link(o.summary)}</p></header>${items[id].fields.length ? `<dl>${items[id].fields.map(([k, t]) => `<dt>${esc(k)}</dt><dd>${cell(t)}</dd>`).join("")}</dl>` : ""}${o.sent.length ? `<h3>${T.request}</h3>${code(o.sent[0][1])}` : ""}${ok ? `<h3>${T.answer} ${esc(ok.status)}</h3>${ok.body === undefined ? "" : code(ok.body)}` : ""}${bad.length ? `<h3>${T.rejected}</h3><ul>${bad.map((a) => `<li><b>${esc(a.status)}</b><span>${esc(a.why)}</span></li>`).join("")}</ul>` : ""}</div>` });
    }

    /* Tests and trace */
    page("tests", "TRACEABILITY.md");
    if (trace.length) put("tests", "missing-links", { title: T.miss.title, width: 640, html: () => Studio.gapBoard() });
    const tcs = Object.entries(items).filter(([, x]) => x.kind === "tc"), results = () => views.tests?.results() || [];
    if (tcs.length) put("tests", "tests-run", { title: T.testList, width: 1060, tests: true, html: () => { const r = Object.fromEntries(results().map((x) => [x.id, x.pass])), n = results().length; return `<div class="k-doc"><h2>${n ? T.testCount(results().filter((x) => x.pass).length, n) : T.testList}</h2><p class="k-lead">${n ? T.testsLive : T.testsStill}</p><div class="k-tests">${tcs.map(([id, x]) => `<div data-id="${id}">${chip(id)}<p>${esc(x.title)}</p>${id in r ? `<b class="${r[id] ? "ok" : "no"}">${r[id] ? T.pass : T.fail}</b>` : ""}</div>`).join("")}</div></div>`; } });
    page("tests", "TESTS.md"); page("work", "HANDOFF.md");
    for (const f of Object.keys(docs)) if (![...ORDER, "TRACEABILITY.md", "HANDOFF.md", "README.md"].includes(f)) page("base", f);

    /* Sections with boards packed into rows */
    const from = { brief: ["PRD.md", skill("discovery", "product")], rules: ["DOMAIN.md", skill("domain", "architecture")], base: ["DESIGN.md", skill("design-system")], parts: ["DESIGN.md", skill("showcase")], screens: ["DESIGN.md", skill("prototype")], contract: ["openapi.yaml", skill("contract", "mock")], tests: ["TRACEABILITY.md", skill("testing", "audit")], work: ["HANDOFF.md", skill("planning", "handoff")] };
    const pack = (keys, max) => keys.reduce((out, k) => { const row = out.at(-1), w = row?.reduce((s, x) => s + boards[x].width + 70, 0); if (row && w + boards[k].width <= max) row.push(k); else out.push([k]); return out; }, []);
    const sections = {};
    for (const [k, keys] of Object.entries(rows)) if (keys.length) sections[k] = { title: T.sections[k], skill: from[k][1], file: files[from[k][0]] ? from[k][0] : "", ...(k === "parts" && families ? { groups: families.map(([title, l]) => ({ title, rows: pack(l, 2700) })) } : { rows: pack(keys, k === "screens" ? 2400 : 2700) }) };
    const bands = [["brief", "rules", "base", "parts"], ["screens"], ["contract", "tests", "work"]].map((b) => b.filter((k) => sections[k])).filter((b) => b.length);

    const listed = Object.fromEntries(Object.entries(items).filter(([, x]) => x.kind !== "cmp").map(([id, x]) => {
      if (x.kind === "op") return [id, { kind: "op", title: id, lead: link(x.op.summary), fields: x.fields.map(([k, t]) => [k, cell(t)]), examples: x.op.answers.map((a) => ({ title: a.title, run: () => ({ line: x.op.line, body: x.op.sent[0]?.[1], status: a.status, reply: a.body, why: esc(a.why) }) })) }];
      const near = new Set([...trace.filter((r) => r.includes(id)).flat(), ...(art[id] ? Object.keys(components) : [])]), repeats = (t) => bare(t).split(/[\s,;]+/).every((w) => near.has(w)); // the related lists already show these
      const long = x.title.length > 90 ? { label: x.title, title: T.kinds[x.kind], lead: link(x.title) } : { title: x.title };
      return [id, { kind: x.kind, ...long, fields: x.fields.filter(([, t]) => !repeats(t)).map(([k, t]) => [k, link(t)]), search: x.fields.map(([, t]) => t).join(" "), about: x.kind === "oq" ? spec.said(id) : undefined, links: x.kind === "oq" ? [] : Object.keys(items).filter((o) => items[o].kind === "oq" && spec.said(o).includes(id)) }];
    }));
    for (const id of Object.keys(drawn)) if (items[id]?.kind !== "cmp") problems.push(`views.js draws ${id}, which no file defines`);
    for (const id of Object.keys(art)) if (items[id]?.kind !== "scr") problems.push(`views.js draws ${id}, which no file defines`);
    for (const w of views.flow || []) for (const k of [w.from, w.to]) if (!boards[k]) problems.push(`the flow points to unknown board ${k}`);
    for (const [id, c] of Object.entries(drawn)) for (const t of c.tokens || []) if (!tokens.color[t] && !tokens.dimension[t]) problems.push(`${id} uses ${t}, which tokens.json does not hold`);
    const firstScreen = rows.screens[0];
    return {
      opened: ["brief", "screens"], first: firstScreen || rows.brief[0], name: (docs["PRD.md"]?.title || Studio.tool.name).split(" · ")[0], tagline: docs["PRD.md"]?.title.split(" · ").slice(1).join(" · "), ...views,
      flow: (views.flow || []).filter((w) => boards[w.from] && boards[w.to]), tokens, items: listed, trace, leftOut: Object.fromEntries(Object.entries(spec.leftOut).map(([id, why]) => [id, link(why)])), unknown: spec.unknown, components, boards, sections, bands, problems, files: Object.fromEntries(Object.entries(files).map(([f, t]) => [f, () => t])),
    };
  }
  return { files: null, load(files) { Studio.files = files; }, markdown, yaml, read, fromSpec };
})());

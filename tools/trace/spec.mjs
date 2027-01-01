// Read one specification directory: which IDs exist, where they are defined and what the trace table links.
// The rules are in docs/TRACEABILITY.md. This module never writes and knows no product.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join, relative, resolve as absolute, sep } from "node:path";
import { operations, pointer, resolve } from "../contract/compare.mjs";
import { missing as unready, open, reader } from "../contract/read.mjs";

/** The home of each kind of ID. The first file is the one the templates use. An ID is defined in one of them only. */
export const HOMES = {
  REQ: ["PRD.md"], BR: ["PRD.md", "DOMAIN.md"], SCR: ["DESIGN.md"], operation: ["openapi.yaml", "OPERATIONS.md"], TC: ["TESTS.md"],
  OQ: ["PRD.md"], CMP: ["DESIGN.md", "COMPONENTS.md"], NFR: ["ARCHITECTURE.md"], INV: ["ARCHITECTURE.md"], ADR: ["ARCHITECTURE.md"], CF: ["COMPONENTS.md"],
};
/** Kinds that must be linked in the trace table. */
export const TRACED = { REQ: "requirement", BR: "rule", SCR: "screen", operation: "operation", TC: "test" };
export const TRACE = "TRACEABILITY.md";
/** The list of operations of a project without an HTTP API. */
export const OPERATIONS = "OPERATIONS.md";
const isOperationColumn = (header) => /^op[eé]r/i.test(header);

const KINDS = Object.keys(HOMES).filter((kind) => kind !== "operation").join("|");
const ID = `(?<![\\w-])(?:${KINDS})-\\d+(?![\\w-])`;
const STARTS = new RegExp(`^(${ID})(.*)$`);
const RANGE = new RegExp(`(${ID})\\s*(?:to|through|until|sampai|hingga|–|—|\\.{2,3})\\s*(${ID})`, "g");
const NOTHING = /^(?:[-–—]*|n\/a)$/i;
/**
 * A starter prompt, such as <role>, <file#/pointer>, <403 FORBIDDEN> or <1. actor and command>. Everything else in angle brackets is
 * content: "< 5 or > 10", "<5, >3", List<Item>, an address and an HTML tag.
 */
const TAG = "(?:a|b|br|code|dd|del|details|div|dl|dt|em|hr|i|img|ins|kbd|li|mark|ol|p|pre|q|s|small|span|strong|sub|summary|sup|table|td|th|tr|u|ul)";
export const PROMPT = new RegExp(`(?<!\\w)<(?!${TAG}\\s*/?>)(?=[A-Za-z]|\\d+\\. |\\d{3} [A-Z])(?![^<>]*(?:=|@|\\w:\\S))[^<>]*[^<>\\s]>`, "i");
/** Whether a line still holds a starter prompt. Text in code spans is no prompt. */
const isOpen = (text) => PROMPT.test(text.replace(/(`+)[^`]+\1/g, " "));
const kindOf = (id) => id.match(/^([A-Z]+)-\d+$/)?.[1];

/** Remove code marks, emphasis and link targets. A link to another project keeps its text only when asked. */
function plain(text, isOutside = () => false) {
  return text.replace(/\[([^\]]*)\]\(([^)]*)\)/g, (_, label, target) => (isOutside(target) ? " " : label)).replace(/https?:\/\/\S+/g, " ").replace(/<br\s*\/?>/gi, ", ").replace(/[`*]|~~/g, "").trim();
}

/** "SCR-01 to SCR-03" names three screens. */
function spread(text) {
  return text.replace(RANGE, (all, from, to) => {
    const [kind, first] = from.split("-"), last = to.split("-")[1], count = last - first;
    if (kindOf(to) !== kind || count < 1 || count > 500) return all;
    return Array.from({ length: count + 1 }, (_, i) => `${kind}-${String(Number(first) + i).padStart(first.length, "0")}`).join(", ");
  });
}
const idsIn = (text) => [...new Set(text.match(new RegExp(ID, "g")) || [])];

/** Tables, headings, list items and text lines, without code blocks and comments. */
function markdown(text) {
  const tables = [], heads = [], items = [], lines = [];
  let fence = null, table = null;
  const clean = text.replace(/<!--[\s\S]*?-->/g, (c) => c.replace(/[^\n]/g, ""));
  const cells = (row) => row.trim().replace(/^\|/, "").replace(/(?<!\\)\|$/, "").split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, "|").trim());
  clean.split(/\r?\n/).forEach((value, i, all) => {
    const line = i + 1, mark = value.match(/^\s*(`{3,}|~{3,})/)?.[1];
    if (fence) { if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = null; return; }
    if (mark) { fence = mark; table = null; return; }
    lines.push({ line, value });
    if (!/^\s*\|/.test(value)) table = null;
    else if (table) { if (!/^[\s|:-]+$/.test(value) || line !== table.line + 1) table.rows.push({ line, cells: cells(value) }); }
    else if (/^\s*\|?[\s:-]*-[\s|:-]*$/.test(all[i + 1] || "")) tables.push(table = { line, header: cells(value).map((c) => plain(c)), rows: [] });
    const head = value.match(/^#{1,6}\s+(.*)$/), item = value.match(/^\s*(?:[-*+]|\d+[.)])\s+(.*)$/);
    if (head) heads.push({ line, value: plain(head[1]) });
    if (item) items.push({ line, value: plain(item[1]) });
  });
  return { tables, heads, items, lines };
}

/** Files of this specification. A directory below with its own trace table is another specification. */
function walk(dir, top = dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" || e.name.startsWith(".") || existsSync(join(path, TRACE)) ? [] : walk(path, top);
    return e.isFile() ? [relative(top, path)] : [];
  }).sort();
}

export async function readSpec(dir) {
  const problems = [], notes = [];
  const add = (kind, ids, at, message) => problems.push({ kind, ids: [ids].flat(), at: [at].flat(), message });
  const place = (file, line) => join(dir, file) + (line ? `:${line}` : "");
  const has = (file) => existsSync(join(dir, file));
  const outside = (target) => /^[a-z][\w+.-]*:/i.test(target) || !(absolute(dir, target.split(/[#\s]/)[0]) + sep).startsWith(absolute(dir) + sep);
  const names = walk(dir), docs = {};
  for (const name of names) if (name.endsWith(".md")) docs[name] = markdown(readFileSync(join(dir, name), "utf8"));

  // Definitions. id → { kind, title, file, line, open }. An open one still holds a starter prompt.
  const defined = new Map();
  const define = (kind, id, title, file, line, open = false) => {
    const first = defined.get(id);
    if (!first) return void defined.set(id, { kind, title, file, line, open });
    const two = first.file !== file;
    add("duplicate", id, [place(first.file, first.line), place(file, line)], two ? `is defined in two files. Keep one of them and refer to its ID in the other` : `is defined twice. Give the second one a new ID that was never used`);
  };

  let contract = null, broken = false;
  if (has("openapi.yaml")) {
    // Without the packages the file is read all the same, so the links are checked offline. Only its OpenAPI structure waits for the contract check.
    const offline = unready(), load = offline ? open : (await reader()).load;
    if (offline) notes.push("openapi.yaml was read without the packages of the contract check, so only its YAML and its version were checked here. The contract check checks the rest");
    const source = readFileSync(join(dir, "openapi.yaml"), "utf8").split(/\r?\n/);
    const used = new Set();
    try {
      contract = load(join(dir, "openapi.yaml"));
      for (const op of operations(resolve(contract))) {
        if (!op.id) { add("unreadable", [], place("openapi.yaml"), `${op.key} has no operationId`); continue; }
        const line = source.findIndex((text, i) => !used.has(i) && text.replace(/["']/g, "").match(/operationId\s*:\s*([^\s,}]+)/)?.[1] === op.id);
        used.add(line);
        define("operation", op.id, op.key, "openapi.yaml", line + 1, isOpen(contract.info.title)); // the sample operation goes with the sample title
      }
    } catch (e) { broken = true; add("unreadable", [], place("openapi.yaml"), e.message); }
  }
  // Operations that are no HTTP calls, such as server functions, are listed in a table of OPERATIONS.md. Its first column names them.
  const listed = docs[OPERATIONS] && !has("openapi.yaml");
  if (docs[OPERATIONS] && has("openapi.yaml")) add("duplicate", [], [place("openapi.yaml"), place(OPERATIONS)], `both define operations. Keep openapi.yaml for HTTP, or ${OPERATIONS} for calls that are no HTTP, never both`);
  if (listed) {
    const tables = docs[OPERATIONS].tables.filter((table) => isOperationColumn(table.header[0] || ""));
    if (!tables.length) add("unreadable", [], place(OPERATIONS), "has no table whose first column is Operation");
    for (const table of tables) for (const row of table.rows) {
      const name = plain(row.cells[0] || "");
      if (isOpen(row.cells[0] || "")) continue; // the starter row
      if (!/^[A-Za-z_$][\w$.]*$/.test(name)) { add("unreadable", [], place(OPERATIONS, row.line), `"${name}" is no operation name. Write the name that the code calls, such as setMark`); continue; }
      define("operation", name, plain(row.cells[1] || ""), OPERATIONS, row.line, row.cells.some(isOpen));
    }
  }
  const isOperation = (name) => defined.get(name)?.kind === "operation";

  /** One cell as a list. rest holds what is no ID, prompt tells an unfilled starter cell. */
  const list = (cell, kind) => {
    if (PROMPT.test(cell)) return { ids: [], rest: cell, prompt: true };
    const text = spread(plain(cell));
    if (NOTHING.test(text)) return { ids: [], rest: "" };
    const words = text.split(/[\s,;/&+]+/).filter((word) => word && !/^(?:and|dan)$/i.test(word));
    if (kind === "operation") return { ids: [...new Set(words)], rest: "" };
    const fits = (word) => (kind ? kindOf(word) === kind && idsIn(word).length : idsIn(word)[0] === word || isOperation(word));
    return { ids: [...new Set(words.filter(fits))], rest: words.filter((word) => !fits(word)).join(" ") };
  };

  const claims = []; // links that a home file repeats, checked against the trace table below
  const strays = []; // IDs that a home file holds only in a detail table
  const homeKinds = Object.entries(HOMES).filter(([kind]) => kind !== "operation");
  for (const [kind, homes] of homeKinds) for (const file of homes) {
    const doc = docs[file];
    if (!doc) continue;
    const own = new Map(), headers = new Set(), gone = new Set();
    for (const table of doc.tables) {
      const rows = table.rows.flatMap((row) => { const m = plain(row.cells[0]).match(STARTS); return m && kindOf(m[1]) === kind && !m[2].startsWith(",") ? [{ ...row, id: m[1], title: m[2].replace(/^[\s·:—–-]+/, "") || row.cells.slice(1).map((c) => plain(c)).find((c) => c && !idsIn(c).includes(c.split(/[\s,]/)[0])) || "" }] : []; });
      if (!rows.length) continue;
      const header = table.header.join("|");
      // A later table with other columns adds detail, such as a state matrix, when at least half of its IDs are known.
      // An unknown ID in it lost its own row. Nothing later in this file may define it. "CF-03, CF-04" is a reference.
      const ids = [...new Set(rows.map((row) => row.id))];
      const detail = own.size && !headers.has(header) && ids.filter((id) => own.has(id)).length * 2 >= ids.length;
      if (!detail) headers.add(header);
      for (const row of rows) {
        row.cells.slice(1).forEach((cell, i) => claims.push({ id: row.id, file, line: row.line, ...list(cell, isOperationColumn(table.header[i + 1] || "") && !/\s/.test(plain(cell).replace(/,\s*/g, ",")) ? "operation" : undefined) }));
        if (detail && !own.has(row.id) && !gone.has(row.id)) { gone.add(row.id); strays.push({ id: row.id, file, line: row.line }); }
        if (detail || gone.has(row.id) || (kind === "CMP" && own.get(row.id) === row.title)) continue; // one component may have a row per screen
        own.set(row.id, row.title);
        define(kind, row.id, row.title, file, row.line, row.cells.some(isOpen));
      }
    }
    for (const { line, value } of doc.items) {
      const m = value.match(STARTS);
      if (m && kindOf(m[1]) === kind && !gone.has(m[1]) && /^\s*[·:—–-]/.test(m[2])) { own.set(m[1], ""); define(kind, m[1], m[2].replace(/^[\s·:—–-]+/, ""), file, line, isOpen(value)); }
    }
    const blocks = new Set(); // a heading may hold the details of a table row, so only a second heading is a duplicate
    for (const { line, value } of doc.heads) {
      const m = value.match(STARTS);
      if (!m || kindOf(m[1]) !== kind) continue;
      const title = m[2].replace(/^[\s·:—–-]+/, "");
      if (title) claims.push({ id: m[1], file, line, ...list(title) });
      if ((!own.has(m[1]) && !gone.has(m[1])) || blocks.has(m[1])) define(kind, m[1], title, file, line, isOpen(value));
      blocks.add(m[1]);
    }
  }
  // Another file defines the ID, so this row is a second source and not a lost one.
  for (const { id, file, line } of strays) if (defined.has(id) && defined.get(id).file !== file) define(defined.get(id).kind, id, "", file, line);

  // The trace table.
  const rows = [], exceptions = new Map(), columns = new Set();
  const trace = docs[TRACE];
  let unfinished = false; // a row that links IDs still holds a starter prompt
  if (!trace) add("missing", [], place(TRACE), "does not exist, although this directory has requirements. Start from templates/TRACEABILITY.md");
  for (const table of trace?.tables || []) {
    const width = table.header.length, kinds = [];
    for (let c = 0; c < width; c++) {
      const cells = table.rows.map((row) => row.cells[c] || "").filter((cell) => !NOTHING.test(plain(cell)));
      const first = cells.map((cell) => plain(cell).match(STARTS)?.[1]).filter(Boolean).map(kindOf);
      const most = Object.keys(HOMES).map((kind) => [first.filter((k) => k === kind).length, kind]).sort((a, b) => b[0] - a[0])[0];
      const names = cells.filter((cell) => list(cell, "operation").ids.some(isOperation)).length;
      const kind = isOperationColumn(table.header[c]) || (names && names * 2 >= cells.length) ? "operation" : /fixture/i.test(table.header[c]) ? "fixture" : most[0] && most[0] * 2 >= cells.length ? most[1] : null;
      kinds.push(kind && !kinds.includes(kind) ? kind : null);
    }
    const linking = kinds.filter((kind) => kind && kind !== "fixture");
    if (linking.length > 1) {
      for (const kind of kinds) if (kind) columns.add(kind);
      if (!kinds.includes("REQ")) add("unreadable", [], place(TRACE, table.line), "the trace table has no column with requirements, such as REQ-01");
      for (const { line, cells } of table.rows) {
        const row = { line, ids: {}, fixtures: [] }, at = place(TRACE, line);
        kinds.forEach((kind, c) => {
          if (!kind) return;
          const cell = cells[c] || "";
          if (kind === "fixture" && !PROMPT.test(cell)) { if (!NOTHING.test(plain(cell))) row.fixtures.push(...plain(cell).split(/\s*,\s*/).filter(Boolean)); return; }
          const { ids, rest, prompt } = list(cell, kind);
          if (kind !== "fixture") row.ids[kind] = ids;
          if (prompt) { unfinished = true; add("unfilled", [], at, `"${cell}" is still a starter prompt. Fill it in, or write – when nothing applies`); }
          else if (rest) add("unreadable", idsIn(rest), at, `"${rest}" does not belong in the column ${table.header[c]}, which holds ${TRACED[kind] || kind} IDs. Write – when nothing applies`);
        });
        if (kinds.includes("REQ") && row.ids.REQ.length !== 1) add("unreadable", row.ids.REQ, at, `the row names ${row.ids.REQ.length || "no"} requirements. Each row links exactly one`);
        rows.push(row);
      }
    } else if (table.rows.length) {
      // IDs that are left out on purpose, each with a reason.
      const subjects = table.rows.map((row) => list(row.cells[0]));
      if (!subjects.some((s) => s.ids.length) || width < 2) continue;
      table.rows.forEach(({ line, cells }, i) => {
        const at = place(TRACE, line), reason = plain(cells[1] || "");
        if (subjects[i].rest) add("unreadable", [], at, `"${cells[0]}" is no known ID or operation`);
        if (NOTHING.test(reason) || isOpen(cells[1] || "")) add(isOpen(cells[1] || "") ? "unfilled" : "unreadable", subjects[i].ids, at, "gives no reason for leaving this out of the trace table");
        for (const id of subjects[i].ids) exceptions.set(id, { line, reason });
      });
    }
  }
  if (trace && !rows.length) add("unreadable", [], place(TRACE), "has no table that links requirements to rules, screens, operations or tests");
  const linked = new Set(rows.filter((row) => Object.values(row.ids).flat().length > 1).flatMap((row) => Object.values(row.ids).flat()));

  // Which kinds can be checked? A file that was left out on purpose is recorded in PRD.md.
  const recorded = (file) => (docs["PRD.md"]?.tables || []).some((t) => t.rows.some((row) => plain(row.cells[0]).includes(file)));
  const known = {};
  for (const [kind, homes] of Object.entries(HOMES)) {
    known[kind] = kind === "operation" ? (!!contract && !broken) || !!listed : homes.some((file) => docs[file]);
    if (known[kind] || !TRACED[kind] || broken) continue;
    const ids = [...new Set(rows.flatMap((row) => row.ids[kind] || []))];
    if (!ids.length) continue;
    const file = homes[0], omitted = file !== "PRD.md" && homes.some(recorded);
    if (omitted) notes.push(`${file} is left out on purpose, so ${ids.length} ${TRACED[kind]} ${ids.length > 1 ? "IDs are" : "ID is"} known only from ${TRACE}${kind === "operation" ? `. List them in ${OPERATIONS} to have them checked` : ""}`);
    else add("missing", ids, place(file), file === "PRD.md" ? "does not exist, but the trace table refers to it" : kind === "operation" ? `does not exist, and neither does ${OPERATIONS}, but the trace table names operations. Add openapi.yaml for HTTP, or ${OPERATIONS} for calls that are no HTTP, or record it under "Omitted sections" in PRD.md` : `does not exist, but the trace table names its IDs. Add the file, or record it under "Omitted sections" in PRD.md`);
  }

  // Missing: named, but defined nowhere.
  const missing = new Map();
  const lost = (id, kind, file, line) => {
    if (!known[kind] || defined.has(id)) return;
    if (!missing.has(id)) missing.set(id, { kind, at: [] });
    const at = place(file, line);
    if (!missing.get(id).at.includes(at)) missing.get(id).at.push(at);
  };
  for (const row of rows) for (const [kind, ids] of Object.entries(row.ids)) for (const id of ids) lost(id, kind, TRACE, row.line);
  for (const [file, doc] of Object.entries(docs)) {
    for (const { line, value } of doc.lines) for (const id of idsIn(plain(value, (target) => outside(target)))) lost(id, kindOf(id), file, line);
    if (file !== TRACE) for (const table of doc.tables) table.header.forEach((header, c) => {
      if (!isOperationColumn(header)) return;
      // Other files may put a sentence here. Only a plain list of names is checked.
      for (const row of table.rows) if (/^[\w.]+(?:\s*,\s*[\w.]+)*$/.test(plain(row.cells[c] || ""))) for (const id of list(row.cells[c], "operation").ids) lost(id, "operation", file, row.line);
    });
  }

  // Orphans: defined, but in no row of the trace table and not left out on purpose.
  const orphans = [...defined].filter(([id, d]) => TRACED[d.kind] && !linked.has(id) && !exceptions.has(id));
  for (const [id, { kind, at }] of missing) {
    const home = kind === "operation" ? (listed ? OPERATIONS : "openapi.yaml") : HOMES[kind].filter((file) => docs[file]).join(" or ");
    const lonely = orphans.filter(([, d]) => d.kind === kind).map(([name]) => name);
    const near = [...defined].find(([name, d]) => d.kind === kind && (name.toLowerCase() === id.toLowerCase() || (kind !== "operation" && Number(name.split("-")[1]) === Number(id.split("-")[1]))))?.[0];
    const guess = near || (lonely.length === 1 && kind === "operation" ? lonely[0] : null);
    add("missing", id, at, `is not defined in ${home}. ${guess ? `Was it renamed to ${guess}? ` : ""}Restore it there, or correct every place that names it`);
  }
  // While the table or the entry itself holds starter prompts, a link that is not there yet is no mistake.
  if (trace) for (const [id, d] of orphans)
    add(unfinished || d.open ? "unfilled" : "orphan", id, place(d.file, d.line), `is in no row of ${TRACE} with another ID. Link this ${TRACED[d.kind]}, or list it there with a reason in the table of IDs left out`);
  for (const [id, { line }] of exceptions) if (linked.has(id)) add("mismatch", id, place(TRACE, line), "is listed as left out, but a row links it. Remove one of the two");

  // A link that a home file repeats must also be in the trace table.
  const together = (a, b) => rows.some((row) => { const ids = Object.values(row.ids).flat(); return ids.includes(a) && ids.includes(b); });
  const seen = new Set();
  for (const { id, ids, rest, file, line } of claims) {
    const kind = defined.get(id)?.kind;
    if (rest || !TRACED[kind] || !columns.has(kind)) continue;
    for (const other of ids) {
      const to = defined.get(other)?.kind, key = [id, other].sort().join();
      if (!TRACED[to] || to === kind || !columns.has(to) || !linked.has(id) || !linked.has(other) || together(id, other) || seen.has(key)) continue;
      seen.add(key);
      add("mismatch", [id, other], [place(file, line), ...rows.filter((row) => row.ids[kind]?.includes(id)).map((row) => place(TRACE, row.line))], `${id} and ${other} are linked here, but in no row of ${TRACE}, which decides`);
    }
  }

  // Fixtures: the file exists, and the part after # is in it. A project on the studio keeps its mock beside spec/, in blueprint/. data.js there is only a copy of the specification.
  const checked = new Set(), drawn = (file) => basename(absolute(dir)) === "spec" && file.startsWith(join("../blueprint/")) && basename(file) !== "data.js" && statSync(join(dir, file), { throwIfNoEntry: false })?.isFile();
  for (const { line, fixtures } of rows) for (const fixture of fixtures) {
    const cut = fixture.indexOf("#"), file = cut < 0 ? fixture : fixture.slice(0, cut), part = cut < 0 ? "" : fixture.slice(cut + 1), path = join(dir, file);
    if (checked.has(fixture)) continue;
    checked.add(fixture);
    let wrong = names.includes(join(file)) || drawn(join(file)) ? null : "is not a file of this specification";
    if (!wrong && part) try {
      const text = readFileSync(path, "utf8");
      if (file.endsWith(".json")) pointer(JSON.parse(text), part.startsWith("/") ? part : `/${part}`);
      else if (!text.includes(part)) wrong = `has no "${part}"`;
    } catch (e) { wrong = `cannot be followed: ${e.message}`; }
    if (wrong) add("missing", fixture, place(TRACE, line), `${file} ${wrong}. Correct the fixture`);
  }

  if (rows.length) for (const kind of ["REQ", "BR"]) {
    const untested = [...defined].filter(([id, d]) => d.kind === kind && linked.has(id) && !rows.some((row) => row.ids[kind]?.includes(id) && row.ids.TC?.length)).map(([id]) => id);
    if (untested.length) notes.push(`no test for ${untested.join(", ")}`);
  }
  return { dir, problems, notes, defined, rows, exceptions, columns, contract, names, docs, place, outside };
}

/** Everything that the trace table and the contract link to one ID, and every other line that names it. */
export function impactOf(spec, id) {
  const { dir, defined, rows, exceptions, contract, names, place, outside } = spec;
  const touched = rows.filter((row) => Object.values(row.ids).flat().includes(id));
  const about = (name) => { const d = defined.get(name); return { id: name, title: d?.title || null, at: d ? place(d.file, d.line) : null }; };
  const of = (kind) => [...new Set(touched.flatMap((row) => row.ids[kind] || []))].filter((name) => name !== id).map(about);
  const affected = Object.fromEntries(Object.entries(TRACED).map(([kind, name]) => [`${name}s`, of(kind)]));
  const operationIds = [...new Set([...(defined.get(id)?.kind === "operation" ? [id] : []), ...affected.operations.map((o) => o.id)])];

  // An open decision is in no row. Its own entry names the rules that it is about, and those have rows.
  const own = defined.get(id), entry = !touched.length && own?.file.endsWith(".md") ? readFileSync(join(dir, own.file), "utf8").split(/\r?\n/)[own.line - 1] : "";
  const named = idsIn(entry).filter((name) => name !== id && defined.has(name)).map(about);

  const contractData = [];
  if (contract) {
    const schemas = new Set();
    const follow = (node) => {
      if (!node || typeof node !== "object") return;
      if (typeof node.$ref === "string" && node.$ref.startsWith("#/")) {
        const name = node.$ref.match(/^#\/components\/schemas\/(.+)$/)?.[1];
        if (name) { if (schemas.has(name)) return; schemas.add(name); }
        follow(pointer(contract, node.$ref.slice(1)));
      }
      for (const [key, value] of Object.entries(node)) if (key !== "example" && key !== "examples") follow(value);
    };
    for (const item of Object.values(contract.paths)) for (const op of Object.values(item)) if (operationIds.includes(op?.operationId)) { follow(op); follow(item.parameters); }
    if (operationIds.length && names.includes("contract-cases.json")) {
      let cases = {};
      try { cases = JSON.parse(readFileSync(join(dir, "contract-cases.json"), "utf8")); } catch { /* the contract check reports it */ }
      for (const section of ["valid", "invalid"]) for (const c of Array.isArray(cases[section]) ? cases[section] : [])
        if (schemas.has(c.schema)) contractData.push({ section, name: c.name, schema: c.schema, data: c.file ? `${c.file}#${c.at || ""}` : "contract-cases.json" });
    }
  }

  const mentions = [];
  for (const name of names) {
    const bytes = readFileSync(join(dir, name));
    if (bytes.length > 1e6 || bytes.includes(0) || bytes.toString("utf8", 0, 60).startsWith("// Generated from the specification files")) continue; // the canvas page repeats every file
    const word = new RegExp(`(?<![\\w-])${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w-])`);
    bytes.toString("utf8").split(/\r?\n/).forEach((text, i) => {
      const shown = name.endsWith(".md") ? spread(plain(text, (target) => outside(target))) : text;
      const definition = defined.get(id)?.file === name && defined.get(id)?.line === i + 1;
      if (word.test(shown) && !definition && !(name === TRACE && touched.some((row) => row.line === i + 1))) mentions.push(place(name, i + 1));
    });
  }
  return {
    ...about(id), leftOut: exceptions.get(id)?.reason || null, rows: touched.map((row) => place(TRACE, row.line)), affected, named,
    fixtures: [...new Set(touched.flatMap((row) => row.fixtures))], contractData, mentions,
  };
}

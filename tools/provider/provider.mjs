// Replay the cases of a specification against any server of its contract. See docs/PROVIDER_TESTS.md.
//   node tools/provider/provider.mjs <specification directory> [--url http://127.0.0.1:4010] [--only TC-01] [--show] [--json]
// Exit code 0: every case passed. 1: a case failed. 2: the cases could not run.
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve as absolute } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual as same } from "node:util";
import { codes, operations, pointer, resolve } from "../contract/compare.mjs";
import { errors, reader } from "../contract/read.mjs";

const USAGE = "Usage: provider.mjs <specification directory> [--url <base address>] [--only <case>] [--show] [--json]";
const CASES = "provider-cases.json";
const REQUEST = ["call", "as", "path", "query", "body", "raw", "pad"], ANSWER = ["status", "code", "match"], STATE = ["stored", "returns"];
const FILE = { reset: "string", identities: "object", path: "object", read: "object", returns: "string", seeds: "object", cases: "array" };
const CASE = { id: "string", name: "string", seed: "string", repeat: "number", steps: "array" };

/** The server gave another answer than the case expects. `step` counts from 1. */
class Miss extends Error { constructor(step, message) { super(message); this.step = step; } }

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const kind = (v) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
const text = (v) => JSON.stringify(v);

/** Fields named in `wanted` that `found` does not have with that value. Objects are compared field by field, lists as a whole. */
function differences(wanted, found, at = "") {
  if (isObject(wanted) && isObject(found)) return Object.entries(wanted).flatMap(([key, value]) => (Object.hasOwn(found, key) ? differences(value, found[key], at ? `${at}.${key}` : key) : [`${at ? `${at}.` : ""}${key} is missing`]));
  return same(wanted, found) ? [] : [`${at || "body"} is ${text(found)}, expected ${text(wanted)}`];
}

/** Read and check the case file completely before the first request. A misspelled field would otherwise be an expectation nobody tests. */
export function readCases(dir, api) {
  if (!existsSync(join(dir, CASES))) throw new Error(`${dir} has no ${CASES}`);
  const file = JSON.parse(readFileSync(join(dir, CASES), "utf8")), loaded = new Map();
  const wrong = (at, message) => { throw new Error(`${CASES}, ${at}: ${message}`); };
  const only = (value, allowed, at) => { for (const key of Object.keys(value)) if (!allowed.includes(key)) wrong(at, `unknown field "${key}"`); };
  const shape = (value, types, needed, at) => {
    if (!isObject(value)) wrong(at, "is not an object");
    only(value, Object.keys(types), at);
    for (const key of needed) if (!Object.hasOwn(value, key)) wrong(at, `needs "${key}"`);
    for (const [key, v] of Object.entries(value)) if (kind(v) !== types[key]) wrong(at, `"${key}" must be ${types[key]}`);
  };
  /** {"$from": "fixtures.json#/order", "total": 1} is that record with another total. */
  const fill = (value, at) => {
    if (Array.isArray(value)) return value.map((v) => fill(v, at));
    if (!isObject(value)) return value;
    const { $from, ...own } = value, rest = Object.fromEntries(Object.entries(own).map(([key, v]) => [key, fill(v, at)]));
    if ($from === undefined) return rest;
    const [name, path = ""] = String($from).split("#"), way = relative(dir, absolute(dir, name));
    if (way.startsWith("..") || isAbsolute(way)) wrong(at, `${name} is outside the specification`);
    try {
      if (!loaded.has(name)) loaded.set(name, JSON.parse(readFileSync(join(dir, name), "utf8")));
      const base = structuredClone(pointer(loaded.get(name), path));
      if (!Object.keys(rest).length) return base;
      if (!isObject(base)) throw new Error("only an object can be changed");
      return { ...base, ...rest };
    } catch (e) { return wrong(at, `${$from}: ${e.message}`); }
  };
  const request = (r, at) => {
    const op = api.get(r.call) || wrong(at, `the contract has no operation ${r.call}`);
    if (!Object.hasOwn(file.identities, r.as)) wrong(at, `unknown identity ${r.as}`);
    if (r.raw !== undefined && (typeof r.raw !== "string" || r.body !== undefined)) wrong(at, `"raw" is text and replaces "body"`);
    if (r.pad !== undefined && !(Number.isInteger(r.pad) && (r.raw !== undefined || r.body !== undefined))) wrong(at, `"pad" is a number of bytes and needs a body`);
    const values = { ...file.path, ...r.path };
    const path = op.path.replace(/\{([^}]+)\}/g, (_, name) => encodeURIComponent(values[name] ?? wrong(at, `no value for ${name} in the path`)));
    const query = new URLSearchParams(Object.entries(r.query || {})).toString();
    let body = r.raw ?? (r.body === undefined ? undefined : text(fill(r.body, at)));
    if (r.pad !== undefined) body += " ".repeat(Math.max(0, r.pad - Buffer.byteLength(body)));
    return { op, as: r.as, headers: file.identities[r.as], path: path + (query && `?${query}`), body };
  };
  const answer = (a, op, at) => {
    if (!Number.isInteger(a.status)) wrong(at, `needs a "status"`);
    if (!responseOf(op, a.status)) wrong(at, `the contract has no ${a.status} for ${op.id}`);
    return { status: a.status, code: a.code, match: a.match === undefined ? undefined : fill(a.match, at) };
  };

  shape(file, FILE, ["reset", "identities", "seeds", "cases"], "the file");
  const read = Object.fromEntries(Object.entries(file.read || {}).map(([name, r]) => { only(r, REQUEST, `read ${name}`); return [name, request(r, `read ${name}`)]; }));
  if (file.returns !== undefined && !read[file.returns]) wrong("the file", `"returns" names no entry of "read"`);
  const seeds = Object.fromEntries(Object.entries(file.seeds).map(([name, value]) => [name, fill(value, `seed ${name}`)])), ids = new Set();
  const cases = file.cases.map((c, i) => {
    const at = c?.id || `case ${i + 1}`;
    shape(c, CASE, ["id", "name", "seed", "steps"], at);
    if (ids.has(c.id)) wrong(at, "is used twice");
    ids.add(c.id);
    if (!Object.hasOwn(seeds, c.seed)) wrong(at, `unknown seed ${c.seed}`);
    if (c.repeat !== undefined && !(Number.isInteger(c.repeat) && c.repeat > 0)) wrong(at, `"repeat" must be a whole number above 0`);
    if (!c.steps.length) wrong(at, "has no steps");
    const steps = c.steps.map((s, n) => {
      const here = `${at} step ${n + 1}`, stored = s.stored && fill(s.stored, here);
      for (const name of Object.keys(stored || {})) if (!read[name]) wrong(here, `"stored" names ${name}, which is no entry of "read"`);
      const returns = s.returns === undefined ? file.returns : s.returns;
      if (returns && !Object.hasOwn(read, returns)) wrong(here, `"returns" names ${text(returns)}, which is no entry of "read"`);
      if (!s.together) { only(s, [...REQUEST, ...ANSWER, ...STATE], here); const r = request(s, here); return { requests: [r], outcomes: [answer(s, r.op, here)], stored, returns }; }
      only(s, ["together", "outcomes", ...STATE], here);
      if (!(s.together.length > 1 && s.together.length <= 6 && s.outcomes?.length === s.together.length)) wrong(here, `"together" needs 2 to 6 requests and as many "outcomes"`);
      const requests = s.together.map((r) => { only(r, REQUEST, here); return request(r, here); });
      for (const o of s.outcomes) only(o, ANSWER, here);
      return { requests, outcomes: s.outcomes.map((o) => answer(o, requests.find((r) => responseOf(r.op, o.status))?.op || requests[0].op, here)), stored, returns };
    });
    return { ...c, steps };
  });
  return { reset: file.reset, read, seeds, cases };
}

export const responseOf = (op, status) => op.responses[status] || op.responses[`${String(status)[0]}XX`] || op.responses.default;

/** Operations by ID, with a compiled schema for every JSON response. */
export function readContract(doc, compiler) {
  const compile = compiler();
  return new Map(operations(doc).map((op) => {
    const [method, path] = [op.key.slice(0, op.key.indexOf(" ")), op.key.slice(op.key.indexOf(" ") + 1)];
    const responses = Object.fromEntries(Object.entries(op.responses).map(([status, r]) => {
      const media = Object.entries(r.content || {}).find(([type]) => /[/+]json\b/.test(type))?.[1];
      return [status, { schema: media?.schema, validate: media && compile(media.schema || {}), codes: codes(status, r) }];
    }));
    return [op.id, { id: op.id, method, path, responses }];
  }));
}

/** Send one request and hold the answer against the contract, whatever the case expects. */
export async function send(base, { op, as, headers, path, body }) {
  let response, raw;
  try {
    response = await fetch(base + path, { method: op.method, body, redirect: "error", signal: AbortSignal.timeout(10000), headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...headers } });
    raw = await response.text();
  } catch (e) { return { op, as, problem: `no answer, ${e.cause?.code || e.cause?.message || e.message}` }; }
  return { op, as, ...judge(op, response, raw) };
}

/** Status and body of an answer, and what the contract does not allow about it. */
export function judge(op, { status, headers }, raw) {
  const known = responseOf(op, status), answer = { status, body: raw };
  if (!known) return { ...answer, problem: `status ${status} is not in the contract` };
  if (!known.validate) return raw ? { ...answer, problem: `the contract has no JSON body for ${status}` } : { ...answer, body: undefined };
  if (!/[/+]json\b/.test(headers.get("content-type") || "")) return { ...answer, problem: "the answer is not marked as JSON" };
  try { answer.body = JSON.parse(raw); } catch { return { ...answer, problem: "the answer is not readable JSON" }; }
  const found = errors(known.validate, answer.body), code = answer.body?.code;
  if (found.length) return { ...answer, problem: `the answer fails the contract: ${found.join(", ")}` };
  if (known.codes.length && typeof code === "string" && !known.codes.includes(code)) return { ...answer, problem: `code ${code} is not in the contract for ${status}` };
  return answer;
}

/** Why an answer is not the expected one, or nothing. */
function mismatch(wanted, answer) {
  if (answer.problem) return `${answer.status ? `${answer.status} ${text(answer.body)}, ` : ""}${answer.problem}`;
  if (answer.status !== wanted.status) return `status ${answer.status} ${text(answer.body)}, expected ${wanted.status}${wanted.code ? ` ${wanted.code}` : ""}`;
  if (wanted.code !== undefined && answer.body?.code !== wanted.code) return `code ${answer.body?.code}, expected ${wanted.code}`;
  return wanted.match === undefined ? undefined : differences(wanted.match, answer.body).join(", ") || undefined;
}

/** True when every outcome belongs to one answer, in any order. */
const pairs = (outcomes, answers) => !outcomes.length || answers.some((a, i) => !mismatch(outcomes[0], a) && pairs(outcomes.slice(1), answers.filter((_, n) => n !== i)));

/** What is stored, by the names in `read`. A record that does not exist is null. */
async function snapshot(base, read, step, found) {
  const state = {};
  for (const [name, request] of Object.entries(read)) {
    const answer = await send(base, request);
    if (answer.problem || (answer.status >= 400 && answer.status !== 404)) throw new Miss(step, `reading ${name}: ${answer.problem || `status ${answer.status}`}`);
    state[name] = answer.status === 404 ? null : answer.body;
    if (answer.status < 400) found.add(name);
  }
  return state;
}

export async function reset(base, path, seed) {
  let response;
  try { response = await fetch(base + path, { method: "POST", body: text(seed), redirect: "error", signal: AbortSignal.timeout(10000), headers: { "Content-Type": "application/json" } }); await response.text(); }
  catch (e) { throw new Error(`No answer from ${base}${path}: ${e.cause?.code || e.cause?.message || e.message}`); }
  if (response.status === 404) throw new Error(`${base} has no ${path}. Cases only run on a server that offers a reset, so that real records are never touched`);
  if (!response.ok) throw new Error(`${base}${path} refused a seed with status ${response.status}`);
}

/** One case from a fresh seed. Throws a Miss at the first difference. */
async function play(base, spec, c, log, found) {
  await reset(base, spec.reset, spec.seeds[c.seed]);
  let before = await snapshot(base, spec.read, 0, found);
  for (const [i, { requests, outcomes, stored, returns }] of c.steps.entries()) {
    const step = i + 1, answers = await Promise.all(requests.map((r) => send(base, r)));
    for (const a of answers) log.push(`${a.as} ${a.op.id} → ${a.status ?? "nothing"} ${text(a.body) ?? ""}`.trim());
    if (answers.length === 1) { const why = mismatch(outcomes[0], answers[0]); if (why) throw new Miss(step, `${answers[0].as} ${answers[0].op.id}: ${why}`); }
    else if (!pairs(outcomes, answers)) throw new Miss(step, `together: got ${answers.map((a) => `${a.op.id} ${a.status ?? "nothing"} ${text(a.body)}${a.problem ? ` (${a.problem})` : ""}`).join(" and ")}, expected ${outcomes.map((o) => [o.status, o.code, o.match && text(o.match)].filter(Boolean).join(" ")).join(" and ")}`);
    const after = await snapshot(base, spec.read, step, found), changed = answers.filter((a) => a.status < 400 && a.op.method !== "GET");
    log.push(`stored ${text(after)}`);
    const moved = differences(before, after);
    if (!changed.length && !same(before, after)) throw new Miss(step, `nothing may change, but ${moved.join(", ") || "a field was added"}`);
    // Of several commands that succeed together, the last one to commit returns what is stored.
    const told = changed.filter((a) => a.body !== undefined);
    if (told.length && returns && !told.some((a) => same(a.body, after[returns]))) throw new Miss(step, `the command returned ${told.map((a) => text(a.body)).join(" and ")}, but stored is ${text(after[returns])}`);
    const wrong = stored ? differences(stored, after) : [];
    if (wrong.length) throw new Miss(step, `stored ${wrong.join(", ")}`);
    before = after;
  }
}

/** Run the cases one after another, because each reset replaces all records of the server. */
export async function run(base, spec, only) {
  const results = [], found = new Set();
  for (const c of spec.cases.filter((c) => !only || c.id === only)) {
    const result = { id: c.id, name: c.name, ok: true, round: 0, log: [] };
    results.push(result);
    try { while (result.round < (c.repeat || 1)) { result.round++; result.log = []; await play(base, spec, c, result.log, found); } }
    catch (e) {
      if (!(e instanceof Miss)) throw e;
      Object.assign(result, { ok: false, step: e.step, message: e.message });
    }
  }
  // A read that never finds its record compares nothing with nothing.
  const blind = Object.keys(spec.read).find((name) => !found.has(name));
  if (!only && blind && results.every((r) => r.ok)) throw new Error(`${CASES}, read ${blind}: no case ever finds this record. Check its path and its identity`);
  return results;
}

async function main(args) {
  const options = {}, dirs = [];
  while (args.length) {
    const a = args.shift(), name = a.slice(2);
    if (["--show", "--json"].includes(a)) options[name] = true;
    else if (["--url", "--only"].includes(a) && args.length && !args[0].startsWith("--")) options[name] = args.shift();
    else if (a.startsWith("-")) throw new Error(USAGE);
    else dirs.push(a);
  }
  if (dirs.length !== 1) throw new Error(USAGE);
  const { compiler, load } = await reader(), doc = resolve(load(join(dirs[0], "openapi.yaml")));
  const spec = readCases(dirs[0], readContract(doc, compiler)), base = (options.url || doc.servers?.[0]?.url || "").replace(/\/$/, "");
  if (!/^https?:\/\//.test(base)) throw new Error("Give the address of the server with --url http://…");
  if (options.only && !spec.cases.some((c) => c.id === options.only)) throw new Error(`${CASES} has no case ${options.only}`);
  const cases = await run(base, spec, options.only), failed = cases.filter((c) => !c.ok);
  if (options.json) console.log(JSON.stringify({ ok: !failed.length, url: base, contract: doc.info.version, cases }, null, 2));
  else {
    for (const c of cases) {
      if (c.ok && options.show) console.log(`${c.id} passed${c.round > 1 ? `, ${c.round} rounds` : ""} · ${c.name}`);
      if (!c.ok) console.error(`${c.id} failed${c.round > 1 ? ` in round ${c.round}` : ""} · ${c.name}\n    step ${c.step} · ${c.message}`);
      if (options.show) for (const entry of c.log) console.log(`    ${entry}`);
    }
    console.log(`${base}, contract ${doc.info.version}: ${cases.length - failed.length} cases passed, ${failed.length} failed`);
  }
  return failed.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), json = args.includes("--json");
  process.exitCode = await main(args).catch((e) => { if (json) console.log(JSON.stringify({ ok: false, error: e.message })); else console.error(e.message); return 2; });
}

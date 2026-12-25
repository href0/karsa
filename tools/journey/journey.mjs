// Follow the same journeys through a project's own client on several servers and compare what happened. See docs/JOURNEYS.md.
//   node tools/journey/journey.mjs <specification directory> [--server <name>[=<address>]]... [--only <journey>] [--show] [--json]
// Exit code 0: every journey passed and every difference is recorded. 1: not so. 2: the journeys could not run.
import { spawn } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createServer } from "node:net";
import { join, resolve as absolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual as same } from "node:util";
import { serve } from "../client/serve.mjs";
import { resolve } from "../contract/compare.mjs";
import { reader } from "../contract/read.mjs";
import { judge, readCases, readContract, reset, responseOf, send } from "../provider/provider.mjs";

const USAGE = "Usage: journey.mjs <specification directory> [--server <name>[=<address>]]... [--only <journey>] [--show] [--json]";
const HOLD = fileURLToPath(new URL("hold.mjs", import.meta.url));
const FILE = "journeys.json", START = 15000, LIMIT = 60000;

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v) => (v === undefined ? "nothing" : JSON.stringify(v));
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** The servers, the journeys and the differences somebody has accepted. Checked completely before anything starts. */
async function readJourneys(dir) {
  const path = join(dir, FILE), wrong = (message) => { throw new Error(`${FILE}: ${message}`); };
  if (!existsSync(path)) throw new Error(`${dir} has no ${FILE}`);
  const file = JSON.parse(readFileSync(path, "utf8"));
  const only = (value, allowed, at) => { if (!isObject(value)) wrong(`${at} is not an object`); for (const key of Object.keys(value)) if (!allowed.includes(key)) wrong(`${at} has an unknown field "${key}"`); };
  only(file, ["journeys", "servers", "differences"], "the file");
  if (typeof file.journeys !== "string") wrong(`"journeys" must name the module with the journeys`);
  only(file.servers, Object.keys(file.servers || {}), `"servers"`);
  for (const [name, s] of Object.entries(file.servers)) {
    only(s, ["url", "start"], `server ${name}`);
    if (!s.url === !s.start) wrong(`server ${name} needs either "url" or "start"`);
    if (s.start && !(Array.isArray(s.start) && s.start.every((part) => typeof part === "string") && s.start.some((part) => part.includes("{port}")))) wrong(`"start" of ${name} must be a list of words, one with {port}`);
  }
  const { default: journeys } = await import(pathToFileURL(absolute(dir, file.journeys)));
  if (!Array.isArray(journeys) || !journeys.length) throw new Error(`${file.journeys} has no list of journeys as its default export`);
  const list = journeys.map((j) => ({ ...j, key: j.id || j.name }));
  for (const [i, j] of list.entries()) {
    if (!j.name || !j.seed || typeof j.run !== "function") throw new Error(`${file.journeys}: journey ${i + 1} needs a name, a seed and run()`);
    if (list.findIndex((other) => other.key === j.key) !== i) throw new Error(`${file.journeys}: ${j.key} is used twice`);
  }
  for (const [i, d] of (file.differences || []).entries()) {
    const at = `difference ${i + 1}`;
    only(d, ["journey", "field", "between", "values", "reason", "owner"], at);
    for (const key of ["journey", "field", "reason", "owner"]) if (typeof d[key] !== "string" || !d[key].trim()) wrong(`${at} needs "${key}"`);
    if (!(Array.isArray(d.between) && d.between.length === 2)) wrong(`${at} needs two servers in "between"`);
    if (d.values !== undefined && !(Array.isArray(d.values) && d.values.length === 2)) wrong(`"values" of ${at} are the two values, in the order of "between"`);
    if (!list.some((j) => j.key === d.journey)) wrong(`${at} names ${d.journey}, which is no journey`);
  }
  return { servers: file.servers, journeys: list, differences: file.differences || [] };
}

/** Start a server on a free port, or take one that runs. Both have to offer the reset, because each journey needs its own seed. */
async function open(dir, name, { url, start }, tryReset, stops, again = 3) {
  if (url) { await tryReset(url); return { url, started: false, ended: () => undefined }; }
  const port = await new Promise((done, no) => { const s = createServer(); s.once("error", no); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => done(port)); }); });
  if (stops.over) throw new Error("The run is over");
  const base = `http://127.0.0.1:${port}`, held = spawn(process.execPath, [HOLD, ...start.map((part) => part.replaceAll("{port}", port))], { cwd: dir, stdio: ["pipe", "ignore", "pipe"] });
  let said = "", over;
  held.stderr.on("data", (d) => { said = (said + d).slice(-2000); });
  held.stdin.on("error", () => {}); // it ended by itself
  const gone = new Promise((done) => { held.once("error", (e) => { over = e.message; done(); }); held.once("exit", (code) => { const end = () => { over = `it ended with code ${code}`; done(); }; held.once("close", end); setTimeout(end, 1000).unref(); }); });
  // Letting go of standard input is all that stops a server. hold.mjs does the rest, and ends after the server has.
  const stop = () => { held.stdin.end(); return gone; };
  stops.push(stop);
  const last = Date.now() + START, why = () => `${over}${said ? `\n${said.trim()}` : ""}`;
  for (;;) {
    let trouble;
    try { await tryReset(base); } catch (e) { trouble = e; }
    // Another program can take the free port before the server does.
    if (over && again && /EADDRINUSE|address already in use/i.test(said)) return open(dir, name, { start }, tryReset, stops, again - 1);
    if (over) throw new Error(`${name} did not start, ${why()}`);
    if (!trouble) return { url: base, started: true, ended: () => over && `${name} stopped during the run, ${why()}` };
    if (!/^No answer/.test(trouble.message) || Date.now() > last) throw new Error(`${name} did not start, ${trouble.message}${said ? `\n${said.trim()}` : ""}`);
    await pause(50);
  }
}

/** The operation behind a request of the client. A path without variables goes first, such as /orders/new before /orders/{id}. */
function finder(contract) {
  const list = [...contract.values()].map((op) => ({ op, open: op.path.split("{").length, match: new RegExp(`^${op.path.split(/\{[^}]+\}/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^/]+")}$`) })).sort((a, b) => a.open - b.open);
  return (method, path) => list.find((o) => o.op.method === method && o.match.test(path))?.op;
}

/** Everything that happens in one journey, in order: each step with what the client told, and each request with its answer. */
function recorder(find, base) {
  const events = [];
  return {
    events,
    /** Entries are made when something starts, so their order is decided by the client and not by the faster server. */
    async step(name, run, tell = (value) => value) {
      const event = { step: name };
      events.push(event);
      const value = await run();
      event.told = JSON.parse(JSON.stringify(tell(value) ?? null));
      return value;
    },
    async fetch(url, init = {}) {
      const method = (init.method || "GET").toUpperCase(), path = String(url).slice(base.length), op = String(url).startsWith(`${base}/`) && find(method, path.split("?")[0]);
      const event = { request: op ? op.id : `${method} ${path}`, path };
      events.push(event);
      if (init.body !== undefined && init.body !== null) try { event.sent = JSON.parse(init.body); } catch { event.sent = String(init.body); }
      if (!op) event.problem = "the contract has no such request";
      let response, raw;
      try { response = await fetch(url, init); raw = await response.clone().text(); }
      catch (e) { event.problem = `no answer, ${e.cause?.code || e.cause?.message || e.message}`; throw e; }
      if (op) Object.assign(event, judge(op, response, raw));
      return response;
    },
  };
}

/** Run all journeys on one server, one after another, because each reset replaces its records. */
async function travel(dir, name, base, { journeys, spec, contract }) {
  const front = serve(dir, base), find = finder(contract), results = [];
  await new Promise((done, no) => { front.once("error", no); front.listen(0, "127.0.0.1", done); });
  const baseUrl = `http://127.0.0.1:${front.address().port}/api`;
  try {
    for (const { key, name: title, seed, run } of journeys) {
      await reset(base, spec.reset, spec.seeds[seed]);
      const record = recorder(find, baseUrl), result = { key, name: title, ok: true, events: record.events, stored: {} };
      results.push(result);
      let timer;
      const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`${key} did not end within ${LIMIT / 1000} seconds on ${name}`)), LIMIT); });
      const missed = (message) => { result.ok = false; result.message ??= message; };
      // Whatever goes wrong inside is a finding about this server. Only a journey that never ends stops the run.
      await Promise.race([late, (async () => run({ baseUrl, fetch: record.fetch, step: record.step, seed: structuredClone(spec.seeds[seed]) }))().catch((e) => missed(String(e?.message ?? e).replace(/\n\s*/g, " ").trim()))]).finally(() => clearTimeout(timer));
      for (const e of record.events) if (e.problem) missed(`${e.request}: ${e.status ? `${e.status} ${text(e.body)}, ` : ""}${e.problem}`);
      // The stored records are read past the client, straight from the server.
      for (const [label, request] of Object.entries(spec.read)) {
        const answer = await send(base, request);
        result.stored[label] = answer.status === 404 ? null : answer.body;
        if (answer.problem || (answer.status >= 400 && answer.status !== 404)) missed(`reading ${label}: ${answer.problem || `status ${answer.status}`}`);
      }
    }
  } finally { front.close(); front.closeAllConnections(); }
  return results;
}

/** Every value that is not the same on both sides, by its path. */
function apart(a, b, at = "") {
  const under = (key) => (at ? `${at}.${key}` : String(key));
  if (isObject(a) && isObject(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((key) => apart(a[key], b[key], under(key)));
  if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) return a.flatMap((v, i) => apart(v, b[i], under(i)));
  return same(a, b) ? [] : [{ field: at, values: [a, b] }];
}

function compare(key, between, one, two) {
  const found = [], label = (e) => (!e ? undefined : e.step ?? `${e.request} ${e.path}`);
  let step = "";
  for (let i = 0; i < Math.max(one.events.length, two.events.length); i++) {
    const a = one.events[i], b = two.events[i];
    // From here on both went different ways, so the entries no longer belong together.
    if (label(a) !== label(b)) { found.push({ step, at: "", field: "what happens next", values: [label(a), label(b)] }); break; }
    if (a.step) step = a.step;
    // A success and a refusal have different bodies anyway, so only the code is left of them.
    const brief = (e) => (a.status === b.status ? e : { ...e, body: { code: e.body?.code } });
    found.push(...apart(brief(a), brief(b)).map((d) => ({ step, at: a.request || "", ...d })));
  }
  found.push(...apart(one.stored, two.stored, "stored").map((d) => ({ step: "", at: "", ...d })));
  return found.map((d) => ({ journey: key, between, ...d }));
}

/** An accepted difference covers its field wherever it shows in that journey: in answers, in what the client told and in the stored record. */
function covers(entry, d) {
  const turned = entry.between[0] !== d.between[0];
  return entry.journey === d.journey && same([...entry.between].sort(), [...d.between].sort()) && (d.field === entry.field || d.field.endsWith(`.${entry.field}`))
    && (entry.values === undefined || same(turned ? [...entry.values].reverse() : entry.values, d.values));
}

/** Amounts in an answer with the unit that the contract gives them. */
function amounts(schema, value, at = "") {
  if (!schema || value === undefined || value === null) return [];
  if (schema["x-unit"]) return [{ field: at, value, unit: schema["x-unit"] }];
  const inside = (name, s, v) => amounts(s, v, at ? `${at}.${name}` : String(name));
  return [
    ...(isObject(value) ? Object.entries(schema.properties || {}).flatMap(([key, s]) => inside(key, s, value[key])) : []),
    ...(Array.isArray(value) ? value.flatMap((v, i) => inside(i, schema.items, v)) : []),
    ...["allOf", "oneOf", "anyOf"].flatMap((word) => (schema[word] || []).flatMap((s) => amounts(s, value, at))),
  ].filter((a, i, all) => all.findIndex((b) => b.field === a.field) === i);
}
const money = (contract, e) => (e.request && contract.has(e.request) && e.status ? amounts(responseOf(contract.get(e.request), e.status)?.schema, e.body) : []);

async function main(args) {
  const options = { servers: [] }, dirs = [];
  while (args.length) {
    const a = args.shift(), name = a.slice(2);
    if (["--show", "--json"].includes(a)) options[name] = true;
    else if (a === "--only" && args.length && !args[0].startsWith("--")) options.only = args.shift();
    else if (a === "--server" && args.length && !args[0].startsWith("--")) options.servers.push(args.shift());
    else if (a.startsWith("-")) throw new Error(USAGE);
    else dirs.push(a);
  }
  if (dirs.length !== 1) throw new Error(USAGE);
  const [dir] = dirs, { compiler, load } = await reader();
  // The client is written from the accepted contract, so its answers are held against that one.
  const doc = resolve(load([join(dir, "openapi.accepted.yaml"), join(dir, "openapi.yaml")].find(existsSync) || join(dir, "openapi.yaml")));
  const contract = readContract(doc, compiler), spec = readCases(dir, contract), file = await readJourneys(dir);
  for (const j of file.journeys) if (!Object.hasOwn(spec.seeds, j.seed)) throw new Error(`${j.key}: unknown seed ${j.seed}`);
  const journeys = file.journeys.filter((j) => !options.only || [j.key, j.name].includes(options.only));
  if (!journeys.length) throw new Error(`No journey ${options.only}`);

  const chosen = !options.servers.length ? Object.entries(file.servers) : options.servers.map((given) => {
    const [, name, url] = given.match(/^([^=]+)(?:=(.*))?$/s) || [, given];
    if (url !== undefined && !/^https?:\/\//.test(url)) throw new Error(`Give the address of ${name} as --server ${name}=http://…`);
    if (url === undefined && !Object.hasOwn(file.servers, name)) throw new Error(`${FILE} has no server ${name}. Give its address with --server ${name}=http://…`);
    return [name, url === undefined ? file.servers[name] : { url }];
  });
  const names = chosen.map(([name]) => name);
  if (!names.length || new Set(names).size !== names.length) throw new Error("Name each server once");
  const places = chosen.filter(([, s]) => s.url).map(([, s]) => { const at = new URL(s.url); return `${at.hostname.replace("localhost", "127.0.0.1")}:${at.port}${at.pathname.replace(/\/$/, "")}`; });
  if (new Set(places).size !== places.length) throw new Error("Two servers have the same address. Each needs its own records");

  // Whatever goes wrong, also outside of the awaited steps, ends the run at one place: the servers stop and the reason is told.
  const running = {}, stops = [];
  let broken, end;
  const cut = new Promise((_, no) => { end = (e) => { broken ??= e; no(broken); }; });
  cut.catch(() => {});
  const lost = (e) => end(new Error(`Something failed outside of the awaited steps, for example after a forgotten await: ${e?.message ?? e}`)), signals = ["SIGINT", "SIGTERM", "SIGHUP"], told = (signal) => end(new Error(`Stopped by ${signal}`));
  process.on("uncaughtException", lost);
  for (const signal of signals) process.on(signal, told);
  let results;
  try {
    const first = (base) => reset(base, spec.reset, spec.seeds[journeys[0].seed]);
    const run = async () => {
      await Promise.all(chosen.map(async ([name, s]) => { running[name] = await open(dir, name, { ...s, url: s.url?.replace(/\/$/, "") }, first, stops); }));
      return Object.fromEntries(await Promise.all(names.map(async (name) => [name, await travel(dir, name, running[name].url, { journeys, spec, contract })])));
    };
    // A server that died is the reason for whatever failed after it, and the news of it may take a moment.
    const died = async () => { await pause(200); return Object.values(running).map((s) => s.ended()).find(Boolean); };
    results = await Promise.race([run(), cut]).catch(async (e) => { throw new Error(await died() || e.message); });
    const ended = Object.values(results).flat().some((r) => !r.ok) && await died();
    if (ended) throw new Error(ended);
  } finally {
    stops.over = true;
    await Promise.all(stops.map((stop) => stop()));
    process.off("uncaughtException", lost);
    for (const signal of signals) process.off(signal, told);
  }
  if (broken) throw broken;

  // The first server is the one that all others are compared with.
  const differences = names.slice(1).flatMap((name) => journeys.flatMap((j, i) => compare(j.key, [names[0], name], results[names[0]][i], results[name][i])))
    .map((d) => ({ ...d, recorded: file.differences.find((entry) => covers(entry, d)) }));
  const compared = (entry) => journeys.some((j) => j.key === entry.journey) && entry.between.includes(names[0]) && entry.between.every((name) => names.includes(name));
  const gone = file.differences.filter((entry) => compared(entry) && !differences.some((d) => d.recorded === entry)), fresh = differences.filter((d) => !d.recorded);
  const failures = names.flatMap((name) => results[name].filter((r) => !r.ok).map((r) => ({ server: name, journey: r.key, message: r.message })));
  const ok = !failures.length && !fresh.length && !gone.length;
  const servers = Object.fromEntries(names.map((name) => [name, { url: running[name].url, started: running[name].started, journeys: results[name] }]));
  if (options.json) { console.log(JSON.stringify({ ok, contract: doc.info.version, servers, failures, differences, gone }, null, 2)); return ok ? 0 : 1; }

  const unit = (d) => { const found = names.flatMap((name) => results[name].flatMap((r) => r.events.flatMap((e) => money(contract, e)))).find((a) => d.field === a.field || d.field.endsWith(`.${a.field}`)); return found ? ` ${found.unit}` : ""; };
  const line = (d) => `${[d.step, d.at].filter(Boolean).join(", ")}${d.step || d.at ? ": " : ""}${d.field} is ${d.between.map((name, i) => `${text(d.values[i])}${typeof d.values[i] === "number" ? unit(d) : ""} on ${name}`).join(" and ")}`;
  if (options.show) for (const name of names) {
    console.log(`${name} · ${running[name].url}${running[name].started ? ", started for this run" : ""} · contract ${doc.info.version}`);
    for (const r of results[name]) {
      console.log(`  ${r.key} ${r.ok ? "passed" : "failed"}${r.key === r.name ? "" : ` · ${r.name}`}`);
      for (const e of r.events) {
        if (e.step) console.log(`    ${e.step} → ${text(e.told)}`);
        else console.log(`      ${e.request} ${e.path}${e.sent === undefined ? "" : ` ${text(e.sent)}`} → ${e.status ?? "no answer"}${e.body?.code ? ` ${e.body.code}` : ""}${money(contract, e).map((a) => ` · ${a.field} ${a.value} ${a.unit}`).join("")}${e.problem ? ` · ${e.problem}` : ""}`);
      }
      for (const [label, value] of Object.entries(r.stored)) console.log(`    stored ${label} ${text(value)}`);
    }
  }
  for (const f of failures) console.error(`${f.journey} failed on ${f.server}: ${f.message}`);
  for (const d of fresh) console.error(`${d.journey} differs · ${line(d)}`);
  for (const entry of gone) console.error(`${entry.journey}: the recorded difference in ${entry.field} is gone. Remove it from ${FILE}`);
  for (const entry of file.differences) {
    const places = differences.filter((d) => d.recorded === entry);
    if (places.length) console.log(`${entry.journey} differs as recorded in ${places.length} places · ${entry.field} is ${places[0].between.map((name, i) => `${text(places[0].values[i])} on ${name}`).join(" and ")}. ${entry.reason} Owner: ${entry.owner}`);
  }
  const all = names.flatMap((name) => results[name].flatMap((r) => r.events)), requests = all.filter((e) => e.request);
  console.log(`${journeys.length} ${journeys.length === 1 ? "journey" : "journeys"} on ${names.join(" and ")}, contract ${doc.info.version}: ${failures.length} failed, ${requests.length} answers and ${requests.flatMap((e) => money(contract, e)).length} amounts checked${names.length > 1 ? `, ${fresh.length} new differences, ${differences.length - fresh.length} recorded` : ", nothing to compare with"}`);
  return ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), json = args.includes("--json");
  // A run that broke off may have left a journey waiting, so it does not wait for that one.
  process.exitCode = await main(args).catch((e) => { if (json) console.log(JSON.stringify({ ok: false, error: e.message })); else console.error(e.message); process.exit(2); });
}

// Tests of the client generator, its runtime and the development server: node tools/client/test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { createServer, request } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolve } from "../contract/compare.mjs";
import { reader } from "../contract/read.mjs";
import { generate } from "./client.mjs";
import { serve } from "./serve.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url)), base = mkdtempSync(join(tmpdir(), "client test "));
const cli = (...args) => { const r = spawnSync(process.execPath, [join(ROOT, "tools/client/client.mjs"), ...args], { encoding: "utf8", cwd: ROOT }); return { code: r.status, all: r.stdout + r.stderr }; };
const put = (path, text) => { mkdirSync(join(base, path, ".."), { recursive: true }); writeFileSync(join(base, path), text); return join(base, path); };
const load = async (files) => import(`data:text/javascript,${encodeURIComponent(files["api.js"])}`);

const error = { type: "object", required: ["code"], properties: { code: { type: "string", enum: ["GONE", "TAKEN", "BROKEN"] } } };
const media = (schema, extra) => ({ content: { "application/json": { schema, ...extra } } });
/** A contract with most of what the generator understands. `change` edits the copy. */
const contract = (change = () => {}) => {
  const doc = {
    openapi: "3.0.3", info: { title: "Shelf */ test", version: "1.2.3" }, servers: [{ url: "http://shelf.test/v1" }],
    paths: {
      "/books/{id}": {
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        get: {
          operationId: "readBook", summary: "Ends a comment */ early",
          parameters: [{ name: "tag", in: "query", schema: { type: "array", items: { type: "string" } } }, { name: "full", in: "query", schema: { type: "boolean" } }, { name: "X-Shop", in: "header", required: true, schema: { type: "string" } }],
          responses: { 200: media({ $ref: "#/components/schemas/Book" }), 404: { description: "GONE", ...media({ $ref: "#/components/schemas/Problem" }) }, default: media({ $ref: "#/components/schemas/Problem" }) },
        },
        delete: { operationId: "drop-book", responses: { 204: { description: "Gone" }, "4XX": { description: "GONE, TAKEN", ...media({ $ref: "#/components/schemas/Problem" }) } } },
      },
      "/books": {
        get: { operationId: "listBooks", responses: { 200: media({ type: "array", items: { $ref: "#/components/schemas/Book" } }) } },
        post: { operationId: "addBook", requestBody: { required: true, ...media({ oneOf: [{ $ref: "#/components/schemas/Paper" }, { $ref: "#/components/schemas/Loan" }] }) }, responses: { 201: media({ $ref: "#/components/schemas/Book" }), 409: { description: "TAKEN", ...media({ $ref: "#/components/schemas/Problem" }) } } },
      },
    },
    components: { schemas: {
      Book: { type: "object", required: ["id", "price", "due", "tags"], properties: { id: { type: "string" }, price: { type: "integer", "x-unit": "IDR", description: "Whole rupiah." }, due: { type: "string", format: "date", nullable: true }, tags: { type: "array", items: { type: "string", enum: ["new", "old"] } }, "odd-name": { type: "number" }, notes: { type: "object", additionalProperties: { type: "string" } } } },
      Paper: { type: "object", required: ["kind", "pages"], properties: { kind: { type: "string", enum: ["PAPER"] }, pages: { type: "integer" } } },
      Loan: { allOf: [{ $ref: "#/components/schemas/Paper" }, { type: "object", required: ["due"], properties: { due: { type: "string", format: "date" } } }] },
      Problem: error,
    } },
  };
  change(doc);
  return doc;
};
const book = { id: "a", price: 1, due: null, tags: [] };
const json = (status, body) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

const tests = {
  "the same contract gives the same files, and --check notices a difference"() {
    const spec = join(ROOT, "examples/clinic-booking"), out = join(base, "twice");
    assert.equal(cli(spec, out, "--check").code, 1, "a missing client is not up to date");
    assert.equal(existsSync(out), false, "--check writes nothing");
    assert.equal(cli(spec, out).code, 0);
    const first = ["api.js", "api.d.ts"].map((f) => readFileSync(join(out, f), "utf8"));
    assert.match(cli(spec, out).all, /nothing to change/);
    assert.equal(cli(spec, out, "--check").code, 0);
    writeFileSync(join(out, "api.js"), first[0].replace(/\n/g, "\r\n"));
    assert.equal(cli(spec, out, "--check").code, 0, "line endings of a checkout do not count");
    writeFileSync(join(out, "api.js"), first[0].replace("POST", "PUT"));
    assert.match(cli(spec, out, "--check").all, /api\.js does not match/);
    assert.equal(cli(spec, out).code, 0);
    assert.deepEqual(["api.js", "api.d.ts"].map((f) => readFileSync(join(out, f), "utf8")), first);
    assert.equal(cli(spec, out, "--check", "--global", "Clinic").code, 1, "another form is another client");
  },

  "the accepted contract wins over a proposal"() {
    const spec = join(base, "proposal"), out = join(base, "proposal/client");
    cpSync(join(ROOT, "examples/raka-pos/openapi.accepted.yaml"), join(spec, "openapi.accepted.yaml"));
    put("proposal/openapi.yaml", readFileSync(join(spec, "openapi.accepted.yaml"), "utf8").replace("version: 0.2.0", "version: 0.3.0").replaceAll("settleOrder", "collectDebt"));
    assert.match(cli(spec, out).all, /openapi\.accepted\.yaml/);
    assert.match(readFileSync(join(out, "api.js"), "utf8"), /"settleOrder"/);
    assert.equal(cli(join(spec, "openapi.yaml"), out).code, 0, "a file can be named to try a proposal");
    assert.match(readFileSync(join(out, "api.js"), "utf8"), /"collectDebt"/);
  },

  "a file that someone else wrote is never replaced"() {
    const file = put("mine/api.js", "my own\n");
    const r = cli(join(ROOT, "examples/clinic-booking"), join(base, "mine"));
    assert.deepEqual([r.code, readFileSync(file, "utf8"), readdirSync(join(base, "mine"))], [2, "my own\n", ["api.js"]], r.all);
  },

  "an operation that the client cannot do is left out, and the others stay"() {
    const read = (d) => d.paths["/books/{id}"].get, whole = generate(contract());
    for (const [says, change] of [
      [/cookie session is not supported/, (d) => read(d).parameters.push({ name: "session", in: "cookie", schema: { type: "string" } })],
      [/the way tag is written/, (d) => { read(d).parameters[0].explode = false; }],
      [/the way full is written/, (d) => { read(d).parameters[1].schema = { type: "object" }; }],
      [/the answer 200 is not JSON/, (d) => { read(d).responses[200] = { content: { "text/csv": {} } }; }],
      [/status 302 never reaches/, (d) => { read(d).responses[302] = { description: "Elsewhere" }; }],
    ]) {
      const left = [], files = generate(contract(change), { left: (why) => left.push(why) });
      assert.equal(left.length, 1); assert.match(left[0], says); assert.ok(files["api.js"].includes(`fetch · ${left[0]}\n`));
      assert.doesNotMatch(files["api.js"] + files["api.d.ts"], /readBook/); assert.match(files["api.d.ts"], /listBooks/);
      assert.ok(whole["api.d.ts"].includes("readBook"));
    }
    assert.throws(() => generate(contract((d) => { for (const path of Object.values(d.paths)) for (const op of Object.values(path)) op.responses = { 200: { description: "File", content: { "image/png": {} } } }; })), /not JSON/, "a client without any operation helps nobody");
  },

  "what cannot be generated stops with its reason"() {
    const read = (d) => d.paths["/books/{id}"].get;
    for (const [says, change] of [
      [/two inputs would be called id/, (d) => read(d).parameters.push({ name: "id", in: "query", schema: { type: "string" } })],
      [/two inputs would be called body/, (d) => read(d).parameters.push({ name: "body", in: "query", schema: { type: "string" } })],
      [/operationId readBook is used twice/, (d) => { d.paths["/books"].get.operationId = "readBook"; }],
      [/has no operationId/, (d) => { delete read(d).operationId; }],
      [/schema odd-name cannot/, (d) => { d.components.schemas["odd-name"] = { type: "string" }; }],
      [/nullable needs a type/, (d) => { d.components.schemas.Book.properties.due = { nullable: true, allOf: [{ $ref: "#/components/schemas/Paper" }] }; }],
      [/properties need type: object/, (d) => { delete d.components.schemas.Paper.type; }],
      [/recursive schema/, (d) => { d.components.schemas.Book.properties.next = { $ref: "#/components/schemas/Book" }; }],
    ]) assert.throws(() => generate(contract(change)), says);
    assert.throws(() => generate(contract(), { global: "not a name" }), /cannot be the name/);
    assert.equal(cli("nowhere", base).code, 2); assert.equal(cli("--wrong").code, 2);
  },

  async "requests are written as the contract says"() {
    const sent = [], { createClient, CONTRACT } = await load(generate(contract()));
    assert.deepEqual(CONTRACT, { title: "Shelf */ test", version: "1.2.3" });
    let token = "one";
    const api = createClient({ headers: async () => ({ Authorization: token, "x-shop": "south" }), fetch: async (url, init) => { sent.push([init.method, url, Object.fromEntries(init.headers), init.body, init.cache]); return json(200, url.endsWith("/books") && init.method === "GET" ? [] : book); } });
    await api.readBook({ id: "a/b ?", tag: ["x&y", "z"], full: false, "X-Shop": "north" });
    token = "two"; await api.listBooks(); await api.addBook({ body: { kind: "PAPER", pages: 3 } });
    assert.deepEqual(sent, [
      ["GET", "http://shelf.test/v1/books/a%2Fb%20%3F?tag=x%26y&tag=z&full=false", { accept: "application/json", authorization: "one", "x-shop": "north" }, undefined, "no-store"],
      ["GET", "http://shelf.test/v1/books", { accept: "application/json", authorization: "two", "x-shop": "south" }, undefined, "no-store"],
      ["POST", "http://shelf.test/v1/books", { accept: "application/json", authorization: "two", "content-type": "application/json", "x-shop": "south" }, '{"kind":"PAPER","pages":3}', "no-store"],
    ]);
    for (const wrong of [{}, { id: "a", tags: [] }, { id: ".." }, { id: "" }, { id: null }, { id: "a", body: {} }]) await assert.rejects(api.readBook(wrong), TypeError);
    await assert.rejects(api.addBook({}), /addBook: needs body/);
    assert.equal(sent.length, 3, "a wrong call sends nothing");
  },

  async "only an answer that the contract knows counts"() {
    const { createClient } = await load(generate(contract())), ask = (name, input, answer, timeout) => createClient({ timeout, fetch: async (url, init) => answer(init) })[name](input);
    const id = { id: "a" }, unexpected = (status) => ({ kind: "unknown", reason: "unexpected", status });
    assert.deepEqual(await ask("readBook", id, () => json(200, { ...book, extra: 1 })), { kind: "ok", status: 200, body: { ...book, extra: 1 } }, "an unknown field is no reason to refuse an answer");
    const wrong = (change) => ({ ...book, ...change });
    for (const body of ["<html>", "", "null", "[]", "1", { id: "a" }, wrong({ id: 1 }), wrong({ id: null }), wrong({ price: "1" }), wrong({ price: 1.5 }), wrong({ due: "tomorrow" }), wrong({ due: "2027-13-01" }), wrong({ due: 5 }), wrong({ tags: null }), wrong({ tags: ["lost"] }), wrong({ tags: "new" }), wrong({ notes: { x: 1 } }), wrong({ notes: [] }), wrong({ "odd-name": "1" })]) assert.deepEqual(await ask("readBook", id, () => json(200, body)), unexpected(200), JSON.stringify(body));
    assert.deepEqual(await ask("listBooks", undefined, () => json(200, {})), unexpected(200));
    assert.deepEqual(await ask("listBooks", undefined, () => json(200, [book, wrong({ price: null })])), unexpected(200), "every entry of a list counts");
    const full = { ...book, due: "2027-01-08", tags: ["new", "old"], notes: { x: "y" }, "odd-name": 1.5 };
    assert.deepEqual((await ask("readBook", id, () => json(200, full))).body, full);
    assert.deepEqual(await ask("readBook", id, () => json(404, { code: "GONE" })), { kind: "refused", status: 404, code: "GONE", body: { code: "GONE" } });
    assert.deepEqual(await ask("readBook", id, () => json(404, { code: "TAKEN" })), unexpected(404), "a code of another status");
    assert.deepEqual(await ask("readBook", id, () => json(500, { code: "BROKEN" })), { kind: "refused", status: 500, code: "BROKEN", body: { code: "BROKEN" } }, "default covers it");
    assert.deepEqual(await ask("readBook", id, () => json(202, { code: "GONE" })), unexpected(202), "default stands for errors, not for another success");
    assert.deepEqual(await ask("drop-book", id, () => new Response(null, { status: 204 })), { kind: "ok", status: 204, body: undefined });
    assert.equal((await ask("drop-book", id, () => json(410, { code: "GONE" }))).kind, "refused", "4XX covers it");
    assert.deepEqual(await ask("drop-book", id, () => new Response(null, { status: 502 })), unexpected(502));
    assert.deepEqual(await ask("listBooks", undefined, () => { throw new TypeError("offline"); }), { kind: "unknown", reason: "network", status: undefined });
    const never = ({ signal }) => new Promise((_, no) => signal.addEventListener("abort", () => no(signal.reason)));
    const keep = setTimeout(() => {}, 5000); // the timer of a signal does not keep Node awake
    assert.equal((await ask("listBooks", undefined, never, 20)).reason, "timeout");
    clearTimeout(keep);
  },

  async "one of, all of, null and free fields are checked as the types say"() {
    const one = (schema) => load(generate(contract((d) => { d.paths["/books"].get.responses[200] = media(schema); d.components.schemas.Maybe = { type: "object", nullable: true, required: ["n"], properties: { n: { type: "integer" } } }; })));
    const time = { type: "string", format: "date-time" }, paper = { kind: "PAPER", pages: 1 };
    for (const [schema, good, bad] of [
      [{ oneOf: [{ $ref: "#/components/schemas/Paper" }, { type: "string" }] }, [paper, "x"], [1, { kind: "PAPER" }, { ...paper, kind: "TAPE" }]],
      [{ $ref: "#/components/schemas/Loan" }, [{ ...paper, due: "2027-01-08" }], [paper, { due: "2027-01-08" }]],
      [{ type: "object", nullable: true, required: ["at"], properties: { at: time } }, [null, { at: "2026-12-25T15:30:00+07:00" }, { at: "2026-12-25T08:30:00.5Z" }], [{ at: "2026-12-25" }, { at: "2026-12-25T15:30:00" }, {}]],
      [{ type: "object", required: ["n"], properties: { n: { type: "integer" } }, additionalProperties: { type: "string" } }, [{ n: 1, x: "y" }], [{ n: 1, x: 2 }]],
      [{ type: "string", nullable: true, enum: ["a", null] }, ["a", null], ["b"]],
      [{}, [null, 1, "x", [], {}], []],
      ...["allOf", "oneOf", "anyOf"].flatMap((kind) => [
        [{ [kind]: [{ $ref: "#/components/schemas/Maybe" }] }, [null, { n: 1 }], [{}, { n: "1" }, "x", 1, []]],
        [{ [kind]: [{ $ref: "#/components/schemas/Paper" }] }, [paper], [null, {}]],
        [{ type: "object", required: ["buyer"], properties: { buyer: { [kind]: [{ [kind]: [{ $ref: "#/components/schemas/Maybe" }] }] } } }, [{ buyer: null }, { buyer: { n: 1 } }], [{}, null, { buyer: {} }]],
        [{ type: "array", items: { [kind]: [{ $ref: "#/components/schemas/Maybe" }] } }, [[null, { n: 1 }]], [[1], null]],
      ]),
      [{ allOf: [{ $ref: "#/components/schemas/Maybe" }, { type: "object" }] }, [{ n: 1 }], [null]],
      [{ type: "object", nullable: true, allOf: [{ $ref: "#/components/schemas/Paper" }] }, [paper], [null]],
      [{ oneOf: [{ $ref: "#/components/schemas/Paper" }, { type: "integer", nullable: true }] }, [null, 1, paper], ["1", {}]],
      [{ type: "string", enum: ["a", null] }, ["a"], [null, "b"]],
    ]) {
      const { createClient } = await one(schema), kind = async (body) => (await createClient({ fetch: async () => json(200, JSON.stringify(body)) }).listBooks()).kind;
      for (const body of good) assert.equal(await kind(body), "ok", JSON.stringify([schema, body]));
      for (const body of bad) assert.equal(await kind(body), "unknown", JSON.stringify([schema, body]));
    }
  },

  async "the client and the contract validator agree on made-up schemas and answers"() {
    let seed = 12; // always the same schemas
    const dice = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; }, pick = (list) => list[dice(list.length)], maybe = () => (dice(2) ? { nullable: true } : {});
    const simple = [() => ({ type: "string" }), () => ({ type: "integer" }), () => ({ type: "number" }), () => ({ type: "boolean" }), () => ({ type: "string", enum: ["a", "b", null] }), () => ({ type: "string", format: "date" })];
    const make = (deep) => (deep && dice(3) ? pick([
      () => ({ type: "array", items: make(deep - 1), ...maybe() }),
      () => ({ type: "object", required: dice(2) ? ["a"] : ["b"], properties: { a: make(deep - 1), b: make(deep - 1) }, ...maybe() }),
      () => ({ type: "object", additionalProperties: make(deep - 1), ...maybe() }),
      () => ({ allOf: [make(deep - 1), make(deep - 1)] }), () => ({ anyOf: [make(deep - 1), make(deep - 1)] }), () => ({ allOf: [make(deep - 1)] }), () => ({ anyOf: [make(deep - 1)], allOf: [make(deep - 1)] }),
      () => ({ $ref: `#/components/schemas/N${dice(6)}` }), () => ({}),
    ])() : { ...pick(simple)(), ...maybe() });
    const value = (deep) => pick([() => null, () => "a", () => "2027-01-08", () => 1, () => 1.5, () => true, ...(deep ? [() => [value(deep - 1), value(deep - 1)], () => [], () => ({ a: value(deep - 1), b: value(deep - 1) }), () => ({ b: value(deep - 1) }), () => ({})] : [])])();
    /** A value that has a fair chance to match. */
    const like = (s, doc) => {
      if (s.$ref) return like(doc.components.schemas[s.$ref.split("/").pop()], doc);
      if (!dice(8)) return value(1);
      if (s.nullable && !dice(3)) return null;
      if (s.enum) return pick(s.enum);
      if (s.type === "array") return [like(s.items, doc), like(s.items, doc)];
      if (s.type === "object") return Object.fromEntries((s.properties ? Object.keys(s.properties) : ["x"]).map((k) => [k, like(s.properties?.[k] || s.additionalProperties, doc)]));
      return s.type ? { string: s.format ? "2027-01-08" : "a", integer: 1, number: 1.5, boolean: true }[s.type] : like(pick(s.allOf || s.anyOf || [{ type: "integer" }]), doc);
    };
    const doc = contract((d) => {
      for (let i = 0; i < 6; i++) d.components.schemas[`N${i}`] = { type: "object", required: ["a"], properties: { a: pick(simple)() }, ...maybe() };
      for (let i = 0; i < 300; i++) d.paths[`/made/${i}`] = { get: { operationId: `made${i}`, responses: { 200: media(make(3)) } } };
    });
    const { compiler } = await reader(), compile = compiler(), plain = resolve(doc), { createClient } = await load(generate(doc)), count = { ok: 0, unknown: 0, nulls: 0 };
    let body;
    const api = createClient({ fetch: async () => json(200, JSON.stringify(body)) });
    for (let i = 0; i < 300; i++) {
      const schema = doc.paths[`/made/${i}`].get.responses[200].content["application/json"].schema, valid = compile(plain.paths[`/made/${i}`].get.responses[200].content["application/json"].schema);
      for (let n = 0; n < 12; n++) {
        body = n ? (n < 9 ? like(schema, doc) : value(2)) : null;
        const { kind } = await api[`made${i}`]();
        assert.equal(kind, valid(body) ? "ok" : "unknown", JSON.stringify([schema, body]));
        count[kind]++; if (body === null && kind === "ok") count.nulls++;
      }
    }
    assert.ok(count.ok > 500 && count.unknown > 500 && count.nulls > 50, JSON.stringify(count));
  },

  async "a redirect is no answer, and nothing is sent to the other address"() {
    const { createClient } = await load(generate(contract())), seen = [];
    const server = createServer((req, res) => { seen.push(`${req.method} ${req.url}`); req.resume(); if (req.url === "/books") res.writeHead(307, { Location: "/elsewhere" }).end(); else res.writeHead(201).end(JSON.stringify(book)); });
    await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
    try {
      const answer = await createClient({ baseUrl: `http://127.0.0.1:${server.address().port}` }).addBook({ body: { kind: "PAPER", pages: 1 } });
      assert.deepEqual([answer.kind, seen], ["unknown", ["POST /books"]]);
    } finally { server.close(); server.closeAllConnections(); }
  },

  async "a success that the record does not show is no success"() {
    const { follow } = await load(generate(contract())), ok = (body) => ({ kind: "ok", status: 200, body });
    let stored = { id: 1, paid: false };
    const open = (r) => !r.paid, make = (options) => follow(async () => ok({ ...stored }), options);
    for (const [returned, options] of [[{ id: 1, paid: false }, { returns: true }], [{ id: 2, paid: true }, { returns: true, is: (r) => r.id === 1 }], [undefined, {}]]) {
      const record = make(options); await record.refresh();
      const outcome = await record.send("pay", async () => ok(returned), { open });
      assert.deepEqual([outcome.result, outcome.answer.kind, record.state.record, record.state.doubt], ["open", "unknown", stored, null], JSON.stringify(returned));
    }
    const picky = make({ returns: true });
    assert.equal((await picky.send("pay", async () => ok({ id: 1, paid: true, by: "check" }), { open, done: (r) => r.by === "cash" })).result, "open");
    stored = { id: 1, paid: true };
    const record = make({ returns: true });
    assert.equal((await record.send("pay", async () => ok({ id: 1, paid: false }), { open })).result, "changed", "stored after all");
    assert.equal((await record.send("pay", async () => ok({ id: 1, paid: true }), { open })).result, "done");
    const other = make({ is: (r) => r.id === 2 }), read = await other.refresh();
    assert.deepEqual([read.result, read.answer.kind, other.state.record], ["failed", "unknown", undefined]);
  },

  "limits are written next to their field"() {
    const types = generate(contract((d) => Object.assign(d.components.schemas.Book.properties, { price: { type: "integer", minimum: 0, maximum: 10 }, id: { type: "string", minLength: 2, pattern: "^a*/" } })))["api.d.ts"];
    assert.match(types, /\/\*\* 0 to 10 \*\/\n\s+price: number/);
    assert.match(types, /\/\*\* At least 2 characters\. Pattern \^a\*\\\/ \*\/\n\s+id: string/);
  },

  async "follow() reads again when commands return something else, and tells its listeners"() {
    const { follow } = await load(generate(contract()));
    let stored = { n: 1 }, reads = 0;
    const record = follow(async () => { reads++; return { kind: "ok", status: 200, body: { ...stored } }; }), seen = [];
    const stop = record.subscribe((s) => seen.push([s.busy, s.record?.n]));
    await record.refresh();
    const outcome = await record.send("raise", async () => { stored = { n: 2 }; return { kind: "ok", status: 204, body: undefined }; }, { open: (r) => r.n === 1 });
    assert.deepEqual([outcome.result, record.state.record, reads], ["done", { n: 2 }, 2]);
    assert.deepEqual(seen, [["read", undefined], ["read", 1], [null, 1], ["raise", 1], ["raise", 2], [null, 2]]);
    stop(); await record.refresh(); assert.equal(seen.length, 6);
    assert.throws(() => record.send("raise", async () => ({ kind: "ok" }), {}), /say when this command may be sent/);
    await assert.rejects(record.send("raise", async () => { throw new TypeError("wrong call"); }, { open: () => true }), /wrong call/);
    assert.equal(record.state.busy, null, "a wrong call does not block the next one");
  },

  "the global form is a plain script with the same content"() {
    const code = generate(contract(), { global: "Shelf" })["api.js"];
    assert.deepEqual(Object.keys(new Function(`${code};return Shelf`)()), ["CONTRACT", "createClient", "follow"]);
    assert.doesNotMatch(code, /^(export|import)\b/m);
  },

  "the types are right, and wrong use is refused"() {
    const tsc = join(ROOT, "tools/typescript/node_modules/typescript"), pin = JSON.parse(readFileSync(join(ROOT, "tools/typescript/package.json"))).dependencies.typescript;
    const found = existsSync(tsc) ? JSON.parse(readFileSync(join(tsc, "package.json"))).version : "nothing";
    assert.equal(found, pin, "Install TypeScript for this check from the repository root: npm ci --prefix tools/typescript --ignore-scripts");
    const compile = (dir) => { const r = spawnSync(process.execPath, [join(tsc, "bin/tsc"), "-p", dir], { encoding: "utf8" }); return r.stdout + r.stderr; };
    const nulls = (d) => { d.components.schemas.Maybe = { type: "object", nullable: true, required: ["n"], properties: { n: { type: "integer" } } }; Object.assign(d.components.schemas.Paper.properties, { buyer: { allOf: [{ $ref: "#/components/schemas/Maybe" }] }, seller: { anyOf: [{ $ref: "#/components/schemas/Maybe" }, { type: "string" }] }, both: { allOf: [{ $ref: "#/components/schemas/Maybe" }, { type: "object" }] } }); };
    for (const [name, text] of Object.entries(generate(contract(nulls)))) put(`types/${name}`, text);
    put("types/tsconfig.json", JSON.stringify({ compilerOptions: { strict: true, noEmit: true, target: "es2022", module: "es2022", moduleResolution: "bundler", lib: ["es2022", "dom"], types: [] }, include: ["*.ts"] }));
    // Each line below @ts-expect-error has to be an error, or the compiler reports the comment itself.
    put("types/use.ts", `import { createClient, follow, type Schemas } from "./api.js";
const api = createClient({ baseUrl: "/api" });
export async function use() {
  const a = await api.readBook({ id: "a", tag: ["x"] });
  if (a.kind === "ok") { const due: string | null = a.body.due; const tags: ("new" | "old")[] = a.body.tags; const odd: number | undefined = a.body["odd-name"]; const note: string | undefined = a.body.notes?.x; void [due, tags, odd, note]; }
  if (a.kind === "refused" && a.status === 404) { const code: "GONE" | "TAKEN" | "BROKEN" = a.code; void code; }
  if (a.kind === "unknown") { const why: "timeout" | "network" | "unexpected" = a.reason; void why; }
  // @ts-expect-error an unknown result has no body
  if (a.kind === "unknown") a.body;
  // @ts-expect-error the body needs a check first
  a.body.price;
  // @ts-expect-error id is needed
  api.readBook({});
  // @ts-expect-error misspelled
  api.readBook({ id: "a", tags: ["x"] });
  // @ts-expect-error pages is a number
  api.addBook({ body: { kind: "PAPER", pages: "3" } });
  // @ts-expect-error no such kind
  api.addBook({ body: { kind: "TAPE", pages: 3 } });
  api.addBook({ body: { kind: "PAPER", pages: 3, due: "2027-01-08" } });
  const none: Schemas.Paper = { kind: "PAPER", pages: 1, buyer: null, seller: null };
  // @ts-expect-error one of the two parts does not allow null
  none.both = null;
  // @ts-expect-error not a buyer
  none.buyer = "x";
  const added = await api.addBook({ body: { kind: "PAPER", pages: 3 } });
  if (added.kind === "refused") { const code: "TAKEN" = added.code; const status: 409 = added.status; void [code, status]; }
  await api.listBooks();
  const gone = await api["drop-book"]({ id: "a" });
  if (gone.kind === "ok") { const nothing: undefined = gone.body; void nothing; }
  const shelf = follow(() => api.readBook({ id: "a" }));
  const book: Schemas.Book | undefined = shelf.state.record;
  const sent = await shelf.send("drop", () => api["drop-book"]({ id: "a" }), { open: (b) => b.price > 0 });
  if (sent.result === "refused") { const code: "GONE" | "TAKEN" = sent.answer.code; void code; }
  // @ts-expect-error a command has to say when it may be sent
  shelf.send("drop", () => api["drop-book"]({ id: "a" }), {});
  // @ts-expect-error price is no text
  shelf.send("drop", () => api["drop-book"]({ id: "a" }), { open: (b) => b.price === "0" });
  return book;
}
`);
    assert.equal(compile(join(base, "types")), "");
    // The clients of all examples, and the page that uses Raka's.
    const config = readFileSync(join(base, "types/tsconfig.json"), "utf8");
    for (const spec of ["examples/clinic-booking", "examples/lereng/spec", "examples/rantang/spec", "templates"]) {
      const dir = join(base, "all", spec.replace(/\W/g, "-"));
      assert.equal(cli(join(ROOT, spec), dir).code, 0); writeFileSync(join(dir, "tsconfig.json"), config);
      assert.equal(compile(dir), "", spec);
    }
    assert.equal(compile(join(ROOT, "examples/raka-pos/client")), "");
  },

  async "the development server gives out its folder, passes /api on and answers no other site"() {
    put("site/index.html", "<p>home"); put("site/sub/index.html", "<p>sub"); put("site/.env", "secret"); put("outside.txt", "secret");
    symlinkSync(join(base, "outside.txt"), join(base, "site/link.txt"));
    const seen = [];
    const behind = createServer((req, res) => { let body = ""; req.on("data", (d) => { body += d; }).on("end", () => { seen.push([req.method, req.url, req.headers["x-demo-role"], req.headers.origin, body]); if (req.url === "/v1/slow") return setTimeout(() => { seen.push("slow finished"); res.end("late"); }, 120); res.writeHead(409, { "Content-Type": "application/json" }).end('{"code":"TAKEN"}'); }); });
    await new Promise((ok) => behind.listen(0, "127.0.0.1", ok));
    const front = serve(join(base, "site"), `http://127.0.0.1:${behind.address().port}/v1`);
    await new Promise((ok) => front.listen(0, "127.0.0.1", ok));
    const { port } = front.address(), own = `127.0.0.1:${port}`;
    const get = (path, { method = "GET", headers = {}, body, giveUp } = {}) => new Promise((ok, no) => {
      const r = request({ host: "127.0.0.1", port, path, method, headers: { host: own, ...headers } }, (res) => { let text = ""; res.on("data", (d) => { text += d; }).on("end", () => ok({ status: res.statusCode, text, headers: res.headers })); }).on("error", giveUp ? () => ok("gave up") : no);
      if (giveUp) setTimeout(() => r.destroy(), giveUp);
      r.end(body);
    });
    try {
      assert.deepEqual([(await get("/")).text, (await get("/sub/")).text, (await get("/sub")).headers.location], ["<p>home", "<p>sub", "/sub/"]);
      assert.equal((await get("/index.html", { method: "HEAD" })).headers["content-type"], "text/html; charset=utf-8");
      for (const path of ["/.env", "/link.txt", "/../outside.txt", "/%2e%2e/outside.txt", "/..%2foutside.txt", "/nothing", "/%00"]) assert.equal((await get(path)).status, 404, path);
      assert.equal((await get("/%")).status, 400);
      assert.equal((await get("/", { method: "POST" })).status, 405);
      const passed = await get("/api/orders/1?x=1", { method: "POST", body: "{}", headers: { "X-Demo-Role": "owner", Origin: `http://${own}` } });
      assert.deepEqual([passed.status, passed.text, seen.pop()], [409, '{"code":"TAKEN"}', ["POST", "/v1/orders/1?x=1", "owner", undefined, "{}"]]);
      for (const headers of [{ host: "evil.test" }, { host: `evil.test:${port}` }, { Origin: "https://evil.test" }, { Origin: "null" }]) for (const path of ["/", "/api/orders/1"]) assert.equal((await get(path, { headers })).status, 403, JSON.stringify(headers));
      assert.equal(seen.length, 0, "nothing of another site reached the server behind");
      assert.equal(await get("/api/slow", { method: "POST", body: "{}", giveUp: 40 }), "gave up");
      await new Promise((ok) => setTimeout(ok, 200));
      assert.equal(seen.pop(), "slow finished", "a page that stops waiting does not stop the server");
      assert.equal((await get("/")).status, 200);
      behind.close(); behind.closeAllConnections();
      const down = await get("/api/orders/1");
      assert.deepEqual([down.status, down.text], [502, ""]);
    } finally { front.close(); front.closeAllConnections(); behind.close(); }
  },
};

try { for (const [name, run] of Object.entries(tests)) try { await run(); } catch (e) { e.message = `${name}: ${e.message}`; throw e; } } finally { rmSync(base, { recursive: true, force: true }); }
console.log(`Client generator: ${Object.keys(tests).length} groups of cases passed`);

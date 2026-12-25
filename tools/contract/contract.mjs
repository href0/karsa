// Validate API contracts and their example data, or compare two versions. See docs/CONTRACTS.md.
//   node tools/contract/contract.mjs check <directory or openapi.yaml>...
//   node tools/contract/contract.mjs compare <accepted.yaml> <proposed.yaml>
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { compare, operations, pointer, resolve, versionProblem } from "./compare.mjs";

const INSTALL = "npm ci --prefix tools/contract --ignore-scripts";
const pins = JSON.parse(readFileSync(new URL("package.json", import.meta.url))).dependencies;
for (const [name, pin] of Object.entries(pins)) {
  let found = "nothing";
  try { found = JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, import.meta.url))).version; } catch { /* reported below */ }
  if (found !== pin) stop(`Contract check needs ${name} ${pin}, found ${found}. Run from the repository root: ${INSTALL}`);
}
const [{ default: Ajv }, { default: formats }, { parse }, { openapi }] = (await Promise.all(["ajv-draft-04", "ajv-formats", "yaml", "@apidevtools/openapi-schemas"].map((name) => import(name))))
  .map((m) => (m.default?.default ? { ...m, default: m.default.default } : m));

const ajv = (options) => { const a = new Ajv({ allErrors: true, ...options }); formats(a); return a; };
const isDocument = ajv({ strict: false }).compile(openapi.v3);
const where = (e) => `${e.instancePath}${e.params.missingProperty ? "/" + e.params.missingProperty : e.params.additionalProperty ? "/" + e.params.additionalProperty : ""} ${e.keyword}`;
const errors = (validate, value) => (validate(value) ? [] : validate.errors.map(where));

function load(file) {
  const doc = parse(readFileSync(file, "utf8"));
  if (!/^3\.0\.\d+$/.test(doc?.openapi)) throw new Error(`only OpenAPI 3.0 is supported, found ${doc?.openapi}`);
  if (!isDocument(doc)) throw new Error("not a valid OpenAPI 3.0 document\n    " + isDocument.errors.slice(0, 5).map((e) => `${e.instancePath || "/"} ${e.message}`).join("\n    "));
  return doc;
}

/** Compile one resolved schema. Misspelled formats and impossible schemas are errors. */
function compiler() {
  const known = new Set();
  const a = ajv({ strictSchema: true, strictTypes: false, strictTuples: false });
  const learn = (node) => { if (node && typeof node === "object") for (const [key, value] of Object.entries(node)) { if (key.startsWith("x-") && !known.has(key)) { known.add(key); a.addKeyword(key); } learn(value); } };
  a.addVocabulary(["example", "discriminator", "xml", "externalDocs", "readOnly", "writeOnly", "deprecated"].filter((key) => !a.getKeyword(key)));
  return (schema) => { learn(schema); return a.compile(schema); };
}

function checkContract(file) {
  const problems = [], notes = [], count = { examples: 0, data: 0, rejected: 0 };
  const guard = (at, run) => { try { return run(); } catch (e) { problems.push(`${at}: ${e.message}`); } };
  const source = guard("document", () => load(file));
  const doc = source && guard("document", () => resolve(source));
  if (!doc) return { problems, notes, count };
  const compile = compiler();

  const example = (holder, at, needed) => {
    const validate = guard(at, () => compile(holder.schema || {}));
    if (!validate) return [];
    const values = Object.hasOwn(holder, "example") ? [holder.example] : Object.values(holder.examples || {}).map((e) => e.value);
    if (needed && !values.length) problems.push(`${at}: has no example`);
    for (const value of values) { count.examples++; for (const e of errors(validate, value)) problems.push(`${at}: example fails ${e}`); }
    return values;
  };
  const media = (holder, at) => Object.entries(holder?.content || {}).filter(([type]) => /[/+]json\b/.test(type)).flatMap(([, m]) => example(m, at, true).map((value) => ({ value, schema: m.schema })));

  const ids = new Set();
  for (const op of operations(doc)) {
    if (!op.id || ids.has(op.id)) problems.push(`${op.key}: ${op.id ? `operationId ${op.id} is used twice` : "has no operationId"}`);
    ids.add(op.id);
    for (const [name, p] of Object.entries(op.parameters)) example(p, `${op.key} ${name}`, false);
    media(op.body, `${op.key} request`);
    for (const [status, response] of Object.entries(op.responses)) {
      const at = `${op.key} ${status}`;
      // A description that is only a list, such as "INVALID_STATE, NOT_FOUND", has to match the schema and the example.
      const listed = /^[A-Z][A-Z0-9_]*(, [A-Z][A-Z0-9_]*)*$/.test(response.description || "") ? response.description.split(", ") : null;
      for (const { value, schema } of media(response, at)) {
        const allowed = schema?.properties?.code?.enum;
        if (!listed || !allowed) continue;
        if (!listed.includes(value?.code)) problems.push(`${at}: example code ${value?.code} is not in the description`);
        for (const code of listed) if (!allowed.includes(code)) problems.push(`${at}: code ${code} is not in the schema`);
      }
    }
  }
  for (const [name, s] of Object.entries(doc.components?.schemas || {})) example({ schema: s, ...("example" in s ? { example: s.example } : {}) }, `schema ${name}`, false);

  const acceptedFile = join(dirname(file), "openapi.accepted.yaml");
  const accepted = existsSync(acceptedFile) ? guard("openapi.accepted.yaml", () => resolve(load(acceptedFile))) : null;
  if (accepted) {
    const [from, to] = [accepted.info.version, doc.info.version], result = compare(accepted, doc), wrong = versionProblem(from, to, result);
    if (wrong) problems.push(wrong, ...result.breaking.map(line));
    else if (from !== to) notes.push(`${to} is proposed, ${from} is accepted, ${result.breaking.length} breaking changes`);
  }
  const caseFile = join(dirname(file), "contract-cases.json");
  if (existsSync(caseFile)) guard("contract-cases.json", () => checkCases(JSON.parse(readFileSync(caseFile, "utf8")), source, doc, dirname(file), { problems, notes, count, compile, guard }));
  return { problems, notes, count };
}

/** Data that must match, data that must be refused for one stated reason, and edits that must count as breaking. */
function checkCases(cases, source, doc, dir, { problems, notes, count, compile, guard }) {
  const schemaOf = (s) => (typeof s === "string" ? pointer(doc, `/components/schemas/${s}`) : s);
  const valueOf = (c) => ("value" in c ? c.value : pointer(JSON.parse(readFileSync(join(dir, c.file), "utf8")), c.at || ""));
  const unknown = Object.keys(cases).filter((key) => !["valid", "invalid", "breaking"].includes(key));
  if (unknown.length) problems.push(`contract-cases.json: unknown section ${unknown.join(", ")}`);
  for (const c of cases.valid || []) guard(c.name, () => {
    count.data++;
    for (const e of errors(compile(schemaOf(c.schema)), valueOf(c))) problems.push(`${c.name}: fails ${e}`);
  });
  for (const c of cases.invalid || []) guard(c.name, () => {
    const found = errors(compile(schemaOf(c.schema)), valueOf(c));
    if (found.length !== 1 || found[0] !== c.error) problems.push(`${c.name}: expected only "${c.error}", found ${found.length ? found.join(", ") : "no error"}`);
    else { count.rejected++; notes.push(`refused as expected · ${c.name} · ${found[0]}`); }
  });
  for (const c of cases.breaking || []) guard(c.name, () => {
    const edited = structuredClone(source);
    for (const [path, value] of Object.entries(c.set || {})) {
      const at = path.lastIndexOf("/"), parent = pointer(edited, path.slice(0, at)), key = path.slice(at + 1).replace(/~1/g, "/").replace(/~0/g, "~");
      if (value === null) { pointer(edited, path); delete parent[key]; } else parent[key] = value;
    }
    const result = compare(doc, resolve(edited)), version = doc.info.version, rules = [...new Set(result.breaking.map((f) => f.rule))];
    if (rules.join() !== c.rule || !versionProblem(version, version, result)) problems.push(`${c.name}: expected a breaking ${c.rule} change, found ${rules.join(", ") || "none"}`);
    else { count.rejected++; notes.push(`refused as expected · ${c.name} · ${line(result.breaking[0])}`); }
  });
}

function line({ rule, at, text }) { return `${rule} · ${at}: ${text}`; }
function stop(text) { console.error(text); process.exit(1); }
function find(path) {
  if (!existsSync(path)) stop(`${path} does not exist`);
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "node_modules" ? [] : find(join(path, e.name))) : e.name === "openapi.yaml" ? [join(path, e.name)] : []));
}

const [command, ...args] = process.argv.slice(2);
if (command === "check" && args.length) {
  const files = args.flatMap(find);
  if (!files.length) stop("No openapi.yaml found");
  let failed = false;
  for (const file of files) {
    const { problems, notes, count } = checkContract(file), name = relative(process.cwd(), file) || basename(file);
    for (const note of notes) console.log(`  ${note}`);
    if (problems.length) { failed = true; console.error(`${name} failed\n- ${problems.join("\n- ")}`); }
    else console.log(`${name}: contract, ${count.examples} examples and ${count.data} data records match, ${count.rejected} bad cases refused`);
  }
  process.exit(failed ? 1 : 0);
} else if (command === "compare" && args.length === 2) {
  try {
    const [a, b] = args.map((file) => resolve(load(file))), result = compare(a, b), wrong = versionProblem(a.info.version, b.info.version, result);
    for (const f of result.breaking) console.log(`breaking · ${line(f)}`);
    console.log(`${a.info.version} → ${b.info.version}: ${result.breaking.length ? `${result.breaking.length} breaking changes` : result.changed ? "compatible changes" : isDeepStrictEqual(a, b) ? "identical" : "only text, examples or unused parts differ"}`);
    if (wrong) stop(wrong);
  } catch (e) { stop(e.message); }
} else stop("Usage: contract.mjs check <directory or openapi.yaml>... | compare <accepted.yaml> <proposed.yaml>");

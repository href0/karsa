// Read an OpenAPI file with the pinned packages. Shared by the contract, trace and provider checks.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

// No links to programs, because nothing here starts one and not every disk can hold a link.
const HERE = relative(process.cwd(), fileURLToPath(new URL(".", import.meta.url))).split(sep).join("/") || ".";
const INSTALL = `npm ci --prefix ${/\s/.test(HERE) ? JSON.stringify(HERE) : HERE} --ignore-scripts --no-bin-links`;

const where = (e) => `${e.instancePath}${e.params.missingProperty ? "/" + e.params.missingProperty : e.params.additionalProperty ? "/" + e.params.additionalProperty : ""} ${e.keyword}`;
/** What a compiled schema refuses about a value, such as "/due_date required". */
export const errors = (validate, value) => (validate(value) ? [] : validate.errors.map(where));

/** Load the pinned packages. Throws with the install command when one is missing or has another version. */
export async function reader() {
  const pins = JSON.parse(readFileSync(new URL("package.json", import.meta.url))).dependencies;
  for (const [name, pin] of Object.entries(pins)) {
    let found = "nothing";
    try { found = JSON.parse(readFileSync(new URL(`node_modules/${name}/package.json`, import.meta.url))).version; } catch { /* reported below */ }
    if (found !== pin) throw new Error(`Contract check needs ${name} ${pin}, found ${found}. Run: ${INSTALL}`);
  }
  const [{ default: Ajv }, { default: formats }, { parse }, { openapi }] = (await Promise.all(["ajv-draft-04", "ajv-formats", "yaml", "@apidevtools/openapi-schemas"].map((name) => import(name))))
    .map((m) => (m.default?.default ? { ...m, default: m.default.default } : m));

  const ajv = (options) => { const a = new Ajv({ allErrors: true, ...options }); formats(a); return a; };
  const isDocument = ajv({ strict: false }).compile(openapi.v3);
  const load = (file) => {
    const doc = parse(readFileSync(file, "utf8"));
    if (!/^3\.0\.\d+$/.test(doc?.openapi)) throw new Error(`only OpenAPI 3.0 is supported, found ${doc?.openapi}`);
    if (!isDocument(doc)) throw new Error("not a valid OpenAPI 3.0 document\n    " + isDocument.errors.slice(0, 5).map((e) => `${e.instancePath || "/"} ${e.message}`).join("\n    "));
    return doc;
  };

  /** Compile one resolved schema. Misspelled formats and impossible schemas are errors. */
  const compiler = () => {
    const known = new Set();
    const a = ajv({ strictSchema: true, strictTypes: false, strictTuples: false });
    const learn = (node) => { if (node && typeof node === "object") for (const [key, value] of Object.entries(node)) { if (key.startsWith("x-") && !known.has(key)) { known.add(key); a.addKeyword(key); } learn(value); } };
    a.addVocabulary(["example", "discriminator", "xml", "externalDocs", "readOnly", "writeOnly", "deprecated"].filter((key) => !a.getKeyword(key)));
    return (schema) => { learn(schema); return a.compile(schema); };
  };
  return { compiler, load };
}

/** Every file with one of these names below a directory. A path to a file is returned as it is. */
export function find(path, names) {
  if (!existsSync(path)) throw new Error(`${path} does not exist`);
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (e.name === "node_modules" ? [] : find(join(path, e.name), names)) : names.includes(e.name) ? [join(path, e.name)] : []));
}

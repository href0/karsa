// Compare two OpenAPI 3.0 contracts from the point of view of an existing client. See karsa/docs/CONTRACTS.md.
import { isDeepStrictEqual as same } from "node:util";

const METHODS = ["get", "put", "post", "delete", "options", "head", "patch", "trace"];
const TEXT = ["description", "summary", "title", "example", "examples", "externalDocs", "tags"];
const SAFE = (key) => key === "deprecated" || (key.startsWith("x-") && key !== "x-unit"); // a change worth a version, never a break by itself
const NAMED = ["properties", "responses", "content", "headers", "schemas", "examples", "paths", "parameters", "callbacks", "links", "variables", "encoding", "mapping", "scopes", "securitySchemes"]; // the keys below these are names, not keywords
const DATA = ["example", "value", "enum", "default"]; // plain values, never schemas
const LOWER = { minimum: -Infinity, minLength: 0, minItems: 0, minProperties: 0 };
const UPPER = { maximum: Infinity, maxLength: Infinity, maxItems: Infinity, maxProperties: Infinity };
const LIMITS = ["pattern", "multipleOf", "uniqueItems", "exclusiveMinimum", "exclusiveMaximum", "not", "allOf"];
const HANDLED = ["type", "format", "x-unit", "nullable", "enum", "properties", "required", "additionalProperties", "items", "oneOf", "anyOf", ...Object.keys(LOWER), ...Object.keys(UPPER), ...LIMITS];

/** Replace local references with their target. Other files and recursive schemas are refused, never skipped. */
export function resolve(doc) {
  const walk = (node, trail, names = false) => {
    if (Array.isArray(node)) return node.map((item) => walk(item, trail));
    if (!node || typeof node !== "object") return node;
    if (!names && typeof node.$ref === "string") {
      if (!node.$ref.startsWith("#/")) throw new Error(`reference to another file is not supported: ${node.$ref}`);
      if (trail.includes(node.$ref)) throw new Error(`recursive schema is not supported: ${node.$ref}`);
      return walk(pointer(doc, node.$ref.slice(1)), [...trail, node.$ref]);
    }
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, !names && DATA.includes(key) ? value : walk(value, trail, !names && NAMED.includes(key))]));
  };
  return walk(doc, []);
}

export function pointer(root, path) {
  return path.split("/").slice(1).reduce((node, part) => {
    const key = decodeURIComponent(part).replace(/~1/g, "/").replace(/~0/g, "~");
    if (node === null || typeof node !== "object" || !Object.hasOwn(node, key)) throw new Error(`nothing at ${path}`);
    return node[key];
  }, root);
}

/** Every operation of a resolved contract with everything it inherits from its path and the document. */
export function operations(doc) {
  return Object.entries(doc.paths).flatMap(([path, item]) => METHODS.filter((method) => item[method]).map((method) => {
    const op = item[method];
    const parameters = {};
    for (const p of [...(item.parameters || []), ...(op.parameters || [])]) parameters[`${p.in} ${p.in === "header" ? p.name.toLowerCase() : p.name}`] = p;
    const { operationId, requestBody, responses, security, servers, ...rest } = op;
    return {
      key: `${method.toUpperCase()} ${path}`, id: operationId, parameters, body: requestBody, responses,
      security: signIn(security ?? doc.security ?? [], doc.components?.securitySchemes || {}),
      servers: servers ?? item.servers ?? doc.servers ?? [{ url: "/" }],
      rest: { ...Object.fromEntries(Object.entries(item).filter(([key]) => key.startsWith("x-"))), ...rest, parameters: undefined },
    };
  }));
}

/** The accepted ways to sign in. Each is a list of schemes that are needed together, with the scheme itself instead of its name. */
function signIn(requirements, schemes) {
  return (requirements.length ? requirements : [{}]).map((ways) => Object.entries(ways).map(([name, scopes]) => {
    const scheme = structuredClone(withoutText(schemes[name] ?? { undefined: name })), offered = {};
    for (const [flow, f] of Object.entries(scheme.flows || {})) { offered[flow] = Object.keys(f.scopes || {}); delete f.scopes; }
    return { scheme, scopes, offered };
  }));
}

/** The path in front of every operation. The host is a deployment setting that a client configures. */
function basePath({ url, variables = {} }) {
  const filled = url.replace(/\{(\w+)\}/g, (all, name) => variables[name]?.default ?? all);
  try { return new URL(filled, "http://host/").pathname.replace(/\/$/, "") || "/"; } catch { return filled; }
}

/** The error codes a 4xx, 5xx or default response documents: those of its examples and the schema's codes named in its description. */
export function codes(status, response) {
  const found = new Set();
  if (!/^[45d]/.test(status)) return [];
  for (const media of Object.values(response.content || {})) {
    const words = (response.description || "").match(/\w+/g) || [];
    for (const code of media.schema?.properties?.code?.enum || []) if (words.includes(code)) found.add(code);
    for (const e of [media.example, ...Object.values(media.examples || {}).map((x) => x.value)]) if (typeof e?.code === "string") found.add(e.code);
  }
  return [...found];
}

const extensions = (doc) => Object.fromEntries(Object.entries(doc).filter(([key]) => key.startsWith("x-")));
const withoutText = (node, names = false) => {
  if (Array.isArray(node)) return node.map((item) => withoutText(item));
  if (!node || typeof node !== "object") return node;
  return Object.fromEntries(Object.entries(node).filter(([key]) => names || !TEXT.includes(key))
    .map(([key, value]) => [key, !names && DATA.includes(key) ? value : withoutText(value, !names && NAMED.includes(key))]));
};
const surface = (doc) => operations(doc).map((op) => [op.key, { ...withoutText(op), parameters: withoutText(op.parameters, true) }, extensions(doc), Object.entries(op.responses).map(([status, r]) => [status, codes(status, r).sort()])]).sort((a, b) => (a[0] < b[0] ? -1 : 1));

/** Returns every change that can break a client written against `before`, and whether anything but text changed. */
export function compare(before, after) {
  const breaking = [];
  const add = (rule, at, text) => breaking.push({ rule, at, text });
  const others = (old, now, judged, at) => unjudged(old, now, judged, at, add);
  const next = new Map(operations(after).map((op) => [op.key, op]));
  for (const old of operations(before)) {
    const now = next.get(old.key);
    if (!now) { add("operation", old.key, "operation removed"); continue; }
    if (old.id !== now.id) add("operation", old.key, `operationId changed from ${old.id} to ${now.id}`);
    // What a client already sends must still be enough for one of the ways to sign in.
    const enough = (way, had) => way.every((need) => had.some((h) => same(h.scheme, need.scheme) && need.scopes.every((scope) => h.scopes.includes(scope))));
    if (!old.security.every((had) => now.security.some((way) => enough(way, had)))) add("operation", old.key, "sign-in changed");
    const paths = now.servers.map(basePath);
    for (const path of new Set(old.servers.map(basePath))) if (!paths.includes(path)) add("server", old.key, `server path changed from ${path} to ${paths.join(", ")}`);
    others(old.rest, now.rest, [], old.key);
    for (const [name, p] of Object.entries(old.parameters)) {
      const q = now.parameters[name];
      if (!q) add("property", `${old.key} ${name}`, "parameter removed");
      else {
        if (q.required && !p.required) add("required", `${old.key} ${name}`, "parameter became required");
        others(p, q, ["schema", "required", "name"], `${old.key} ${name}`);
        schema(p.schema || {}, q.schema || {}, "request", `${old.key} ${name}`, add);
      }
    }
    for (const [name, q] of Object.entries(now.parameters))
      if (q.required && !old.parameters[name]) add("required", `${old.key} ${name}`, "new required parameter");
    if (old.body && !now.body) add("property", `${old.key} request`, "request body removed");
    if (now.body?.required && !old.body?.required) add("required", `${old.key} request`, "request body became required");
    if (old.body && now.body) content(old.body, now.body, "request", `${old.key} request`, add);
    for (const [status, r] of Object.entries(old.responses)) {
      const s = now.responses[status], at = `${old.key} ${status}`;
      if (!s) { if (/^2/.test(status)) add("operation", at, "success response removed"); continue; }
      for (const code of codes(status, s)) if (!codes(status, r).includes(code)) add("error", at, `new error code ${code}`);
      for (const [name, h] of Object.entries(r.headers || {})) {
        const g = s.headers?.[name];
        if (!g || (h.required && !g.required)) add("property", `${at} header ${name}`, "header no longer guaranteed");
        if (!g) continue;
        others(h, g, ["schema", "required"], `${at} header ${name}`);
        schema(h.schema || {}, g.schema || {}, "response", `${at} header ${name}`, add);
      }
      others(r, s, ["headers", "content"], at);
      const listed = codes(status, r).length && codes(status, s).length; // then the documented codes decide, not the enum that all errors share
      content(listed ? withoutCodeEnum(r) : r, listed ? withoutCodeEnum(s) : s, "response", at, add);
    }
    for (const status of Object.keys(now.responses))
      if (!old.responses[status]) add("error", `${old.key} ${status}`, "new response status");
  }
  return { breaking, changed: !same(surface(before), surface(after)) };
}

function withoutCodeEnum(response) {
  const copy = structuredClone(response);
  for (const media of Object.values(copy.content || {})) delete media.schema?.properties?.code?.enum;
  return copy;
}

/** Any difference that no rule judges is reported, so that a person decides. */
function unjudged(old, now, judged, at, add) {
  const [a, b] = [withoutText(old), withoutText(now)];
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!judged.includes(key) && !SAFE(key) && !same(a[key], b[key])) add("other", at, `${key} changed`);
}

function content(old, now, side, at, add) {
  for (const [type, media] of Object.entries(old.content || {})) {
    if (!now.content?.[type]) { add("type", at, `${type} removed`); continue; }
    unjudged(media, now.content[type], ["schema"], at, add);
    schema(media.schema || {}, now.content[type].schema || {}, side, at, add);
  }
}

// A request may only become more permissive. A response may only promise the same or more.
function schema(before, after, side, at, add) {
  const [old, now] = [withoutText(before), withoutText(after)];
  if (same(old, now)) return;
  const request = side === "request";
  if (old.oneOf || old.anyOf || now.oneOf || now.anyOf) return variants(old, now, side, at, add);
  if (old.type !== now.type) return add("type", at, `type changed from ${old.type} to ${now.type}`);
  if (old["x-unit"] && old["x-unit"] !== now["x-unit"]) add("money", at, `unit changed from ${old["x-unit"]} to ${now["x-unit"]}`);
  if (old.format !== now.format) add(/^date/.test(`${old.format} `) || /^date/.test(`${now.format} `) ? "date" : "type", at, `format changed from ${old.format} to ${now.format}`);
  if (request ? old.nullable && !now.nullable : now.nullable && !old.nullable) add("nullable", at, request ? "null is no longer accepted" : "null can now be returned");
  if (old.enum || now.enum) {
    const [must, may] = request ? [old.enum, now.enum] : [now.enum, old.enum]; // every value of `must` has to be in `may`
    if (may && !must) add("enum", at, request ? "values are now limited" : "values are no longer limited");
    else if (may) for (const value of must) if (!may.some((v) => same(v, value))) add("enum", at, `${JSON.stringify(value)} ${request ? "is no longer accepted" : "can now be returned"}`);
  }
  for (const [limits, sign] of [[LOWER, 1], [UPPER, -1]]) for (const [key, none] of Object.entries(limits)) {
    const change = ((now[key] ?? none) - (old[key] ?? none)) * sign; // positive means narrower, NaN means both are unlimited
    if (request ? change > 0 : change < 0) add("range", at, `${key} changed from ${old[key]} to ${now[key]}`);
  }
  for (const key of LIMITS) if (!same(old[key], now[key]) && (request ? key in now : key in old)) add("other", at, `${key} changed`);
  unjudged(old, now, HANDLED, at, add);

  const [a, b] = [old.properties || {}, now.properties || {}];
  const [had, has] = [old.required || [], now.required || []];
  for (const name of Object.keys(a)) {
    if (!b[name]) add("property", `${at} /${name}`, "field removed");
    else schema(a[name], b[name], side, `${at} /${name}`, add);
  }
  for (const name of request ? has : had)
    if (!(request ? had : has).includes(name) && (request || b[name])) add("required", `${at} /${name}`, request ? "field became required" : "field can now be missing");
  const [open, closed] = [old.additionalProperties ?? true, now.additionalProperties ?? true];
  if (typeof open === "object" && typeof closed === "object") schema(open, closed, side, `${at} /*`, add);
  else if (request ? open !== closed && closed !== true : typeof open === "object") add("other", at, "additionalProperties changed");
  if (old.items && now.items) schema(old.items, now.items, side, `${at} /[]`, add);
}

function variants(old, now, side, at, add) {
  const kinds = (s) => s.oneOf || s.anyOf || [s];
  const extra = (s) => (s.oneOf || s.anyOf ? { ...withoutText(s), oneOf: 0, anyOf: 0 } : { oneOf: 0, anyOf: 0 });
  if (!same(extra(old), extra(now))) return add("other", at, "keywords beside oneOf or anyOf changed");
  const [each, against] = side === "request" ? [kinds(old), kinds(now)] : [kinds(now), kinds(old)];
  for (const one of each) {
    const tries = against.map((other) => {
      const found = [];
      schema(...(side === "request" ? [one, other] : [other, one]), side, at, (...f) => found.push(f));
      return found;
    }).sort((x, y) => x.length - y.length);
    for (const f of tries[0]) add(...f);
  }
}

/** A breaking change needs a new major version, or a new minor version below 1.0.0. */
export function versionProblem(from, to, { breaking, changed }) {
  const parse = (v) => (/^\d+\.\d+\.\d+$/.test(v) ? v.split(".").map(Number) : null);
  const [a, b] = [parse(from), parse(to)];
  if (!a || !b) return `version must look like 1.2.3, found ${a ? to : from}`;
  const step = a.findIndex((n, i) => n !== b[i]); // 0 major, 1 minor, 2 patch, -1 equal
  if (step >= 0 && b[step] < a[step]) return `version went back from ${from} to ${to}`;
  const needed = (breaking.length ? 0 : changed ? 1 : 3) + (a[0] === 0 && (breaking.length || changed) ? 1 : 0);
  if (needed <= 2 && (step < 0 || step > needed)) return `${breaking.length ? "a breaking change" : "a contract change"} needs a higher ${["major", "minor", "patch"][needed]} version than ${from}, found ${to}`;
  return null;
}

// Serve the mock of the prototype over HTTP, so that its rules and records are written once. See README.md, "One mock".
//   node studio/mock.mjs <project> [--port 4010]
// For this computer only. One request at a time, records in memory, and X-Demo-Role is a simulation that protects nothing.
import { realpathSync } from "node:fs";
import { createServer } from "node:http";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { dataFile, loadPage, readFiles } from "./build.mjs";

const USAGE = "Usage: mock.mjs <project> [--port 4010]";
const LIMIT = 10e6; // bytes of one request

/** A server that is not listening yet. It answers with prototype.api of the project's blueprint. */
export function serve(project) {
  const { prototype } = loadPage(join(project, "blueprint/index.html"), { "data.js": dataFile(readFiles(project)) }).project(), scene = prototype?.scenes?.[prototype.first];
  if (!prototype?.api || !scene) throw new Error(`${join(project, "blueprint/views.js")} has no prototype with an api and a first scenario`);
  let db = scene.make().db;

  async function handle(request, response) {
    const answer = (status, body, type = "application/json") => { response.writeHead(status, body === undefined ? {} : { "Content-Type": type }); response.end(body === undefined ? "" : type === "application/json" ? JSON.stringify(body) : body); };
    const parts = [], { method, url: path, headers } = request, type = (headers["content-type"] || "application/json").split(";")[0];
    let size = 0;
    for await (const part of request) if ((size += part.length) <= LIMIT) parts.push(part);
    const text = Buffer.concat(parts).toString();
    if (size > LIMIT) return answer(413);
    // The mock learns the type and the size of a file. Text that is not JSON arrives as it is, so the mock refuses it like any other wrong body.
    const file = type !== "application/json";
    let body = size && file ? { type, size } : undefined;
    if (size && !file) try { body = JSON.parse(text); } catch { body = text; }
    if (method === "POST" && path === "/test/reset") { if (file || !body || typeof body !== "object") return answer(400); db = body; return answer(204); }
    try {
      const said = prototype.api(db, { method, path, role: headers["x-demo-role"], key: headers["idempotency-key"], body, size });
      answer(said.status, said.body, said.type);
    } catch (e) { console.error(`${method} ${path}: ${e.stack}`); answer(500); }
  }
  return createServer((request, response) => { handle(request, response).catch(() => response.destroy()); }); // the client gave up halfway
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  const args = process.argv.slice(2), at = args.indexOf("--port"), [, port] = at < 0 ? [, "4010"] : args.splice(at, 2);
  try {
    if (args.length !== 1 || args[0].startsWith("-") || !/^\d+$/.test(port)) throw new Error(USAGE);
    const server = serve(resolve(args[0]));
    server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Port ${port} is taken, choose another with --port` : e.message); process.exitCode = 1; });
    server.listen(Number(port), "127.0.0.1", () => console.log(`Mock on http://127.0.0.1:${server.address().port} · restart it, or POST /test/reset, to start over`));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}

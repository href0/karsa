// Serve a folder and pass /api/ on to a mock or a service, so that a page and its API share one origin. See karsa/docs/CLIENT.md.
//   node karsa/tools/client/serve.mjs <folder> --api http://127.0.0.1:4010 [--port 4020]
// For development on this computer only. It listens on loopback and answers no other site.
import { createReadStream, realpathSync, statSync } from "node:fs";
import { createServer, request as plain } from "node:http";
import { request as secure } from "node:https";
import { extname, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";

const USAGE = "Usage: serve.mjs <folder> --api <http address of the mock or service> [--port 4020]";
const TYPES = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".txt": "text/plain", ".md": "text/plain", ".yaml": "text/plain" };
const HOP = ["connection", "keep-alive", "proxy-connection", "te", "trailer", "transfer-encoding", "upgrade"]; // they concern one connection, not the message

/** A server that is not listening yet. `api` is the address that replaces /api. */
export function serve(folder, api) {
  const root = realpathSync(folder), target = new URL(api), send = { "http:": plain, "https:": secure }[target.protocol];
  if (!send) throw new Error(USAGE);

  const server = createServer((req, res) => {
    const end = (status, text = "", headers = {}) => { res.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", ...headers }); res.end(text); };
    // Another site may point its own name at this address, or send a form here. Neither gets through.
    const own = ["127.0.0.1", "localhost"].map((host) => `${host}:${server.address().port}`), { host, origin } = req.headers;
    if (!own.includes(host) || (origin && !own.includes(origin.replace(/^http:\/\//, "")))) return end(403, "Only pages of this server may use it\n");
    if (/^\/api(?=[/?]|$)/.test(req.url)) return forward(req, res);
    if (!["GET", "HEAD"].includes(req.method)) return end(405, "", { Allow: "GET, HEAD" });
    let path;
    try { path = decodeURIComponent(req.url.split("?")[0]); } catch { return end(400); }
    try {
      let file = realpathSync(join(root, path));
      const inside = relative(root, file);
      if (inside.split(sep).some((part) => part.startsWith("."))) throw new Error("hidden or outside the folder");
      if (statSync(file).isDirectory()) {
        if (!path.endsWith("/")) return end(301, "", { Location: `${encodeURI(path.replace(/^\/+/, "/"))}/` });
        file = join(file, "index.html");
      }
      const { size } = statSync(file), type = TYPES[extname(file)] || "application/octet-stream";
      res.writeHead(200, { "Content-Type": /^text|json/.test(type) ? `${type}; charset=utf-8` : type, "Content-Length": size, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
      if (req.method === "HEAD") return res.end();
      createReadStream(file).on("error", () => res.destroy()).pipe(res);
    } catch { end(404, "Not found\n"); }
  });

  /** Pass a request on unchanged. If the page gives up waiting, the server behind still finishes its work. */
  function forward(req, res) {
    const headers = Object.fromEntries(Object.entries(req.headers).filter(([name]) => !HOP.includes(name) && name !== "host" && name !== "origin" && name !== "referer"));
    const out = send({ protocol: target.protocol, hostname: target.hostname.replace(/^\[|\]$/g, ""), port: target.port, path: target.pathname.replace(/\/$/, "") + (req.url.slice(4).replace(/^(?!\/)/, "/")), method: req.method, headers }, (answer) => {
      res.writeHead(answer.statusCode, Object.fromEntries(Object.entries(answer.headers).filter(([name]) => !HOP.includes(name))));
      answer.on("error", () => res.destroy()).pipe(res);
    });
    // 502 has no place in a contract, so a client treats it as no answer.
    out.on("error", () => (res.headersSent ? res.destroy() : (res.writeHead(502), res.end())));
    req.pipe(out);
  }
  return server;
}

function main(args) {
  const options = { port: "4020" }, folders = [];
  while (args.length) {
    const a = args.shift();
    if (["--api", "--port"].includes(a) && args.length) options[a.slice(2)] = args.shift();
    else if (a.startsWith("-")) throw new Error(USAGE);
    else folders.push(a);
  }
  if (folders.length !== 1 || !/^https?:\/\//.test(options.api || "") || !/^\d+$/.test(options.port)) throw new Error(USAGE);
  const server = serve(folders[0], options.api);
  server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Port ${options.port} is taken, choose another with --port` : e.message); process.exitCode = 1; });
  server.listen(Number(options.port), "127.0.0.1", () => console.log(`${folders[0]} on http://127.0.0.1:${server.address().port}/ · /api/ goes to ${options.api}`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href)
  try { main(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exitCode = 1; }

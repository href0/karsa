/* Semua tes paket QA dengan satu perintah: node tests/check.mjs
   Tiruan selalu dijalankan. Service ikut kalau api/server.py ada. Hanya data buatan, di folder sementara. */
import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32 } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), TEMP = mkdtempSync(join(tmpdir(), "kos-qa-")), running = [];
const fixtures = JSON.parse(readFileSync(join(ROOT, "spec/fixtures.json"), "utf8"));
let failed = 0;
const say = (ok, text) => { if (!ok) failed++; console.log(`${ok ? "lulus" : "GAGAL"} · ${text}`); };

const run = (args) => new Promise((done) => {
  const child = spawn(process.execPath, args, { cwd: ROOT }); let out = "";
  for (const s of [child.stdout, child.stderr]) s.on("data", (d) => { out += d; });
  child.once("close", (code) => done({ code, out: out.trim() }));
});
const freePort = () => new Promise((done) => { const s = createServer().listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => done(port)); }); });

async function start(args) {
  const port = await freePort(), url = `http://127.0.0.1:${port}`;
  const child = spawn("python3", args.map((a) => a.replace("{port}", port)), { cwd: ROOT, stdio: "ignore" });
  running.push(child);
  for (let i = 0; i < 200; i++) { try { await fetch(`${url}/reports`); return url; } catch { await new Promise((r) => setTimeout(r, 50)); } }
  throw new Error(`${args[0]} tidak menjawab`);
}

/** PNG yang sah dengan ukuran tepat: potongan tambahan sebelum IEND. */
function png(size) {
  const base = Buffer.from(fixtures.photo.data, "base64"), end = base.length - 12, chunk = Buffer.alloc(size - base.length);
  chunk.writeUInt32BE(chunk.length - 12); chunk.write("kosB", 4);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, chunk.length - 4)), chunk.length - 4);
  return Buffer.concat([base.subarray(0, end), chunk, base.subarray(end)]);
}

async function limits(name, url) {
  const post = async (path, who, body) => { const r = await fetch(url + path, { method: "POST", headers: { "Content-Type": "application/json", "X-Demo-User": who }, body }); return { status: r.status, body: r.status === 204 ? null : await r.json() }; };
  const seed = (reports) => post("/test/reset", "sari", JSON.stringify({ now: fixtures.now, reports }));
  const report = (photo) => JSON.stringify({ ...fixtures.new_report, photo: { media_type: "image/png", data: photo.toString("base64") } });
  const small = Buffer.from(fixtures.photo.data, "base64"), pad = (n) => { const t = report(small); return t + " ".repeat(n - t.length); };
  for (const [text, body, wanted] of [["foto 1.000.000 byte", report(png(1000000)), 201], ["foto 1.000.001 byte", report(png(1000001)), 413], ["kiriman 1.400.000 byte", pad(1400000), 201], ["kiriman 1.400.001 byte", pad(1400001), 413]]) {
    await seed([]);
    const got = await post("/reports", "rani", body).catch((e) => ({ status: e.cause?.code || e.message }));
    say(got.status === wanted, `${name}, ${text}: ${got.status}${got.status === wanted ? "" : `, seharusnya ${wanted}`}`);
  }
  await seed(Array.from({ length: 51 }, (_, i) => ({ ...fixtures.reports.reported, id: 101 + i })));
  const list = await (await fetch(`${url}/reports`, { headers: { "X-Demo-User": "sari" } })).json();
  say(list.total === 51 && list.reports?.length === 50 && list.reports[0].id === 151, `${name}, TC-20 dengan 51 laporan: total ${list.total}, ${list.reports?.length} dikirim`);
}

const cases = async (url) => { const { code, out } = await run(["../../tools/provider/provider.mjs", "spec", "--url", url]); return { ok: code === 0, code, out, ids: [...out.matchAll(/^(TC-\d+) failed/gm)].map((m) => m[1]) }; };

/** Setiap kerusakan mengganti tepat satu tempat di salinan tiruan. */
const BROKEN = [
  ["menutup sebelum pemilik menolak", ' and report["approval"] == "REJECTED"', ""],
  ["tanpa pemeriksaan version", 'if body["version"] != report["version"]:', "if False:"],
  ["batas digeser satu rupiah", 'body["estimate"] > LIMIT', 'body["estimate"] > LIMIT + 1'],
  ["pemilik rumah kos lain boleh menyetujui", "report = self.find(person, number)\n        if body", 'report = self.reports[number] if action == "decision" else self.find(person, number)\n        if body'],
];
async function broken([name, from, to], i) {
  const dir = join(TEMP, `rusak-${i}`), file = join(dir, "mock.py");
  cpSync(join(ROOT, "spec"), dir, { recursive: true });
  const source = readFileSync(file, "utf8");
  if (source.split(from).length !== 2) throw new Error(`tidak bisa merusak: ${name}`);
  writeFileSync(file, source.replace(from, to));
  const url = await start([file, "--port", "{port}"]), found = await cases(url);
  const way = await run(["../../tools/journey/journey.mjs", "spec", "--server", "mock", "--server", `rusak=${url}`]);
  const caught = [...new Set([...way.out.matchAll(/^(TC-\d+|Skenario gabungan)/gm)].map((m) => m[1]))];
  say(found.code === 1 || way.code === 1, `tiruan rusak, ${name}: kasus ${found.ids.join(", ") || "tidak melihatnya"}; perjalanan ${way.code === 1 ? caught.join(", ") || "melihatnya" : "tidak melihatnya"}`);
  if (process.argv.includes("--show")) console.log(way.out);
}

try {
  const servers = { tiruan: await start(["spec/mock.py", "--port", "{port}"]) };
  if (existsSync(join(ROOT, "api/server.py"))) servers.service = await start(["api/server.py", "--port", "{port}", "--db", join(TEMP, "service.db"), "--test"]);
  else console.log("dilewati · service: api/server.py belum ada");
  await Promise.all([
    ...Object.entries(servers).map(async ([name, url]) => { const r = await cases(url); say(r.ok, `${name}, kasus: ${r.out}`); await limits(name, url); }),
    run(["../../tools/journey/journey.mjs", "spec"]).then(({ code, out }) => say(code === 0, `perjalanan: ${out}`)),
    ...BROKEN.map(broken),
  ]);
} finally {
  for (const child of running) child.kill();
  rmSync(TEMP, { recursive: true, force: true });
}
process.exitCode = failed ? 1 : 0;

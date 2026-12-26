// One worker owns both ends of the connection. Even a synchronous loop in
// prototype.api can be stopped without leaving a child process behind.
import { once } from "node:events";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { Worker, parentPort, workerData } from "node:worker_threads";
import { HOME } from "./source.mjs";
import { plain as words } from "./text.mjs";

async function verify(root) {
  const dir = join(root, "spec");
  const { reader } = await import("../tools/contract/read.mjs");
  const { resolve } = await import("../tools/contract/compare.mjs");
  const { readCases, readContract, run } = await import("../tools/provider/provider.mjs");
  const { compiler, load } = await reader();
  const spec = readCases(dir, readContract(resolve(load(join(dir, "openapi.yaml"))), compiler));
  if (!spec.cases.length) throw new Error(words.noCases);
  // The provider concatenates paths to the base. Never allow an authority suffix.
  if (spec.reset !== "/test/reset" || [...Object.values(spec.read), ...spec.cases.flatMap(c => c.steps.flatMap(s => s.requests))].some(r => !r.path.startsWith("/")))
    throw new Error(words.localPaths);

  parentPort.postMessage({ starting: true });
  const { serve } = await import("../studio/mock.mjs");
  const server = serve(root);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    parentPort.postMessage({ url });
    const cases = await run(url, spec);
    return { count: cases.length, failures: cases.filter(c => !c.ok).map(({ id, step, message }) => ({ id, step, message })) };
  } finally {
    server.close();
    server.closeAllConnections();
  }
}

if (workerData?.fullCheck) parentPort.postMessage(await verify(workerData.fullCheck));

export async function full(root, code) {
  console.log(words.structure(code));
  const skip = reason => { console.log(words.skip(reason)); return code || 3; };
  if (code) return skip(words.fixStructure);
  for (const file of ["blueprint/index.html", "spec/openapi.yaml", "spec/provider-cases.json", HOME + "/cli/full.mjs"]) {
    if (!existsSync(join(root, file))) return skip(words.missingFull(file));
  }

  let stage = "cases", worker, timer, interrupt, result;
  try {
    worker = new Worker(join(root, HOME, "cli/full.mjs"), {
      workerData: { fullCheck: root }, env: { ...process.env, NO_PROXY: "*", no_proxy: "*", NODE_USE_ENV_PROXY: "0" },
    });
    result = await new Promise((done, reject) => {
      interrupt = signal => reject(new Error(words.interrupted(signal)));
      process.once("SIGINT", interrupt);
      process.once("SIGTERM", interrupt);
      timer = setTimeout(() => reject(new Error(words.timeout)), 30000);
      worker.once("error", reject);
      worker.once("exit", () => reject(new Error(words.stopped)));
      worker.on("message", data => {
        if (data.starting) stage = "mock";
        else if (data.url) { stage = "provider"; console.log(words.listening(data.url)); }
        else done(data);
      });
    });
  } catch (error) {
    console.log(words.fullError(stage, error.message));
    return 3;
  } finally {
    clearTimeout(timer);
    if (worker) await worker.terminate();
    if (interrupt) {
      process.off("SIGINT", interrupt);
      process.off("SIGTERM", interrupt);
    }
  }
  console.log(words.behavior(result));
  return result.failures.length ? 3 : 0;
}

// Run one server for journey.mjs and stop it as soon as the runner is gone, however it ended.
//   node hold.mjs <command> [argument]...
// The runner holds the other end of standard input. The system closes it when the runner ends, also after a crash or a kill
// that leaves the runner no time to tidy up. So no way out of the runner has to remember its servers.
import { spawn } from "node:child_process";

const PATIENCE = 5000, group = process.platform !== "win32";
const [command, ...args] = process.argv.slice(2);
// In a group of its own the server gets no signal from the terminal, only the one below, and has time to tidy up.
const server = spawn(command, args, { stdio: ["ignore", "ignore", "inherit"], detached: group, windowsHide: true });

const tell = (signal) => { try { if (group) process.kill(-server.pid, signal); else server.kill(signal); } catch { /* it has ended */ } };
let asked = false;
const stop = () => {
  if (asked || !server.pid) return;
  asked = true;
  tell("SIGTERM");
  setTimeout(() => tell("SIGKILL"), PATIENCE).unref();
};
process.stdin.on("end", stop).on("error", stop).resume();
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, stop);
process.stderr.on("error", () => {}); // the runner may be gone
server.once("error", (e) => { console.error(e.message); process.exit(1); });
// A start command may be a shell around the real program, so the whole group has to be gone.
server.once("exit", async (code) => {
  const alive = () => { try { process.kill(-server.pid, 0); return true; } catch { return false; } };
  if (group && alive()) {
    tell("SIGTERM");
    for (const last = Date.now() + PATIENCE; alive() && Date.now() < last;) await new Promise((done) => setTimeout(done, 20));
    tell("SIGKILL");
  }
  process.exit(code ?? 1);
});

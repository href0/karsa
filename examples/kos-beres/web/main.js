// Menghubungkan app.js dengan halaman: menggambar, fokus, dan kejadian.
import { createApp } from "./app.js";
import { shrink } from "./photo.js";

const root = document.querySelector("#app"), status = document.querySelector("#say");
const key = (node) => (node?.dataset?.in ? `[data-in="${node.dataset.in}"]` : node?.dataset?.act ? `[data-act="${node.dataset.act}"]` : "");

/** focus: "msg" atau "title" memindahkan fokus. Tanpa itu fokus dan kursor tetap di tempatnya. */
function show(html, focus) {
  const old = document.activeElement, where = root.contains(old) ? key(old) : "", from = old?.selectionStart, to = old?.selectionEnd;
  root.innerHTML = html;
  const next = focus ? root.querySelector(`[data-focus="${focus}"]`) : where && root.querySelector(where);
  if (!next) return;
  next.focus();
  if (!focus && typeof from === "number") next.setSelectionRange?.(from, to);
}
function main({ text, off }) {
  const node = root.querySelector("[data-main]");
  if (node) { node.textContent = text; node.disabled = off; }
}

const app = createApp({
  show, main, shrink,
  say: (text) => { status.textContent = text; },
  who: sessionStorage.getItem("who"), // per tab, supaya dua orang bisa dibuka berdampingan
  remember: (who) => sessionStorage.setItem("who", who),
  options: { baseUrl: "/api" },
});
root.addEventListener("click", (e) => { const node = e.target.closest("[data-act]"); if (node && !node.disabled) app.act(node.dataset.act); });
root.addEventListener("input", (e) => { if (e.target.dataset.in && e.target.type !== "file") app.input(e.target.dataset.in, e.target.value); });
root.addEventListener("change", (e) => { if (e.target.type === "file" && e.target.files[0]) app.photo(e.target.files[0]); });
app.start();

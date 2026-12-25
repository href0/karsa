// Tulis web/tokens.css dari spec/tokens.json. node web/tokens.mjs, atau dengan --check untuk memeriksa saja.
import { readFileSync, writeFileSync } from "node:fs";

const { color, dimension } = JSON.parse(readFileSync(new URL("../spec/tokens.json", import.meta.url), "utf8"));
const name = (key) => `--${key.replaceAll(".", "-")}`;
const lines = (mode) => Object.entries(color).map(([key, value]) => `  ${name(key)}: ${value[mode]};`).join("\n");
const sizes = Object.entries(dimension).map(([key, { value, unit }]) => `  ${name(key)}: ${value}${unit};`).join("\n");
const css = `/* Dibuat oleh web/tokens.mjs dari spec/tokens.json. Jangan diubah di sini. */
:root {
  color-scheme: light dark;
${sizes}
${lines("light")}
}
@media (prefers-color-scheme: dark) { :root {
${lines("dark")}
} }
`;
const file = new URL("tokens.css", import.meta.url);
if (!process.argv.includes("--check")) writeFileSync(file, css);
else if (readFileSync(file, "utf8") !== css) { console.error("web/tokens.css tidak sama dengan spec/tokens.json"); process.exitCode = 1; }

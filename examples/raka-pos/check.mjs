// Generate and verify the Raka theme: node examples/raka-pos/check.mjs [--write]
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { build } from "../../studio/build.mjs";

const here = (path) => new URL(path, import.meta.url);
const read = (path) => { try { return readFileSync(here(path), "utf8"); } catch { return ""; } };
const T = JSON.parse(read("tokens.json"));
const problems = [];
const expect = (ok, text) => ok || problems.push(text);

const colors = { ...T.color, ...T.studio };
const themes = ["light", "dark"];
const cssName = (role) => "--" + role.replace(/\./g, "-");
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// Source rules
expect(themes.includes(T.defaultTheme), "defaultTheme must be light or dark");
for (const [role, value] of Object.entries(colors)) {
  for (const theme of themes) expect(/^#([0-9A-F]{6}|[0-9A-F]{8})$/.test(value[theme]), `${role} has no valid ${theme} color`);
  expect(value.use, `${role} has no described use`);
  expect(role.startsWith("studio.") === role in T.studio, `${role} is in the wrong group`);
}
for (const [group, roles] of [["font", T.font.size], ["space", T.space.role], ["radius", T.radius.role]])
  for (const [role, px] of Object.entries(roles)) expect(T[group].scalePx.includes(px), `${group}.${role} is off the ${group} scale`);
if (problems.length) finish();

const pairs = T.contrast.flatMap(([fg, bgs, min]) => bgs.map((bg) => {
  const ratios = themes.map((theme) => contrast(colors[fg][theme], colors[bg][theme]));
  ratios.forEach((ratio, i) => expect(ratio >= min, `${fg} on ${bg} is ${ratio.toFixed(2)}:1 in ${themes[i]}, below ${min}:1`));
  return { fg, bg, min, ratios };
}));

// Generated files
const vars = (theme) => {
  const chevron = `%3Csvg xmlns='http://www.w3.org/2000/svg' width='15' height='15' viewBox='0 0 20 20'%3E%3Cpath d='m4 7 6 6 6-6' fill='none' stroke='%23${colors["text.muted"][theme].slice(1)}' stroke-width='2'/%3E%3C/svg%3E`;
  return [`color-scheme: ${theme};`, ...Object.entries(colors).map(([role, v]) => `${cssName(role)}: ${v[theme]};`), `--select-chevron: url("data:image/svg+xml,${chevron}");`];
};
const fixed = [
  `--font-family: "${T.font.family}", ${T.font.fallback};`,
  ...Object.entries(T.font.size).map(([k, v]) => `--type-${k}: ${v}px;`),
  ...Object.entries(T.font.weight).map(([k, v]) => `--weight-${k}: ${v};`),
  ...Object.entries(T.space.role).map(([k, v]) => `--space-${k}: ${v}px;`),
  ...Object.entries(T.radius.role).map(([k, v]) => `--radius-${k}: ${v}px;`),
  `--focus-width: ${T.focus.widthPx}px;`,
  `--focus-offset: ${T.focus.offsetPx}px;`,
];
const block = (selector, lines) => `${selector} {\n${lines.map((l) => "  " + l).join("\n")}\n}\n`;
const note = "Generated from tokens.json by check.mjs --write. Do not edit.";
const other = themes.find((t) => t !== T.defaultTheme);
const fmt = (n) => (Math.floor(n * 100) / 100).toFixed(2);
const files = {
  "studio/tokens.css": `/* ${note} */\n` + block(":root", [...fixed, ...vars(T.defaultTheme)]) + block(`:root[data-theme="${other}"]`, vars(other)),
  "studio/tokens.js": `// ${note}\nconst TOKENS = ${JSON.stringify({ defaultTheme: T.defaultTheme, colors, pairs: pairs.map((p) => ({ ...p, ratios: p.ratios.map(fmt) })), font: T.font, space: T.space, radius: T.radius, focus: T.focus }, null, 2)};\n`,
  "TOKENS.md": `# Raka tokens\n\n${note} Edit [tokens.json](tokens.json) and see [the design](DESIGN.md) for how to use it.\n\n## Colors\n\n| Role | Light | Dark | Use |\n|---|---|---|---|\n${Object.entries(colors).map(([role, v]) => `| ${role} | ${v.light} | ${v.dark} | ${v.use} |`).join("\n")}\n\n## Contrast\n\nWCAG ratios computed from the values above, rounded down. Text needs 4.5:1. Control outlines and focus rings need 3:1.\n\n| Foreground | Background | Needs | Light | Dark |\n|---|---|---|---|---|\n${pairs.map((p) => `| ${p.fg} | ${p.bg} | ${p.min}:1 | ${fmt(p.ratios[0])}:1 | ${fmt(p.ratios[1])}:1 |`).join("\n")}\n\n## Type, spacing, shape and focus\n\n| Role | Value |\n|---|---|\n${[...Object.entries(T.font.size).map(([k, v]) => `| type.${k} | ${v} px |`), ...Object.entries(T.font.weight).map(([k, v]) => `| weight.${k} | ${v} |`), ...Object.entries(T.space.role).map(([k, v]) => `| space.${k} | ${v} px |`), ...Object.entries(T.radius.role).map(([k, v]) => `| radius.${k} | ${v} px |`), `| focus.width | ${T.focus.widthPx} px |`, `| focus.offset | ${T.focus.offsetPx} px |`].join("\n")}\n`,
};
for (const [name, text] of Object.entries(files)) {
  if (process.argv.includes("--write")) writeFileSync(here(name), text);
  expect(read(name) === text, `${name} is out of date, run with --write`);
}

// The studio may use roles only. Product illustrations in products and art() keep their own colors.
const page = read("studio/index.html").replace(/const products = \[.*?const names = \[/s, "");
const css = page.match(/<style>(.*?)<\/style>/s)[1].replace(/@font-face \{.*?\}/s, "");
const literal = page.match(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?=[;"' ,)])|(?<=: ?)(?:white|black)\b/gi) || [];
expect(!literal.length, `studio has literal colors: ${[...new Set(literal)].join(", ")}`);
for (const [, name, value] of css.matchAll(/(font-family|font-size|font-weight|border-radius|gap|outline|outline-offset): ([^;]+);/g))
  expect(/^(var\(|calc\(|inherit$|0$|50%$)/.test(value), `studio CSS sets ${name}: ${value} without a role`);
const defined = new Set([...files["studio/tokens.css"].matchAll(/(--[\w-]+):/g)].map((m) => m[1]));
const used = new Set([...page.matchAll(/var\((--[a-z-]*[a-z])\)/g)].map((m) => m[1]));
for (const name of used) expect(defined.has(name) || name.startsWith("--badge-"), `studio uses undefined ${name}`);
for (const name of defined) expect(used.has(name) || name.startsWith("--status-"), `${name} is defined and never used`);
// Product accents must not reach the review tool.
for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
  if (/(^|[\s,])(header|nav|#pick|#space|#ring|#note|\.caption|\.dock|\.logo|\.violet)\b/.test(selector))
    expect(!/var\(--(action|selected)-/.test(body), `studio rule ${selector.trim()} uses a product accent`);
// All artboards share one document, so a repeated ID would point a preview at the live screen.
const ids = [...page.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]);
for (const id of new Set(ids)) expect(ids.filter((other) => other === id).length === 1, `studio writes id ${id} in more than one place`);

// The blueprint page shows the specification files as they are now.
for (const text of build(fileURLToPath(here(".")), { check: !process.argv.includes("--write") }).open) problems.push(text);

finish();
function finish() {
  if (problems.length) { console.error("Raka check failed\n- " + problems.join("\n- ")); process.exit(1); }
  console.log(`Raka: ${Object.keys(colors).length} color roles in 2 themes, ${pairs.length} contrast pairs and ${Object.keys(files).length} generated files verified`);
}

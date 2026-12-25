/* What the gallery knows about each example. scripts/check_gallery.mjs compares it with the files, so a label cannot promise more than an example holds.
   The page and the check read the same file. It is a plain script, because a browser may not read neighboring JSON files from disk. */

/* From least to most. The check works the level out of the files. */
const LEVELS = {
  study: ["Study", "One page to try. No specification and no service."],
  specification: ["Specification", "Requirements, rules, contract and tests, with a page to try. No service."],
  blueprint: ["Blueprint", "The specification on one canvas with drawn screens and a prototype. No service."],
  service: ["Tested service", "The specification with a mock over HTTP, a reference service and a typed client, for local tests only."],
};

/* folder    also the anchor on the page
   roles     [name here, name in the role matrix or table of operations if it differs]
   refused   one request that an example refuses: what someone tries, the code of the contract, and what happens next.
             A blueprint starts its prototype with it, because the card links there
   files     what the folder holds, see FILES in the check
   simulated what a visitor could take for real */
const GALLERY = [
  {
    folder: "kos-beres", name: "Kos Beres", domain: "Housing", maturity: "service", language: "Indonesian",
    text: "Tenants of boarding houses report damage with a photo, and only they say that it is fixed. Agents made it from a short brief with Karsa, and it is kept as it came out.",
    roles: [["Tenant", "Penghuni"], ["Manager", "Pengelola"], ["Owner", "Pemilik"], ["Technician", "Teknisi"]],
    shows: ["Approval above a limit", "Two people decide at once", "Lost answer", "Permissions", "A breaking change"],
    refused: { tries: "Wati approves a cost that Sari has just raised", code: "STALE_VERSION", next: "Wati sees the new amount and decides again" },
    files: ["Requirements", "Rules", "Architecture", "Design", "Contract", "Tests", "Trace table", "Handoff", "Canvas", "Prototype", "HTTP mock", "Reference service", "Typed client"],
    entry: "blueprint/index.html",
    reset: "Press Ulangi skenario beside the prototype, or reload the page.",
    simulated: ["All decisions of the product are assumptions, nobody owns it", "Four phones on one page, without a sign-in", "The page handles one request at a time and calls no server", "The mock and the service run on your computer and accept invented people"],
  },
  {
    folder: "lereng", name: "Lereng", domain: "Rental", maturity: "blueprint", language: "Indonesian",
    text: "A shop rents tents and gear for the mountains. A customer books on a phone, the counter hands over, takes back and settles the deposit.",
    roles: [["Customer", "Penyewa"], ["Clerk", "Petugas"], ["Owner", "Pemilik"]],
    shows: ["Two people want the last item", "Lost answer", "Approval above a limit", "Deposit", "Money and goods apart"],
    refused: { tries: "Laras books the last tent after the counter gave it away", code: "UNIT_UNAVAILABLE", next: "The phone offers other dates" },
    files: ["Requirements", "Rules", "Design", "Contract", "Tests", "Trace table", "Handoff", "Canvas", "Prototype"],
    entry: "studio/index.html", image: ["preview.jpg", "Lereng studio with two counter screens on a canvas and an inspector on the right"],
    reset: "Press Ulangi skenario beside the prototype, or reload the page.",
    simulated: ["Roles are chosen in a side panel, without a sign-in", "One mock in the page handles one request at a time", "The business day moves only when you move it", "No payment, no message and no booking leaves the page"],
  },
  {
    folder: "expenses", name: "Team expenses", domain: "Workplace", maturity: "blueprint", language: "English",
    text: "A manager approves or rejects what colleagues paid for the team. Nobody decides their own claim, also not a manager.",
    roles: [["Member"], ["Manager"]],
    shows: ["Self-approval", "Rejection with a reason", "Lost answer", "Two people decide at once"],
    refused: { tries: "Lia, a manager, approves Lia's own claim", code: "SELF_APPROVAL", next: "Bayu, another manager, decides it" },
    files: ["Requirements", "Rules", "Architecture", "Design", "Contract", "Tests", "Trace table", "Handoff", "Canvas", "Prototype"],
    entry: "blueprint/index.html",
    reset: "Press Restart scenario beside the prototype, or reload the page.",
    simulated: ["People and roles are chosen in a side panel, without a sign-in", "One mock in the page handles one request at a time, so “at once” is a chosen order", "The clock moves on by a minute with every decision", "Nothing is paid out"],
  },
  {
    folder: "rantang", name: "Rantang", domain: "Workplace", maturity: "blueprint", language: "English",
    text: "A team chooses lunch before ten o'clock. The smallest complete project, and the pattern to copy for a new one.",
    roles: [["Member"], ["Organizer"]],
    shows: ["Deadline", "Change of mind", "Lost answer"],
    refused: { tries: "Dewi changes lunch one minute too late", code: "DAY_CLOSED", next: "The earlier meal stays on the list" },
    files: ["Requirements", "Rules", "Design", "Contract", "Tests", "Trace table", "Handoff", "Canvas", "Prototype"],
    entry: "blueprint/index.html",
    reset: "Press Restart scenario beside the prototype, or reload the page.",
    simulated: ["A name stands in for a sign-in", "One mock in the page handles one request at a time", "The server clock moves only when you move it", "No kitchen receives the list"],
  },
  {
    folder: "clinic-booking", name: "Clinic booking", domain: "Health care", maturity: "specification", language: "English",
    text: "Visitors book a time at a clinic from two time zones. A receptionist and a manager look after the day.",
    roles: [["Visitor"], ["Receptionist"], ["Manager"]],
    shows: ["Two people want the last item", "Lost answer", "Time zones", "Late cancellation"],
    refused: { tries: "Bima asks for the last seat a moment after Ayu", code: "SLOT_FULL", next: "The nearest open times are offered" },
    files: ["Requirements", "Rules", "Architecture", "Design", "Contract", "Tests", "Trace table"],
    entry: "index.html",
    reset: "Press Reset on the page, or reload it.",
    simulated: ["Three people on one page, without a sign-in", "Requests “at once” run in the order that you choose", "No medical record exists and no field asks for one", "No clinic receives a booking"],
  },
  {
    folder: "raka-pos", name: "Raka POS", domain: "Shop", maturity: "service", language: "Indonesian",
    text: "A wholesale shop ships an order on credit and collects the money later. The cashier, the warehouse and the owner share one order.",
    roles: [["Cashier"], ["Warehouse"], ["Owner"]],
    shows: ["Sale on credit", "Money and goods apart", "Permissions"],
    refused: { tries: "The cashier ships an order", code: "FORBIDDEN", next: "The warehouse ships it, and the debt stays open" },
    files: ["Requirements", "Rules", "Architecture", "Design", "Contract", "Tests", "Trace table", "Handoff", "Canvas", "HTTP mock", "Reference service", "Typed client"],
    entry: "studio/index.html",
    reset: "Reload the page. The mock and the service have their own reset for tests.",
    simulated: ["This page keeps its own data and calls no server", "Roles are chosen in the page, without a sign-in", "The mock and the service run on your computer and accept invented roles", "No money moves, and nothing is printed or shipped"],
  },
];

/* ----- Search and filter ----- */
const FILTERS = { domain: "Domain", role: "Role", maturity: "Level" };
const valuesOf = { domain: (x) => [x.domain], role: (x) => x.roles.map(([name]) => name), maturity: (x) => [x.maturity] };
const labelOf = (filter, value) => (filter === "maturity" ? LEVELS[value]?.[0] ?? value : value);
const choices = (filter) => { const used = new Set(GALLERY.flatMap(valuesOf[filter])); return filter === "maturity" ? Object.keys(LEVELS).filter((k) => used.has(k)) : [...used].sort(); };
/* Words of an example. What is simulated or missing stays out, so that “service” does not find an example without one. */
const wordsOf = (x) => [x.name, x.folder, x.domain, x.language, x.text, LEVELS[x.maturity][0], x.refused.tries, x.refused.code, x.refused.next, ...x.roles.map(([name]) => name), ...x.shows, ...x.files].join(" ").toLowerCase();
/* An example fits when it has every word, or the start of it, and every chosen value. */
const fits = (x, asked) => (asked.q || "").toLowerCase().split(/\s+/).filter(Boolean).every((word) => wordsOf(x).includes(word)) && Object.keys(FILTERS).every((f) => !asked[f] || valuesOf[f](x).includes(asked[f]));
const search = (asked) => GALLERY.filter((x) => fits(x, asked));
/* For an empty result of several conditions: which one to drop, and how many examples that brings back. */
const waysOut = (asked) => ["q", ...Object.keys(FILTERS)].filter((k, _, all) => asked[k] && all.some((other) => other !== k && asked[other])).map((k) => ({ drop: k, count: search({ ...asked, [k]: "" }).length })).filter((w) => w.count);
/* The address keeps the search, as #q=lost&role=Manager. Anything unknown is ignored. */
const toHash = (asked) => new URLSearchParams(Object.entries(asked).filter(([, v]) => v)).toString();
const fromHash = (hash) => { const given = new URLSearchParams(hash.replace(/^#/, "")), asked = { q: (given.get("q") || "").slice(0, 60) }; for (const f of Object.keys(FILTERS)) asked[f] = choices(f).includes(given.get(f)) ? given.get(f) : ""; return asked; };

/* ----- One card ----- */
const cardOf = (x) => `<article id="${x.folder}"${x.image ? ' class="wide"' : ""} aria-labelledby="${x.folder}-name">
  ${x.image ? `<img src="${x.folder}/${x.image[0]}" width="1440" height="900" alt="${x.image[1]}">` : ""}
  <div class="say">
  <header><h2 id="${x.folder}-name">${x.name}</h2><p class="kind">${x.domain}. Interface in ${x.language}.</p></header>
  <p>${x.text}</p>
  <dl class="moment"><div><dt>Someone tries</dt><dd>${x.refused.tries}</dd></div><div><dt>The answer</dt><dd><code>${x.refused.code}</code></dd></div><div><dt>And then</dt><dd>${x.refused.next}</dd></div></dl>
  ${x.files.includes("Prototype") ? `<p class="play"><a href="${x.folder}/${x.entry}#prototype">Play this in ${x.name}</a></p>` : ""}
  <p class="go"><a class="main" href="${x.folder}/${x.entry}">Open ${x.name}</a><a href="${x.folder}/README.md">Read about ${x.name}</a></p>
  </div>
  <dl class="facts"><div><dt>Level</dt><dd><b>${LEVELS[x.maturity][0]}.</b> ${LEVELS[x.maturity][1]}</dd></div><div><dt>Roles</dt><dd>${x.roles.map(([name]) => name).join(", ")}</dd></div><div><dt>Shows</dt><dd>${x.shows.join(", ")}</dd></div><div><dt>Holds</dt><dd>${x.files.join(", ")}</dd></div><div><dt>Start over</dt><dd>${x.reset}</dd></div>
  <div><dt>Simulated</dt><dd><ul>${x.simulated.map((s) => `<li>${s}</li>`).join("")}</ul></dd></div></dl>
</article>`;

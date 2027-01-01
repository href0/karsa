// Every sentence of the command line. main.mjs decides which one is shown, never how it reads.
// `plain` stays for scripts and for everyone who wants no persona. Another voice is another object with the same keys.
import { HOME, MANIFEST, TOOL, VERSION } from "./source.mjs";

const files = (n) => `${n} file${n === 1 ? "" : "s"}`;
const packages = `npm ci --prefix ${HOME}/tools/contract --ignore-scripts --no-bin-links`;

export const plain = {
  structure: code => code ? "FAIL Structure · see details above" : "PASS Structure",
  skip: reason => `NOT TESTED Mock and provider cases · ${reason}`,
  fixStructure: `resolve the checks above, then run node ${HOME}/cli check . --full`,
  missingFull: file => `missing ${file} · restore the file or update the toolkit with init`,
  noCases: "add at least one case to spec/provider-cases.json",
  localPaths: "use /test/reset and operation paths starting with /",
  interrupted: signal => `interrupted by ${signal}`,
  timeout: "timed out after 30 seconds",
  stopped: "worker stopped before reporting results",
  listening: url => `PASS Mock listening on ${url}`,
  fullError: (stage, why) => ({
    cases: `FAIL Provider setup · ${why}\nNOT TESTED Mock and provider cases · fix the case file or packages first`,
    mock: `FAIL Mock startup · ${why}\nNOT TESTED Provider cases · fix the prototype first`,
    provider: `FAIL Provider execution · ${why}`,
  })[stage],
  behavior: ({ count, failures }) => failures.length
    ? [`FAIL Provider cases · ${failures.length} of ${count} failed`, ...failures.map(f => `  ${f.id} step ${f.step}: ${f.message}`)].join("\n")
    : `PASS Provider cases · ${count} passed`,
  excluded: "NOT TESTED Browser, real provider and journeys · outside this check",
  usage: `${TOOL.name} ${VERSION}

  node <checkout>/cli init <project> [--dry-run] [--no-upstream] [--small]   set up ${TOOL.name} in a project folder, or update it
  node <checkout>/cli check <project>              check the setup and the form of the specification
  node ${HOME}/cli check . --full                   also run mock provider cases (trusted projects only)
                                                   the copy in a project does the same: node ${HOME}/cli/main.mjs check .
  node ${HOME}/cli/main.mjs init . --small [--dry-run]   from the project folder: make a full setup small with the project's own copy
  node <checkout>/cli remove <project> [--dry-run] take ${TOOL.name} out again and keep your own files

  --no-upstream  skip pinned upstream provisioning for nonvisual/offline setup
  --small     only the starter files of a small project, without the canvas. Later runs keep it small
  --dry-run   show planned changes without writing or downloading
  --plain     plain sentences without a persona. This is the only voice today
  --version   show the version
  --help      show this text

Exit codes
  0   in order. For check: nothing open was found. It also lists what it did not run
  1   a conflict, or a damaged setup. init has written nothing
  2   the command could not run or finish (core init may remain; visual readiness not achieved)
  3   check only: the setup is in order, the specification still has open points
  4   check only: the setup is in order and nothing open was found, but a check did not run`,

  upstreamNotReady: "Upstream local visual readiness not established; specification checks can continue independently.",
  upstreamPlan: skip => skip ? "Upstream: provisioning opted out." : "Upstream: would install or reuse the project pin and verify native paths (no download in dry-run).",
  upstreamOptOut: "Upstream: provisioning opted out; visual readiness not verified. Run init without --no-upstream before visual work.",
  upstreamIncomplete: "Core setup retained; visual readiness NOT achieved. Resolve the upstream error, then rerun init (or explicitly use --no-upstream for nonvisual work).",

  why: {
    outside: "leads outside the project through a link",
    blocked: "has a file or a broken link where a folder is needed",
    folder: "is a folder",
    link: "is not a regular file",
    shared: "is the same place as another file of the setup",
    taken: "exists already, with other content",
    edited: "was changed since the setup",
    missing: "is missing",
    yours: "belongs to the project",
    removed: "was removed by the project",
    foreign: "is not a place of the setup, whatever the manifest says",
    extra: "did not come from the setup",
    hides: "still hides the rest of the folder from Git",
    unused: "is not part of a small setup and was still as delivered",
    notSmall: "is not part of a small setup, but it was changed, so it stays",
    linked: "is not part of a small setup, but a file that stays links to it, so it stays",
  },

  stop: {
    arguments: (detail) => `${detail ? `${detail}\n` : ""}Run with --help to see the commands.`,
    node: (detail) => `${TOOL.name} needs Node 20 or later, this is ${detail}.`,
    notFolder: (path) => `${path} is not a folder.`,
    insideTool: (path) => `${path} is part of the ${TOOL.name} checkout. Choose a folder outside it.`,
    toolInTheWay: (path) => `The checkout of ${TOOL.name} is in ${path}, at the place where the setup goes. Move the checkout elsewhere.`,
    copy: (command) => `This is the copy of ${TOOL.name} inside a project. It can check, and it can make its own project small with node ${HOME}/cli/main.mjs init . --small. Run ${command === "init" ? "any other init" : command} from a checkout of ${TOOL.name}.`,
    badManifest: (path) => `${path} cannot be read as a manifest of ${TOOL.name}. Restore it from version control. Without a copy, move it away and run init again: unchanged files are recognized.`,
    newerManifest: (path) => `${path} was written by a newer version of ${TOOL.name}. Use a newer checkout.`,
    noManifest: (path) => `${TOOL.name} is not set up in ${path}. Run init first.`,
    noGit: (detail) => `This checkout of ${TOOL.name} has a Git history, but Git cannot read it. Without Git, files that you ignore, such as private notes, would be copied too. Nothing was written.\nGit answered:\n${detail.replace(/^/gm, "  ")}\nRun the command as the owner of the checkout, or use an unpacked archive of ${TOOL.name}.`,
    nothingToRemove: (path) => `${path} has no ${MANIFEST}, so nothing tells which files came from ${TOOL.name}. Choose the folder of your project. A checkout of ${TOOL.name} has no such file. Nothing was deleted.`,
    changed: (path) => `${path} changed while the command was running.`,
  },
  failed: (message) => `Could not finish: ${message}`,
  written: (n) => (n ? `${files(n)} had been written before that. Run the same command again to continue.` : "Nothing was written."),

  deleted: (n) => (n ? `${files(n)} had been deleted before that. Run the same command again to continue.` : "Nothing was deleted."),

  heading: (root, dry, removal) => `${root}${dry ? `\nDry run, nothing is ${removal ? "deleted" : "written"}` : ""}`,
  uncommitted: (paths) => `The ${TOOL.name} checkout differs from its commit. The setup uses these files as they are now, and the manifest marks its revision with -dirty:\n${paths.map((p) => `  uncommitted  ${p}`).join("\n")}\n`,
  noHistory: `This copy of ${TOOL.name} has no Git history. Every file in its folders is copied, and the manifest names no revision.\n`,
  step: (action, path, why) => `  ${action.padEnd(8)}  ${path}${why ? `  · ${why}` : ""}`,
  same: (n) => `  ${files(n)} already up to date`,
  leftover: `Files marked leftover come from an earlier version and are no longer used. Delete them when you no longer need them.`,
  conflicts: (n) => `\n${n} conflict${n === 1 ? "" : "s"}, nothing was written.\nMove or rename what is in the way, or delete a changed copy to get the original back. Then run init again.`,
  dryDone: (n) => (n ? `\n${files(n)} would be written.` : "\nNothing to do."),
  done: (n) => (n ? `\n${files(n)} written.` : "\nNothing to do."),

  next: (canvas) => `
Next, from the project folder
  1. ${canvas ? "" : `Run node ${HOME}/studio/build.mjs . and then `}${canvas ? "Open" : "open"} blueprint/index.html in a browser.
  2. Ask your agent to start with /${TOOL.prefix}-assistant in Claude Code or $${TOOL.prefix}-assistant in Codex. A short brief to /${TOOL.prefix}-invoker shows a complete mockup first.
  3. Run node ${HOME}/studio/build.mjs . after each change in spec/.
  4. Install the packages of the checks once: ${packages}
${HOME}/README.md explains the rest.`,
  small: `Small setup: spec/ gets PRD.md, DESIGN.md, TESTS.md, TRACEABILITY.md and HANDOFF.md, and there is no canvas. Copy another starter from ${HOME}/templates/ into spec/ when the project needs it.`,
  shrink: (gone, kept, dry) => [
    gone && `${files(gone)} that a small setup does not deliver ${dry ? "would be" : gone === 1 ? "was" : "were"} deleted, because nobody had changed ${gone === 1 ? "it" : "them"}. Copy a starter back from ${HOME}/templates/ when the project needs it.`,
    kept && `${files(kept)} marked keep ${kept === 1 ? "was" : "were"} changed and stay${kept === 1 ? "s" : ""}. Delete what the project no longer needs, and record a section you removed under "Omitted sections" in spec/PRD.md.`,
  ].filter(Boolean).join("\n"),
  nextSmall: `
Next, from the project folder
  1. Ask your agent to start with /${TOOL.prefix}-assistant in Claude Code or $${TOOL.prefix}-assistant in Codex. A short brief to /${TOOL.prefix}-invoker shows a complete mockup first.
  2. Run node ${HOME}/cli/main.mjs check . after each change in spec/.
${HOME}/README.md explains the rest, also which starter to copy when the project grows.`,
  hint: (file, line) => `\nYour ${file} was not changed. Add this line so that agents find ${TOOL.name}:\n  ${line}`,
  hintLine: `Read ${HOME}/README.md before changing the specification, the design, the API contract or the tests.`,

  kept: `\nFiles marked keep were changed or did not come from the setup. Look at them, then delete by hand what you do not need, such as installed packages.`,
  stay: `\nYour files stay as they are: AGENTS.md, CLAUDE.md, spec/ and blueprint/.`,
  canvasStops: `Without ${HOME}/ the canvas in blueprint/index.html no longer opens. A new setup with init brings it back.`,
  mentions: (list) => `These lines still name ${TOOL.name}. Change them yourself:\n${list.map((f) => `  ${f.path}: line${f.lines.length === 1 ? "" : "s"} ${f.lines.join(", ")}`).join("\n")}`,
  dryRemoved: (n) => `\n${files(n)} would be deleted.`,
  removed: (n) => `\n${files(n)} deleted. Start a new session of your agent, so that it forgets the skills.`,

  setup: ({ toolkit, untouched, edited, removed }, version, revision) => `Setup: version ${version}${revision ? ` from ${revision}` : ""}, ${files(toolkit)} in order. Your files: ${edited} edited, ${untouched} as delivered, ${removed} removed.`,
  damaged: (n) => `Setup: ${n} problem${n === 1 ? "" : "s"}. The specification was not checked.`,
  repairCopy: (n) => `Setup: ${n} problem${n === 1 ? "" : "s"}, nothing was written. Run init from a checkout of ${TOOL.name} to repair the setup, then make the project small.`,
  repair: `Run init again first. It restores missing files and finishes an interrupted run. If it reports a changed file, delete that file and run it once more to get the original back.`,
  checks: { prompts: "Starter prompts", canvas: "Canvas", trace: "Links between IDs", contract: "API contract", handoff: "Handoff" },
  result: { unused: `not used. The project shows its screens in mockup.html and the canvas is as delivered. Run node ${HOME}/cli/main.mjs init . --small --dry-run from the project folder to see what would go with the starters that are still as delivered`, ok: "in order", open: "open points", unfilled: "not filled in yet", absent: "not part of this project", skipped: "not run, install the packages first (below)", failed: "could not run", operations: "no HTTP API. The operations in spec/OPERATIONS.md are checked with the links" },
  install: `Install the packages once, then run check again:\n  ${packages}`,
  prompt: ({ path, count, first, line }) => `  - ${path} has ${count} left, the first is ${first} in line ${line}`,
  check: (name, result) => `${name}: ${result}`,
  fixtures: ({ unreadable, compared, answers, left = [] }, ready) => `Fixtures: ${unreadable ? "spec/fixtures.json is not valid JSON"
    : !compared && !answers ? "open points\n  - nothing compares spec/fixtures.json with the contract. Name a record that has the shape of a schema under valid in spec/contract-cases.json, with file and at, or let spec/provider-cases.json start from the records with $from"
    : [compared && `${compared} ${compared === 1 ? "entry" : "entries"} named for the contract check${ready ? "" : ", which was not run"}`, answers && "spec/provider-cases.json compares what the mock answers from them"].filter(Boolean).join(", ")}${answers || !left.length ? "" : `\n  not compared: ${left.slice(0, 8).join(", ")}${left.length > 8 ? ` and ${left.length - 8} more` : ""}`}`,
  gap: ({ what, name, column }) => `  - spec/HANDOFF.md ${{ label: `has no "${name}:" with an answer`, cell: `has no "${column}" for ${name}`, tasks: `has no heading with a list of tasks for ${name}`, none: `has a lane without a name${name ? ` (${name})` : ""}. No lanes? Delete the Lanes section, the lane sections and Integration, and record them under "Omitted sections" in spec/PRD.md` }[what]}`,
  exampleLanes: (names) => `  work packages: none of the project's own yet. ${names.join(", ")} are the starter's examples. One person who does everything in order needs none: delete Lanes, the lane sections and Integration, and record them under "Omitted sections" in spec/PRD.md`,
  lanes: (names) => `  ${names.length ? `work packages: ${names.join(", ")}` : "no work packages. That is fine while nobody else starts from it"}`,
  allGood: "\nThe setup is in order, and these checks found nothing open in the specification.",
  starterContract: (adrs, code) => `  - spec/openapi.yaml still holds starter prompts, while spec/ARCHITECTURE.md has ${adrs.join(", ")}. Write the operations that the code ${code.length ? "serves" : "is to serve"} into spec/openapi.yaml and spec/contract-cases.json, following ${TOOL.prefix}-contract. Without an HTTP API, copy ${HOME}/templates/OPERATIONS.md to spec/OPERATIONS.md and list the operations there, then delete spec/openapi.yaml, spec/contract-cases.json and spec/fixtures.json and record them under "Omitted sections" in spec/PRD.md`,
  // stage: "built" once an ADR and code of the project's own exist, "decided" with an ADR and no code yet.
  stillOpen: (prompts, skipped, stage) => `\nThe setup is in order. The specification still has the open points above.${prompts ? " That is normal as long as starter prompts are left." : stage === "built" ? " The architecture is decided and the project has code, so the starter API contract is a gap of the built project, not an early stage." : stage === "decided" ? " The architecture is decided and nothing is built yet, so the API contract comes next, with the first code that serves it." : ""}${skipped.length ? ` ${skipped.join(" and ")} did not run as well.` : ""}`,
  notRunOnly: (skipped) => `\nThe setup is in order, and the checks that ran found nothing open. ${skipped.join(" and ")} did not run, so nothing is known about ${skipped.length === 1 ? "it" : "them"} yet.`,
  notRun: (names) => `Not run or not looked at:
${names.map((name) => `${{ cases: `  - spec/provider-cases.json: node ${HOME}/tools/provider/provider.mjs spec --url <address of the mock or service>`, journeys: `  - spec/journeys.json: node ${HOME}/tools/journey/journey.mjs spec` }[name]}\n`).join("")}  - the canvas in a browser, a mock, a generated client, your own code and its tests, and whether the words are right`,
  noSpec: "There is no spec folder, so there is nothing more to check.",
  mockup: ({ approved, code }) => `Mockup approval: ${approved ? "recorded in spec/DESIGN.md" : `open points\n  - the project has code (${code.join(", ")}), and spec/DESIGN.md has no "Mockup approved:" line that starts with a date. Show the owner the complete mockup and write their approval, or their choice to build without it, under Review`}`,
};

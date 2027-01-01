# Decision log

The original architectural decisions are recorded in [architecture](ARCHITECTURE.md).

## ADR-004 · Design reference and distribution

Use UI UX Pro Max as the design reference and its versioned official npm CLI as the distribution channel. A Git submodule was considered. The CLI provides the actual agent templates and packaged data while a lock allows independent reproduction. GitHub main and npm latest may differ. Historically required freshness before design work; [ADR-024](#adr-024--default-pinned-upstream-provisioning-and-visual-readiness) supersedes that clause with local readiness and independent freshness.

## ADR-005 · Two clients, one copy

Support Codex and Claude Code through the existing shared skills directory. Stage both templates separately so incompatible changes fail visibly. Keep the normalized design skill and its license locally. Exclude unrelated companion skills. Never commit a second writable copy of the rules.

## ADR-006 · Attribution and licensing

Keep the upstream MIT notice and asset-specific licenses distinct. Third-party files keep their own terms.

On 25 December 2026 the owner chose the [MIT license](../LICENSE) for Karsa's original work and [MIT-0](../templates/LICENSE) for `templates/`, under [issue #22](https://github.com/href0/karsa/issues/22). Templates are made to be copied into other projects, so they carry no notice duty. Apache-2.0, MPL-2.0, AGPL-3.0, MIT for everything and no license were considered. See the [coverage table](LICENSING.md).

## ADR-007 · Lereng is the target reference

The owner approved the [Lereng blueprint](../examples/lereng/README.md) on 25 December 2026 as the intended result of the 1.0 plan and a likely public showcase. It was built by hand from the skills and proves no generator. Raka POS stays the tested 0.1 reference. A plan item is still delivered only when its own acceptance criteria pass on main.

## ADR-008 · A prototype may run the contract mock in the page

ADR-002 separates the Raka studio from its HTTP mock, so both can drift. In Lereng the screens, prototype, contract examples and tests share one in-page mock. A rule change becomes visible everywhere and the page still works offline. HTTP behavior, concurrent requests and real authorization stay untested. Reconsider when [#12](https://github.com/href0/karsa/issues/12) offers an adapter that can point the same screens at an HTTP mock or a provider. ADR-002 continues to apply to Raka.

## ADR-009 · Agent roles come from Dota 2 lore

The owner stated on 25 December 2026 that Karsa takes its philosophy from the world of Dota 2 and builds agent roles from its lore, and that this concept stays. It is a product decision and does not depend on a trial score. A trial can show that a role needs revision. Its result alone does not remove a role. Removal needs an explicit decision by the owner.

**Heroes are the entry points (historical default, superseded only as front door by [ADR-023](#adr-023--one-main-assistant-with-selective-role-profiles)).** Later that day the owner chose the heroes as the front door, with the functional skills behind them. [Oracle](../skills/karsa-oracle/SKILL.md) covers discovery and product work. [Invoker](../skills/karsa-invoker/SKILL.md) covers the design system and the component gallery. The hero picks a procedure. The functional skill holds the steps and still works when called by name. Work without a hero skill starts at its functional skill.

**Alternative considered.** The four functional skills could have been merged into the two heroes. That would load two procedures for every request and discard the wording that the v4 test had just measured.

**What the evidence says.** [#33](https://github.com/href0/karsa/pull/33) had removed both roles after the [v4 test](trials/v4/RESULTS.md) found no visible gain over the revised functional skills. They were restored after the owner clarified the concept. The finding still stands and covers hosted Claude Code only. The [v3 protocol](trials/v3/PROTOCOL.md) asked for a Keep result in two clients before a role becomes the default. No role has reached that. The trials also measured the earlier role text, before it carried its story and became an entry point, and whether a client picks the hero by itself is untested. The heroes are the entry points because they are the product's concept, not because they score better.

**Still open.** The other eight names in the [ownership map](SPECIALISTS.md) have no skill. Karsa remains the working name. Karsa claims no affiliation with Valve. How hero names may appear in released skills is an open question in the [licensing inventory](LICENSING.md#names-that-belong-to-others).

## ADR-010 · Contracts are checked with pinned npm packages

The owner chose on 25 December 2026 that the contract check uses existing validators and is a required part of `scripts/check.py`. An optional check could be skipped unnoticed. A parser and validator written here would need no installation, but Karsa would have to maintain them and prove them right. The cost is one `npm ci` per clone, nine packages of about 5 MB in an ignored folder. The packages and their purpose are Ajv with its draft-04 and format add-ons for JSON Schema, yaml for reading the files, and @apidevtools/openapi-schemas for the official OpenAPI 3.0 schema. The lock pins every version and hash.

The comparison of two versions is Karsa code, because its rules are a project policy. See [the contract rules](CONTRACTS.md). Reconsider when a project needs OpenAPI 3.1.

**Amended in [#141](https://github.com/href0/karsa/issues/141).** The fourth trial on `5180c0f` (2027-01-01) ran without a network. `check` reported the contract and the links as not run, and the agent copied a contract with a key given twice to `openapi.accepted.yaml`. The browser build of the pinned yaml 2.9.1 (ISC, 73 files, about 0.5 MB) is now stored in `tools/contract/vendor/yaml` and copied into projects, so every tool reads YAML with the same code, and the trace check runs offline. Validation against the OpenAPI schema still needs the packages, and `scripts/check.py` still requires them. The pin of yaml stays in the lock as the source that the tests compare the stored files with, byte for byte. A YAML reader of our own, like the studio's, was left out, because it refuses much of what the YAML specification allows, and a bundle made with a build tool, because nobody could compare it with the package. [Contract](../skills/karsa-contract/SKILL.md) copies to `openapi.accepted.yaml` only after the contract check passed, and [handoff](../skills/karsa-handoff/SKILL.md) and [the assistant](../skills/karsa-assistant/SKILL.md) name a check that did not run in the reply.

## ADR-011 · One shared studio, copied whole and filled from specification files

Lereng proved the canvas. Raka showed the cost of a studio per product, because each fix had to be made again. The canvas, inspector, impact view, token editor and prototype stage now live in [`studio/`](../studio/README.md), split out of Lereng. This is part of [#27](https://github.com/href0/karsa/issues/27), and the prototype stage serves [#25](https://github.com/href0/karsa/issues/25).

| Choice | Reason | Alternative left out |
|---|---|---|
| The specification files are the source. A build step copies their text into `blueprint/data.js` | Projects already write these files from `templates/`. A second data format would drift. A browser may not read neighboring files from disk, so the text has to be in a script | A separate JSON format. Reading files over HTTP, which needs a server |
| Drawn screens, components and the mock live in `blueprint/views.js` | They cannot be derived from Markdown. Without a drawing, a board still shows what the files say | Generating screens from the design table |
| The folder is copied whole into a project and never edited there | The future CLI can replace it and compare versions. It carries its own license and notices | An npm package, which would need publication and an install |
| Classic scripts and a small reader for the YAML that OpenAPI files use | The page opens from disk with no packages. The reader refuses what it does not know, with a line number. [ADR-010](#adr-010--contracts-are-checked-with-pinned-npm-packages) still owns contract validation | ES modules, which browsers block on `file://`. Bundling a YAML library |
| Examples in this repository load the one copy in the root | One place to fix. The page then needs a full checkout | A copy in every example |
| The tool's name is stored once, in `studio/text.js` | The name Karsa is provisional | |

A page may also hand a full project to the studio without specification files. Lereng does, because its files are generated from its own data and its approved content should not change. New projects start from files.

**Proof.** [Rantang](../examples/rantang/README.md), a team lunch list, runs on the studio without a change to its code. `scripts/check_studio.mjs` also builds a new project from the untouched templates and reads the Raka and clinic specifications.

**Reconsider** when a project needs several prototypes on one canvas, or when a contract uses YAML that the reader refuses. The Raka studio stays as it is.

## ADR-012 · The trace table decides links, home files decide meaning

Links between IDs appeared in several files, and a deleted test or a renamed operation passed unnoticed. Since [#14](https://github.com/href0/karsa/issues/14) each ID has one home file, and TRACEABILITY.md alone decides which IDs belong together. A generic check in `tools/trace/` is a required part of `scripts/check.py`. See [the trace rules](TRACEABILITY.md).

**Alternatives considered.** A separate file with all links as data would be easier to read by a script, but people would maintain the same links twice. Deriving links from every mention in the text needs no table, but a sentence that only refers to a rule would then count as a link.

**Consequences.** An ID that no row can link needs a written reason. A missing home file fails unless PRD.md records it as omitted. The check reads the contract with the same code as [the contract check](CONTRACTS.md), so it needs the same packages and adds none.

## ADR-013 · The command line runs from a checkout and copies one folder

[#18](https://github.com/href0/karsa/issues/18) asks for a repeatable setup that loses no data. The command is described in [its own page](CLI.md).

| Choice | Reason | Alternative left out |
|---|---|---|
| Node 20, no packages | The studio, contract and trace tools already need Node. Their code is reused | Python, which would add a second runtime for every user. A CLI library, for two commands |
| It runs from a checkout: `node karsa/cli init my-project` | Works today and pins an exact commit. The name is provisional and a release needs its own decision. `cli/package.json` is private, so it cannot be published by accident | npm or a global install, which stay separate work. A single bundled file, which needs a build |
| Everything of Karsa goes into one folder, with the same layout as here | Links between skills, rules and docs keep working. A project's own `docs/`, `tools/` and `scripts/` stay untouched. Removal is simple | The same folders in the root of the project. Links to an online copy, which needs a network and can change |
| Commands and links in copied texts are adapted by one function | A skill that says `node tools/trace/trace.mjs` would fail in a project. The function works on text, so a test follows every link and command in a new project | A note that asks agents to translate paths. A second copy of the texts |
| Agents find a skill through a small file that leads to the steps | It survives Windows, archives and a project that already has skills. The steps keep one home, as [ADR-005](#adr-005--two-clients-one-copy) asks | Symbolic links, as this repository uses for itself |
| Starter files belong to the project after the first run. Files of Karsa are replaced only if unchanged | A user's work is never at risk, and an update is still possible | Merging changes, or asking per file, which a script cannot answer |
| One conflict stops the whole run | A project is never set up in part | Writing the rest and reporting what is missing |
| The project also receives the command itself, and that copy can only `check` | Someone who receives one work package has no checkout, but needs one command that tells what is open and what was not run | A second script for projects. A list of five commands, of which one is soon forgotten |
| `check` looks for the labels of the starter handoff, a task list per lane and named fixtures, and lists what it did not run | An empty handoff and a broken fixture had passed as "in order" in the [cold trial](trials/new-project/README.md) | Judging the content, or guessing which schema a record belongs to, which would be wrong in some projects |
| A skill's version is a hash of its files | Nobody has to remember to raise a number, and it cannot be wrong | A version field in each skill |

**Core removal follows the manifest.** ADR-024 adds separately managed upstream provisioning and removal; the 17 core entries remain plain files. `remove` deletes what the last setup wrote and nobody changed, and only in the places of the setup. Deleting by the pattern `karsa-*` was considered. It would also take a project's own skill with such a name, and one folder too high it would take the checkout. Installed packages are named and left, because the manifest does not list them.

**The voice can change later.** The sentences are in `cli/text.mjs`, apart from the logic, so hero personas can be added as a second voice. The plain voice stays.

**Reconsider** when a release is decided, or when projects ask to choose their own folder names.

## ADR-014 · Real clients against a scripted model, real sessions reported apart

[#19](https://github.com/href0/karsa/issues/19) asks for a compatibility table with tested and untested cases. The owner chose cloud runs only, and no client there is signed in.

| Choice | Reason | Alternative left out |
|---|---|---|
| `scripts/try_agents.mjs` runs the installed clients with a local server in place of the model | Finding, loading, reading, writing and removing are decided by the client, not by the model. The request shows exactly what a model would receive. No account, no cost, and a new version is checked in seconds | Reading only the client's own list of skills, which does not show what the model gets |
| Two hosted sessions with a real model are reported in a table of their own | A scripted answer proves nothing about following a skill, and one run proves little | One table with a single "works" column |
| The script is not part of `scripts/check.py` | A contributor may have neither client, and a client update must not break an unrelated change | A required check that skips silently |
| The declared files of each skill are part of `scripts/check.py` | The first run found six files that a skill promised and the starter pack did not know | A review by hand |
| Removal is a short script in the documentation that moves files and deletes none. `scripts/test_removal.mjs` runs it exactly as written | A first version deleted `karsa` and `karsa-*`. That also took a project's own `karsa-rooms` skill, and a whole Karsa checkout when run one folder too high. After a move, a mistake can be undone | Deleting by name. A `remove` command, which could compare each file with the manifest and work on Windows. It was the better home and exists since, see ADR-013. The script stays for a project without Node or without a checkout |

**What it changed.** Codex shows its model only the names of skills since version 0.176.0. "Oracle" and "Invoker" do not say what they do, so the documentation asks people to call a skill by name, and a new project's `AGENTS.md` says what the two are for. The CLI could write a setting for Codex into the project. That needs a trusted folder and changes how all skills of the project appear, so it is left to the project.

**Reconsider** when a client can be tested signed in, or when a third client is to be supported.

## ADR-015 · A filter on the canvas gives the view back and names what is missing

[#27](https://github.com/href0/karsa/issues/27) asks to filter by ID, restore the prior view and explain missing links, with the same relationships as the trace output. This completes the canvas of [ADR-011](#adr-011--one-shared-studio-copied-whole-and-filled-from-specification-files).

| Choice | Reason | Alternative left out |
|---|---|---|
| Closing a filter restores place, zoom, selection and keyboard focus | A filter is a question asked in the middle of other work. Losing the place costs more than the answer | Keeping the place where the filter ended, which was the behavior before |
| Choosing another board during a filter closes it and stays there | The person has moved on, so going back would undo their choice | A history with several steps |
| The view moves only when nothing lit is in sight | A jump at every ID makes it hard to stay oriented | Always fitting everything that is lit |
| The studio keeps its own reader, and `scripts/check_studio.mjs` compares it with `trace.mjs impact` for every ID of all four examples | The page runs from disk without modules or packages, and the studio folder is copied alone | One shared module, which the browser cannot load from `file://` |
| Undefined, unlinked and deliberately omitted IDs have three separate marks | Only the first two are mistakes. One mark for all would hide them | A single warning |
| Raka gets a page from its specification and nothing drawn | It is the second dataset that the issue asks for. [Lereng is the target](#adr-007--lereng-is-the-target-reference), so drawing Raka again would add no proof | Moving Raka's own studio over |

**Consequences.** A change to the trace rules has to be made in `tools/trace/` and in `studio/spec.js`. The comparison fails when only one of them changes. The trace tool skips generated files when it looks for mentions, because `blueprint/data.js` repeats the specification.

**Reconsider** when people need to share or bookmark a filtered view.

## ADR-016 · Cases are data, and the reference service needs nothing but Python

[#11](https://github.com/href0/karsa/issues/11) asks for a second server behind the Raka contract and for one set of tests for both. The tests are part of the toolkit, see [provider tests](PROVIDER_TESTS.md). The service is part of the example. It was built against contract 0.2.0 without a change to it.

| Choice | Reason | Alternative left out |
|---|---|---|
| Test cases are a JSON file in the specification, and `tools/provider/` replays them on an address | Any project can use it for a server in any language. Every answer is also checked against the contract, without a line in the case | The Python steps that `scripts/check.py` had, which knew only Raka. A test library in one language, which each project would have to program |
| Tests start from a seed that the server takes over at one address | Each case is repeatable and knows every stored record. A server without that address cannot be tested by accident, so real records stay safe | A restart for each case. Records created through the API, which this contract cannot create |
| The service uses Python and its SQLite | Python is already required here. No package, no server to install, and real transactions in a file | PostgreSQL, which every contributor would have to run. It stays the engine of the storage trial. SQLite in Node, which is marked experimental in version 22. A web framework, for four operations |
| Each command holds the write lock before it reads the state, and storage keys and checks are a second guard | Two people can act on one order in the same moment. The first commit wins, as [the Raka architecture](../examples/raka-pos/ARCHITECTURE.md#transaction-boundaries) proposed | Comparing a version on write, which needs a retry inside the service |
| Three copies of the service are broken on purpose in every check | A test of simultaneous requests can pass by luck. The copies show that it notices a missing lock and a lost change | A single proof by hand, which would age |

**Consequences.** SQLite has one write lock for all orders, so the service says nothing about speed under load. The mock and the service now offer a reset that deletes everything. The service leaves it out as soon as it works on a database that is kept.

**Reconsider** when a project needs an ID that a server creates during a case, or when a production engine is chosen.

## ADR-017 · Boards stay pictures, one component at a time can be tried

[#4](https://github.com/href0/karsa/issues/4) asks for a component matrix by family with sizes, and for examples that a reviewer can use and reset without touching the prototype. Lereng is the reference and Rantang the second project.

| Choice | Reason | Alternative left out |
|---|---|---|
| Family, variants and sizes are optional columns of the component table | The specification stays the source. A project without them builds as before | A list in `views.js`, which the files would not show |
| The build compares the listed names with the drawn ones | A promised state that nobody drew is easy to miss on a large canvas | A note that asks people to compare |
| One component opens in a native dialog, at its real size | The browser keeps focus inside, closes on Escape and hides the page behind it. The canvas can be zoomed far out, so controls there are too small to use | Live boards on the canvas, where a press would also select or drag. A live preview in the 316 px inspector |
| The studio copies the starting data and passes only that copy | An example cannot reach the prototype by accident. `scripts/check_studio.mjs` tries every state, variant and size of both projects and compares the running scenario and all boards | Trust in each project's code |
| Without extra code the dialog names the action that the product would receive | Every drawn component can be tried at once, and nothing pretends to work | Hiding the button until a project adds behavior |

UI UX Pro Max 2.15.0, equal to npm latest on 2026-12-25 at 11:38 UTC, was asked for "component gallery playground states variants sizes reset". Its advice on visible focus and on buttons that expose their pressed state is followed. Its palettes, fonts and landing page pattern were not, because the studio already has an approved look.

**Consequences.** A project that updates the studio can get new open points where its table and its drawings disagree. A control that becomes disabled in the dialog hands focus to the example and gets it back later. The prototype still moves focus to a neighbor in that case, which is part of [#7](https://github.com/href0/karsa/issues/7).

**Reconsider** when reviewers need to compare two live examples side by side.

## ADR-018 · The client generator is Karsa code, and a lost answer is a result of its own

[#12](https://github.com/href0/karsa/issues/12) asks for a typed client that can be written again from the contract, and for a page that can use a server without losing its offline demo. The tool and its rules are in [the typed client](CLIENT.md).

| Choice | Reason | Alternative left out |
|---|---|---|
| A generator in `tools/client/` that reads the contract with the code of the contract check | It adds no package for a project and refuses the same documents as the check. The codes that each status can return are a rule of [this toolkit](CONTRACTS.md), and only a generator that knows the rule can put them into the types | openapi-typescript 7.13.0, MIT. It writes types only, needs about 30 packages with TypeScript 5, and leaves one list of codes for all errors. @hey-api/openapi-ts 0.99.0, MIT, which has not reached 1.0 and brings its own request code. OpenAPI Generator, which needs Java |
| Plain JavaScript with a types file next to it | It runs in a browser without a build step and gives the same help in an editor | A TypeScript source, which every project would have to compile |
| Three kinds of answer: ok, refused, unknown | A lost answer to a payment is neither a success nor a failure. With its own kind, a screen that forgets it does not pass the type check | Exceptions, which are easy to miss and hide the difference between a refusal and a lost answer |
| `follow()` reads the record before a command can be sent again | It needs nothing but the conflict that BR-04 of Raka already requires, so the accepted contract stays as it is | Sending again by itself. A request key, which would change the contract |
| The client holds each answer against its types, and a success must show in the record | A wrong 200 after cash was taken would otherwise look like a payment or break the page. The compact shapes stand in the generated file, so no validator is needed | Trusting the server. Ajv in the browser, which adds a package and refuses more than the types promise |
| A small development server passes `/api/` on | No server has to allow other origins, and nobody copies such a rule into production | CORS in the mock and in the reference service |
| The runtime lives in `templates/client/` | It is copied into projects, and the owner put everything that is made to be copied under MIT-0 in [ADR-006](#adr-006--attribution-and-licensing) | Keeping it in `tools/`, where each generated client would carry the MIT notice |
| Raka gets a separate page with one order | The same page runs on data in the page or on a server, which is the case [ADR-008](#adr-008--a-prototype-may-run-the-contract-mock-in-the-page) waits for. Raka's studio stays the standalone demo of ADR-002 and is not developed further | Raka's studio, which creates and confirms in one step, unlike the contract. The prototype stage of the shared [studio](../studio/README.md), whose mock has to answer at once, so it cannot wait for a server |

**Proof of the types.** TypeScript is pinned in `tools/typescript/` and `scripts/check.py` requires it, for the reason in [ADR-010](#adr-010--contracts-are-checked-with-pinned-npm-packages). It costs one more `npm ci` per clone of this repository. Projects do not need it. On 25 December 2026 all 47 schemas and success bodies of the four examples had the same type as in the output of openapi-typescript.

**Consequences.** Karsa has to follow OpenAPI features that projects need. What the generator does not know stops with a message.

**Reconsider** when a contract needs more than JSON over HTTP, when a project already uses another generator, or when the studio's prototype can wait for an answer. Then Lereng and Rantang can use a client too.

## ADR-019 · The studio decides where focus goes, a project only marks its panels

[#7](https://github.com/href0/karsa/issues/7) asks that every panel, dialog and refusal works with the keyboard alone, on small screens and by touch. The studio writes a device again after each action, so the focused control is often a new element, disabled or gone.

| Choice | Reason | Alternative left out |
|---|---|---|
| One function redraws everything and places focus by a fixed order: opened panel, opener of a closed panel, same control, new refusal, control that was refused, beside a busy control, heading of the same region | A project gets it without focus code of its own, and a new case has one place to go | Focus calls in every project |
| Three marks in the project's HTML: `data-panel`, `role="alert"` and `data-error` | The studio cannot guess what is a panel. Two of the marks are ordinary accessible HTML | A list of selectors in `views.js` |
| Focus waits beside a disabled button, not on a neighbor | A second Enter must not press something else | The next control, as before |
| Enter on the canvas steps through the components of one screen | Boards stay pictures (ADR-017), so hundreds of drawn controls stay out of the Tab order | Every component as a Tab stop |
| A plain page, `scripts/studio_regression.html`, runs the interactions in frames of a fixed size | It needs no package and any browser can open it. Layout and focus cannot be measured in Node | A browser driver, which every clone would have to install. #21 can add one and open this page |

`scripts/check_studio.mjs` runs the states of the same flow without a browser. It also compares each screen on the canvas with the prototype, and the table of roles with the answers of the mock.

UI UX Pro Max 2.15.0, equal to npm latest on 2026-12-25 at 12:18 UTC, was asked for "prototype studio keyboard focus management dialog side panel refusal error" and "responsive touch target narrow screen toolbar zoom reflow". Its advice on visible focus, on focus that sticky bars must not cover and on a web target of at least 24 px is followed.

**Known gaps against WCAG 2.2.** This is no certification.

- 2.5.8, target size: the stage scales a device to fit, so the smallest controls of Lereng's counter measure 18 px there at 1440 px. They are 30 px or more at the product's own size.
- 1.4.10, reflow: Lereng's counter is a 1280 px screen. In a narrow window its picture scrolls in two directions.
- 4.1.3, status messages: a refusal that stays on screen is written again with each redraw, and some screen readers may repeat it.
- By touch, only one rental scenario of Lereng was tried, on a real phone on 25 December 2026. Its buttons were easy to press. Device and browser are not known.
- Not tested: screen readers, browser zoom itself, Safari, Firefox and forced colors.

**Reconsider** when the studio stops redrawing whole devices.

## ADR-020 · Servers are compared through the client, and a difference needs a reason and an owner

[#13](https://github.com/href0/karsa/issues/13) asks for one checkout journey on the mock and the service, and for their differences on record. The tool and its rules are in [journeys](JOURNEYS.md).

| Choice | Reason | Alternative left out |
|---|---|---|
| The journey uses the project's own client, on the page's development server | It shows what a person would see, including what the client does after a refusal or a lost answer. No client code knows which server it is on | The [provider cases](PROVIDER_TESTS.md) alone, which send requests that no client sends and never see a text |
| Everything is recorded and compared, also what no journey asks for | A payment that also marked the order as shipped passed all assertions. Only the comparison found it | Assertions alone. A comparison alone, which cannot tell which server is right |
| A difference is accepted in `journeys.json`, with its exact values, a reason and an owner. It fails again when it is gone | An open list of exceptions grows and hides the next fault | A tolerance in the code. Leaving the difference to a document that no check reads |
| The run starts and stops the servers named in the file | Setup and teardown are the same for everybody, and no old server with other records is used by accident. A small process in between, `hold.mjs`, stops each server as soon as the runner is gone, because the runner cannot tidy up after a crash or a kill | Steps to follow by hand, which stay available for the page |

**Consequences.** `journeys.json` holds commands, so it is code and is reviewed as such. The mock keeps repeating its test clock as it was set. That is allowed, and it shows that the page copes with another offset. The service now removes its temporary database when it is stopped by a signal.

**Reconsider** when a project has to compare two servers whose records cannot be reset, or whose client does not run in Node.

## ADR-021 · The files decide how mature an example is

[#20](https://github.com/href0/karsa/issues/20) asks for a gallery that people can search, with labels that match the files, and for a complete expense example.

| Choice | Reason | Alternative left out |
|---|---|---|
| One description per example in `examples/gallery.js`, a plain script | The page opens from disk, where a browser may not read JSON files. The check reads the same file | JSON, which needs a server. Attributes in the HTML, which a check reads less easily |
| `scripts/check_gallery.mjs` works out the level and the listed files from the folder, and compares roles, error code, language and reset with the example | A label that somebody types goes stale. Raka is the only example that may be called a tested service, because it is the only one with a mock over HTTP, a service and a client | A review by hand. Levels such as “alpha”, which say nothing about the files |
| Role means a role of the product, such as Cashier | People look for an example that is like their own product | The reader's job, such as backend. Every example would carry all of them |
| An empty result names each condition that can be dropped and how many examples that brings back | It is always a way out that works | A plain “no results” |
| What an example only simulates stays out of the search | “Service” would find every card that says “no service” | Searching all text |
| The expense project was set up with the command line, like a user's project, and then moved here | It shows whether the toolkit works for permissions, outside retail. [Its README](../examples/expenses/README.md#where-the-toolkit-did-not-fit) lists what did not fit | Copying Rantang |
| The trace table may name a file of `blueprint/` as a fixture when the specification lies in `spec/` | A project on the studio keeps its records in the mock of its prototype | A copy of the records in `spec/`, which would drift |

UI UX Pro Max 2.15.0, equal to npm latest on 2026-12-25 at 13:03 UTC, was asked for "filter search results empty state clear filters". Its advice to offer a next step in an empty result is followed.

**Reconsider** when there are so many examples that a card needs to be shorter than the facts it holds.

## ADR-022 · A new project writes its mock once, in the page

In the cold trial for [#16](https://github.com/href0/karsa/issues/16) a fresh agent wrote the same rules twice: 204 lines of Python for HTTP and 69 lines of JavaScript for the prototype. The cases over HTTP guarded only the first one.

| Choice | Reason | Alternative left out |
|---|---|---|
| `studio/mock.mjs` loads the page as the build does and serves its `prototype.api` | No second set of rules, and the shared cases now test what the reviewer clicks. In the trial project they found two checks that only the Python mock had | A mock generated from the contract, which cannot know the rules. Two starters that have to be kept alike |
| The canvas data includes `spec/fixtures.json` | Records have one home for the page, the contract cases and the seeds | Records inside `mock.js`, which the seeds cannot refer to |
| A seed has the form of the mock's `db` | No conversion to write. A service reads the same lists | A hook that builds the records from a seed |
| Records keep the shape in which a service stores them. `check` accepts a named record or provider cases that start from them | In the second trial no record had the shape of an answer, so the agent wrote schemas only to satisfy `check` | Records in the shape of the API, which would hold totals that the mock has to work out |
| `role` names a person, and the records give that person's role | “Only your own” cannot be said with a role alone. Two examples already do it | A second field, which every page, header and log would have to carry |
| The server passes on type and size of a file, never its content | It is enough to refuse a file and to show a sample picture | Upload support in the client and the provider tests, which stay JSON only |
| The client leaves out what it cannot do and says so in its output and its files | One photo upload stopped the client for all other operations. This replaces the stop of [ADR-018](#adr-018--the-client-generator-is-karsa-code-and-a-lost-answer-is-a-result-of-its-own) for such an operation | Stopping, or an exit code that fails every check of such a project |

This extends [ADR-008](#adr-008--a-prototype-may-run-the-contract-mock-in-the-page). Requests at the same time and real authorization still need a service.

**Reconsider** when a project has a mock over HTTP and no canvas, or when a second project needs to send files through the client.

## ADR-023 · One Main Assistant with selective role profiles

Accepted design 2026-12-27 by owner: [#91 A1–A4](https://github.com/href0/karsa/issues/91#issuecomment-8109465832), [#92 R1–R4](https://github.com/href0/karsa/issues/92#issuecomment-8111303661), [#93 I1–I4](https://github.com/href0/karsa/issues/93#issuecomment-8111678152). Implementation #95 under [#86](https://github.com/href0/karsa/issues/86).

**Decision.** One thin [assistant](../skills/karsa-assistant/SKILL.md) is the default product front door before init, in an installed project or from explicit files. It supersedes only the default front-door clause of [ADR-009](#adr-009--agent-roles-come-from-dota-2-lore); lore philosophy, role retention, direct access, historical trial evidence and licensing caveats remain. Ten selectively readable profiles, 28 competencies mapped to existing procedures, ten scoped passives and optional outcomes; 17 native entries initially (14 functional, Oracle, Invoker, assistant). Other eight are selected through the assistant or functional fallback. The canonical [role index](../skills/karsa-assistant/ROLES.md) is packaged with the skill.

**Authority and loading.** One professional voice, minimum relevant profile/procedure, routine reversible defaults, owner decides material commitments, preserve unaffected work and revision-linked evidence. No runtime dispatcher, mandatory all-profile load, extra model calls, global install, universal token cap or delegation. Same-model audit is self-review. Questions only for material unknowns (one where possible, at most three related); calibrate evidence and challenge consequences, not taste. Role attribution is optional. Depth and delivery mode are independent; use the lightest reviewable authorized preview, preserve visual and behavioral approvals separately from production authorization, stop at requested outcome or portable prompt. No forced setup, research or output file.

**Alternatives and consequences.** Keeping hero-first defaults exposes unfamiliar role names; making every role native adds unnecessary wrappers. Selective profiles retain responsibilities without requiring a separate agent per role. Direct entries remain. Static package evidence establishes availability, not runtime routing, conversation quality, independence or token savings. #87 owns intake, #88 contextual evidence, #89 review/revision and #90 portable export; no duplicate procedures in #95. Integrate in that order (after #87, #89 and #88 can be separate; #90 last). #94 public identity/release separate, #80 deferred; no AI trial without explicit owner authorization after integration.

## ADR-024 · Default pinned upstream provisioning and visual readiness

**Accepted in [#106](https://github.com/href0/karsa/issues/106).** Owner-led Lokaseni and KawanPangan work exposed missing upstream registration and rendered designs without upstream evidence. Revise only the upstream provisioning, local/remote verification and implicit visual fallback clauses of the earlier reference/setup policy (ADR-004, ADR-013 and the visual instructions accompanying ADR-023).

Default CLI init/update authorizes scoped, idempotent provisioning of the exact project pin from the official npm package; no latest resolution, global install or automatic upgrade. Explicit --no-upstream is allowed for nonvisual/offline work. A failed prerequisite retains core setup and reports nonzero, not visual-ready success. Preserve local edits and explicit sync authorization. Installed-project native relative aliases refer to the single canonical payload, separately owned by the adapter's exact alias and digest rules, not additional Karsa skill entries.

Local readiness and remote freshness are independent. Rendered design, gallery, design system and other upstream-dependent visual work require valid local readiness, relevant canonical instructions and task-specific design search (or valid reused evidence); missing/unusable evidence blocks affected output unless the owner explicitly authorizes fallback. A valid pinned copy remains usable offline. Recommendations are evaluated, not blindly adopted. Pre-init advice, lightweight inline exploration, unrelated backend work and read-only observed review need no setup. No change to the accepted #91–93 architecture, 17 Karsa entries, approval boundaries or role ownership. Deterministic checks prove only structural/procedural properties, not agent compliance or token savings.

## ADR-025 · A short brief goes to a complete mockup first

**Accepted by the owner on 2026-12-31** in [#108](https://github.com/href0/karsa/issues/108) and [#117](https://github.com/href0/karsa/issues/117), after a fresh trial on `0cbdf77` with a one-sentence layperson brief. The first reply asked three questions and showed nothing. The design search ran, but its landing-page pattern, typeface and palette were all discarded, and the mockup had 3 screens and 2 states in a generic look. The real app was then built without a visual approval. The owner's direction: UI UX Pro Max already gives a professional result from a short prompt but goes straight to building; Karsa's step in between is a complete mockup that the owner approves, and Oracle is for when the owner wants to discuss.

| Choice | Reason | Alternative left out |
|---|---|---|
| The assistant routes a short or layperson brief with no request to discuss to Invoker, which delivers the complete mockup in the first reply with at most one line of assumptions | A layperson can judge screens, not questions about them | Discovery first, which the trial showed to delay the first view by a turn |
| Oracle or discovery only when the owner asks to discuss, or when a missing answer would change the screens | Keeps the conversation that reaches an agreed goal where it is wanted | Removing Oracle from the path |
| The design query is derived from the brief as product type, audience, platform and mood, with `--design-system` plus the `product` and `ux` domains, and recorded | The agent's own keyword list returned a landing pattern for a daily-use app | A free query |
| A direction record lists each recommendation as taken, adapted or rejected with a reason, and an off-target pattern needs a second, app-focused query before the fallback | A search that ran is not yet a relevant answer, and nothing showed what was used | A gate that only checks that a search ran |
| A [complete mockup](../skills/karsa-design-system/SKILL.md#complete-mockup) is every screen and role with the empty, refused, offline, no-permission and calendar states, in one direction | The trial's coordinator screen was first seen in the built app | A preview of the main path only |
| The default platform is a web app that adapts from desktop to mobile, and the mockup shows the key screens at desktop, tablet and mobile widths. A PWA is a recorded choice where it fits | The owner on 2026-12-31: not mobile only, a responsive web app is needed too, perhaps as a PWA | A phone-only mockup, which the trial made, or a PWA in every build |
| It is one standalone `mockup.html` that opens in a desktop browser and on a phone, written without a separate yes and named in the reply | In agent tools a file is often the only way to show anything, so the old "no file writes" rule had to be broken | No file before setup, or a full studio project |
| Before a real build the owner approves the complete mockup, or explicitly chooses to build without it. A plain yes after seeing it counts | "Make it real" came before anything was approved | Building on request, as in the trial |
| `check` reports open points when the project has code of its own and `spec/DESIGN.md` has no dated `Mockup approved:` line | The approval has to outlive the conversation | A warning only in the skills, which nobody runs |

This revises the default routing of [ADR-023](#adr-023--one-main-assistant-with-selective-role-profiles) for a short brief and the "no file writes before setup" clause of the visual procedures for the one preview file. The assistant stays the front door, Oracle and Invoker stay direct entries, and the 17 skills, the role profiles and the frozen examples are unchanged. The checks show only the structure of the files, not that an agent follows them or that the result looks professional; that waits for the owner's trial after the issues from the same fresh trial are done.

**Reconsider** when owners regularly ask to discuss before seeing anything, or when a complete mockup grows too large to review in one file.

## ADR-026 · Owner decisions are written down when given, and hard limits are asked for

**Accepted in [#109](https://github.com/href0/karsa/issues/109) and [#118](https://github.com/href0/karsa/issues/118).** A fresh trial on `0cbdf77` (2026-12-31) built a school-run app that seated six children in a car for four, because discovery never asked about the car. The same agent kept four explicit owner decisions in the chat for a turn, because "no file writes by implication" seemed to forbid writing them to PRD.md, although the project's AGENTS.md says to keep them there.

**Decision.** [Discovery](../skills/karsa-discovery/SKILL.md) asks once whether a physical or capacity limit must never be exceeded, such as seats, space, stock, people, time windows or amounts. A confirmed limit becomes a business rule with its last accepted and first refused value through [product](../skills/karsa-product/SKILL.md); an unknown one stays an open decision, never a silent default of no limit. In an initialized project the [assistant](../skills/karsa-assistant/SKILL.md#recording-owner-decisions) writes the owner's explicit decisions into `spec/PRD.md` in the same turn, without a separate yes, and names the IDs it recorded. Like [ADR-025](#adr-025--a-short-brief-goes-to-a-complete-mockup-first) for `mockup.html`, this narrows only the "file writes by implication" clause of ADR-023. When a short brief goes straight to the mockup, the limit question waits under it with the other questions.

**Limits.** A proposal, a question, silence or an agent's default is not a decision. Rewriting accepted content, other files, setup and the requirements workflow still need a request. A named editor of PRD.md in HANDOFF.md receives a proposal instead. The change is instruction-only and checked structurally; whether agents follow it is not shown until the owner's next real-use run.

**Amended in [#140](https://github.com/href0/karsa/issues/140).** The fourth trial on `5180c0f` (2027-01-01) took a shop owner's complaint to a built v1: a finished order can no longer change, so a same-day addition has to be made as a new order, "although it is one nota". The owner meant one nota for the customer over several orders; the agent read it as revising the finished order and never said its reading back. It wrote a rule that refuses a revision after the nota is closed and offers a new order, and an invariant of one nota per customer and day, which refuses that new order. Each was reasonable alone; together they left the owner's own case with no way out. All 14 tests passed, one of them asserting the first refusal.

| Choice | Reason | Alternative left out |
|---|---|---|
| [Product](../skills/karsa-product/SKILL.md) writes a way out for each refused case, checks it against every other rule and invariant and follows it to a success. A way out that is refused too becomes an open decision. The PRD starter gets a Way out column, and [architecture](../skills/karsa-architecture/SKILL.md) checks the ways out against each invariant it adds | Two correct rules can refuse each other's way out, and only a walk along the way out shows it | A check in `trace.mjs`, which cannot read what a sentence refuses |
| [Discovery](../skills/karsa-discovery/SKILL.md) keeps the owner's situations in their words and says back a reading of a word that can mean two things. Product turns each situation into an example marked as the owner's, with the rule that serves it, and shows it back to the owner in plain words | Every test can pass while the owner's main complaint is still unsolved, and a misread word is caught only by the owner | Asking the owner to write their own test cases |
| [Testing](../skills/karsa-testing/SKILL.md) makes a negative test follow the way out to a success, and gives each example in the owner's words a test. The [assistant](../skills/karsa-assistant/SKILL.md) offers the prototype role once for refusal flows of an approved mockup, and a no does not hold the build | A test that stops at the refusal passes a loop | A required prototype round, which the owner did not ask for |

Whether agents now find such loops before code is unverified until the owner's next trial.

**Amended in [#146](https://github.com/href0/karsa/issues/146).** The sixth trial on `f5679a0` (2027-01-01) took a shop owner's complaint to a built v1. The owner wrote that a same-day addition is one nota, paid together. The agent read it right, said its reading back and joined several locked orders onto one nota, but the bulk price from a set quantity was still computed per order. An addition below that quantity showed on the one nota at the retail price beside the same item at the bulk price, a test asserted that sum, and no question or assumption note reached the owner. `check` on the same project with an ADR and no code called the starter contract "a gap of the built project", and for a project without HTTP told the agent to delete the contract files without naming OPERATIONS.md ([ADR-027](#adr-027--after-the-spec-the-owners-effort-calls-without-http-honest-check-results-and-a-small-setup)).

| Choice | Reason | Alternative left out |
|---|---|---|
| When an owner's situation joins several records into one, [product](../skills/karsa-product/SKILL.md) lists each rule that counts, prices or has a threshold, a limit or a rounding, and states whether it applies per record or to the joined whole. An unstated level is an open decision with a default, shown in the owner's example with one record below the threshold. The PRD starter and the review rules say the same | Each rule is right alone, and only the joined case shows a result the owner may not expect | A fixed default of applying every rule to the whole, which is wrong for limits that protect a single record |
| [Testing](../skills/karsa-testing/SKILL.md) asserts the stated level for a joined example and does not assert a per-record result that nobody chose; it reports the missing choice to product | A test that asserts what the code does hides the choice | A check in `trace.mjs`, which cannot read what a rule counts |
| `check` calls a starter contract "a gap of the built project" only when code of the project's own exists; with an ADR and no code it says the contract comes next. For a project without HTTP it names `spec/OPERATIONS.md` | A project that is not built was told it was, and the agent had no pointer to where operations without HTTP go | Keeping one sentence for both, which tells an unbuilt project that it is built |

Whether agents now state the level of each counting rule before code is unverified until the owner's next trial.

## ADR-027 · After the spec: the owner's effort, calls without HTTP, honest check results and a small setup

**Accepted in [#110](https://github.com/href0/karsa/issues/110), [#111](https://github.com/href0/karsa/issues/111), [#112](https://github.com/href0/karsa/issues/112) and [#114](https://github.com/href0/karsa/issues/114).** The fresh trial on `0cbdf77` (2026-12-31) built a school-run app for five families on a hosted script and a sheet. The owner was a layperson, and nobody weighed that installing it took 30 minutes on a laptop and showed an "unverified app" warning. The screens called server functions, so the agent deleted the three contract files, and the operations lived only in a column of the trace table, where nothing checked them. `check` then exited 3 with "open points" although its only gap was a check that had not run, because the trace check waited for packages from the internet. For five families the agent filled seven specification files, deleted nine starters and recorded six omissions.

| Choice | Reason | Alternative left out |
|---|---|---|
| [Architecture](../skills/karsa-architecture/SKILL.md) compares options on the owner's effort to install, run and update them, with a column in the ADR table, and [handoff](../skills/karsa-handoff/SKILL.md) fills an Owner setup section in HANDOFF.md when no developer runs the result | For a layperson that effort is a cost like money | A deployment skill, which would grow Karsa past the specification |
| A project without an HTTP API lists its operations in [OPERATIONS.md](../templates/OPERATIONS.md), which the trace check reads as their home. A specification holds it or `openapi.yaml`, never both | Renamed or missing operations are then found as with a contract | Operation rows in DOMAIN.md, which already holds a role matrix with the same names |
| The trace check of a specification without `openapi.yaml` runs without any package | It needs the packages only to read OpenAPI, so offline agents can check their links | A second reader of OpenAPI without dependencies |
| A check that did not run is reported apart from open points. `check` names the install command once and exits with 4 when nothing else is open | A gap in evidence is not a fault in the specification, and a script must still see it | Exit 0, which would hide that a check never ran |
| `init --small` delivers PRD.md, DESIGN.md, TESTS.md, TRACEABILITY.md and HANDOFF.md without the canvas. The manifest keeps the profile, and other starters are copied from `karsa/templates/` when needed | A small project starts with what it fills instead of deleting what it does not need | A separate, lighter toolkit |

The full setup, the skills' word limits and the frozen examples are unchanged. The checks show the structure only. Whether agents choose the small setup, list operations or write the owner's steps is unverified until the owner's trial, audit and QA after the eleven fresh-trial issues.

**Reconsider** when small projects regularly copy most starters back, or when operations without HTTP need checks of their inputs and answers.

## ADR-028 · App queries anchor on a product type, and mockups open at the reader's width with more local faces

**Accepted in [#124](https://github.com/href0/karsa/issues/124), [#125](https://github.com/href0/karsa/issues/125) and [#130](https://github.com/href0/karsa/issues/130).** The re-trial on `388ec55` (2026-12-31) gave a home tailor's layperson brief to a fresh agent. Both design queries returned landing pages and unrelated products, so the direction came mostly from the agent. The first mockup opened on a desktop frame scaled into a phone, its reviewer panel covered about a third of the phone screen and the tablet tab bar cut off its last label. The only local face was Geist, which the agent itself called a generic tech look.

| Choice | Reason | Alternative left out |
|---|---|---|
| For an app, [the query](../skills/karsa-upstream/SKILL.md#query-from-the-brief) anchors on the closest product type in the dataset by its exact name, with separate `style`, `color`, `typography` and `ux` searches. The `--design-system` pattern is recorded as rejected, because upstream always draws it from its landing-page table | Pinned 2.15.0 returns a landing pattern for every query, and domain words such as "tailor" match unrelated products | A change to the upstream data or scripts, which Karsa does not own |
| The direction record has a Product type row and an Origin column, and "upstream gave no app pattern" is a recorded outcome | The reader sees which parts are the agent's own | Hiding the agent's judgement behind a search that ran |
| The [complete mockup](../skills/karsa-design-system/SKILL.md#complete-mockup) opens at the window's width at full size, folds its reviewer controls into one line or a sheet on a phone, and fits its navigation at every width | The owner's first look on a phone was unreadable and partly covered | A fixed review panel, or a desktop-first switch |
| Three more OFL faces ship in `studio/fonts`: Atkinson Hyperlegible Next, Plus Jakarta Sans and Literata, each with its notice. A named system font stack may be recorded as the type choice | Offline mockups then differ by direction, and every face can be embedded without a font service | A font service, which breaks the offline mockup, or Source Serif 4, which reserves its name |

The skills stay within their structure, Invoker is unchanged and the frozen examples are untouched. The checks show only that the files and notices exist. Whether agents now find an app pattern, open at the right width or choose the new faces is unverified until the owner's trial, audit and QA after the issues from the re-trial.

**Reconsider** when the pinned upstream gains app patterns in `--design-system`, or when mockups keep picking the same local face.

**Amended in [#136](https://github.com/href0/karsa/issues/136) and [#137](https://github.com/href0/karsa/issues/137).** The third trial on `4ddf836` (2026-12-31) opened the mockup in a 768 px window on the tablet frame as intended, but the 768 px frame and its margins were wider than the window, so the right column was cut by about 20 px, and the reviewer controls took three lines because folding started only below 700 px. The agent chose Atkinson Hyperlegible Next for text, and its slashed zero made every Rupiah amount and date read like a code.

| Choice | Reason | Alternative left out |
|---|---|---|
| A frame that would not fit the window with its margins is drawn at the width that fits and labelled with it | The reviewer sees every column of the real layout at that width | Scaling the frame down, which ADR-028 already rejects, or a horizontal scroll |
| The reviewer controls fold whenever they would take more than one line, measured on the bar | A fixed breakpoint misses tablets and long screen lists | Raising the breakpoint, which fails again for the next set of labels |
| The Local type note says which shipped face has a slashed zero and how to take the digits from a face with a plain zero, and the completion check asks for a plain zero in amounts and dates | The shipped Atkinson subset has no plain-zero form, and readers of a money app take Ø for an error | Replacing the Atkinson file with a build that has an alternate zero, which adds a binary and a second license record for one glyph |

Whether agents now draw frames at their real width or avoid the slashed zero is unverified until the owner's next trial.

## ADR-029 · The spec follows the approved mockup, a full setup can be made small, and assumed values are marked

**Accepted in [#126](https://github.com/href0/karsa/issues/126), [#127](https://github.com/href0/karsa/issues/127), [#128](https://github.com/href0/karsa/issues/128) and [#129](https://github.com/href0/karsa/issues/129).** The re-trial on `388ec55` (2026-12-31) took a home tailor's layperson brief to a complete mockup in the first turn. The owner approved its second revision, which shows states saved on the phone while there is no signal. In the third turn the ADR chose a free sheet with a hosted script, which needs a connection, and only the agent's notes said so. The project had been set up in full, so `check` kept reporting an untouched canvas, its starter operations and starter work packages for a one-person project, and the REST starters stayed although the ADR chose server functions. The owner named one exception to a business rule, and the agent wrote a value for the other cases that she had not given, in the same column as her own.

| Choice | Reason | Alternative left out |
|---|---|---|
| [Architecture](../skills/karsa-architecture/SKILL.md) holds the chosen option against the approved mockup, lists each screen and state it cannot keep under the ADR's Consequences and adds an open decision to approve them as changed or choose again. The [assistant](../skills/karsa-assistant/SKILL.md) keeps the build waiting on that decision as on a missing approval | A visual approval that rests on a promise the build will not keep is no approval | A check that compares the mockup with the ADR, which cannot read either reliably |
| When the chosen option has no HTTP API, architecture copies OPERATIONS.md into the specification and removes the three files of an HTTP contract, recorded under Omitted sections | The step existed in the starter, but no procedure pointed to it | Leaving it to contract, which a short flow never reaches |
| `init --small` on a full setup deletes the starters and the canvas that are still as delivered, keeps the changed ones and marks the project small. The canvas goes as a whole or stays. The assistant offers this once the scope shows a small project | Nobody knows at `init` that the project is small | A new command, or deleting by hand |
| `check` reports a canvas as not used, and does not build it, when the project has `mockup.html` and the canvas files are as delivered. Starter lanes in an unfilled HANDOFF.md are named as the starter's examples, not as work packages | Their open points were noise that hid the real ones | Hiding the canvas whenever a mockup exists, which would hide a canvas in use |
| A value that the owner did not state is written as "assumed, not stated" with an open decision that asks it, beside the next question | Silence is not a decision, and a reader of PRD.md cannot tell otherwise | Leaving the row out until asked, which loses the default the screens use |

The full setup, the frozen examples, the word limit of Invoker and `init --small` of a new project are unchanged. Deleting goes only by the manifest's record of what was delivered and is shown first by `--dry-run`. A starter that a remaining file links to stays, and an unchanged starter takes the small version, so no link breaks. Whether agents reconcile the ADR with the mockup, offer the small setup or mark assumed values is unverified until the owner's trial, audit and QA after these issues.

**Reconsider** when owners regularly ask to keep an unused canvas, or when assumed values pile up as open decisions that nobody answers.

## ADR-030 · A project makes itself small, and the build waits on decisions that change it

**Accepted in [#134](https://github.com/href0/karsa/issues/134) and [#135](https://github.com/href0/karsa/issues/135).** The third trial on `4ddf836` (2026-12-31) took an arisan organiser's layperson brief to an approved mockup and a built v1 in three turns. The assistant offered the small setup and the owner said yes, but the copy inside the project refused `init --small`, so the agent told the owner the tool was not on the computer and deleted the starters by hand. In the last turn the owner approved the mockup and asked to build it. The agent wrote the ADR, marked it proposed and built the whole v1, and only then asked which Google account owns the sheet, whether earlier rounds were paid and who may change settings, which it had already coded as an assumption.

| Choice | Reason | Alternative left out |
|---|---|---|
| The copy inside a project runs `init . --small` on that project only, with `--dry-run`. It keeps `karsa/` exactly as the manifest records it, makes the small starters from its own `templates/` and stops while a file of `karsa/` differs from the manifest. Every other `init` and `remove` still needs a checkout | A project made from Karsa has no checkout, and the shrink deletes only what the manifest shows as delivered | A list of files to delete by hand in the assistant, which cannot tell a changed starter from an unchanged one |
| [Architecture](../skills/karsa-architecture/SKILL.md#build-on-a-proposed-adr) asks, before the first code, the open decisions that change the code or the setup: the owning account, roles and permissions, data that already exists. It builds only what no answer changes, or a part switchable in one place. The [handoff](../skills/karsa-handoff/SKILL.md) lists a proposed ADR under Waiting on the owner | A build on an assumed account or permission is redone after the answer, and the owner never saw the choice | Forbidding any code before an accepted ADR, which makes the owner's "build it" wait a turn even when nothing is open |

The frozen examples, Invoker and the setup from a checkout are unchanged. The test shows that the copy makes a project small with the same bytes and manifest as a checkout. Whether agents now run the command from the project, and ask these decisions before code, is unverified until the owner's next trial.

**Reconsider** when the copy needs to do more than shrink, or when owners answer the pre-build questions with "just build it" so often that the default should be built without asking.

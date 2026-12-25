# Studio

One canvas for a project's brief, rules, tokens, components, screens, API contract, tests and work packages. It opens from disk, without a build server, packages or network access. The folder holds no product content, so every project uses the same copy.

Two examples in the source repository run on it: [Rantang](https://github.com/href0/karsa/tree/main/examples/rantang), a small one filled from specification files, and [Lereng](https://github.com/href0/karsa/tree/main/examples/lereng), a large one written by hand.

## Fill it for a new project

1. Let [the command line](https://github.com/href0/karsa/blob/main/docs/CLI.md) set up the project, or copy the files of `karsa/templates/` that the project needs into `spec/`, `karsa/templates/blueprint/` into `blueprint/`, and this folder into `karsa/studio/`.

   ```text
   my-project/
     karsa/studio/      this folder, never edited
     spec/        PRD.md, DOMAIN.md, DESIGN.md, openapi.yaml, tokens.json and the others
     blueprint/   index.html, views.js, product.css and the generated data.js
   ```

2. Write the specification. It is the source for everything except the look of screens and components.
3. Run the build. It needs Node 20 or later and lists every open point by ID or file.

   ```sh
   node karsa/studio/build.mjs .
   ```

4. Open `blueprint/index.html` in a browser. Every screen and component already has a board that shows what the specification says about it.
5. Draw screens and components one at a time in `blueprint/views.js` and `blueprint/product.css`. Add a mock and a scenario when the flow is ready for a prototype. Reload the page after each change. Only a change in `spec/` needs a new build.

Use `node karsa/studio/build.mjs . --check` in the project's own checks. It writes nothing and fails on stale data or an open point.

`blueprint/index.html` loads this folder by relative paths. If it lives elsewhere, change the paths there. The command line does so.

## What it reads

Without a `spec/` folder the build reads the same files from the project folder itself. Files that do not exist are skipped, and their section stays off the canvas.

| File | Becomes |
|---|---|
| `PRD.md` | Brief. The title before ` · ` is the project's name, the rest its tagline |
| `DOMAIN.md`, `ARCHITECTURE.md` | Rules. A Mermaid state diagram becomes a list of transitions |
| `tokens.json` | Palette, sizes, contrast and the token editor |
| `DESIGN.md`, `COMPONENTS.md` | Foundation, screens and components |
| `openapi.yaml` | One board per operation, with its own examples |
| `TESTS.md` | Tests |
| `TRACEABILITY.md` | Links between IDs, used by the impact view and the related lists. `TC-01 to TC-03` names three tests, and a table of IDs with a reason lists what is left out on purpose |
| `HANDOFF.md` | Work packages |
| Any other Markdown file except `README.md` | One more board under foundation |

An entry is a table row whose first cell is an ID, a heading such as `## TC-01 · Title`, or a list item such as `- OQ-01 · Text`. The first file in the order above that defines an ID wins. The kinds are `REQ`, `BR`, `SCR`, `CMP`, `TC` and `OQ`. IDs have two or three digits, and the build names one that has more or fewer. Other prefixes, such as `NFR`, stay plain text. An operation is known by its `operationId`.

```json
{
  "color": { "action.primary": { "light": "#1D5C4A", "dark": "#7FD1B5", "role": "Main action" } },
  "dimension": { "radius.control": { "value": 10, "min": 0, "max": 24, "role": "Buttons" } },
  "contrast": [["action.on", ["action.primary"], 4.5]]
}
```

`action.primary` becomes the CSS variable `--action-primary`. The numbers in `contrast` are the target of each pair: 4.5 for text, 3 for outlines and focus rings. The palette lists every pair with its target and result. A name with other characters than letters, digits, dots, dashes and underscores is left out, and so is a color that is not `#RRGGBB` or `#RRGGBBAA` or a size that is not a number. The build names each of them.

The YAML reader covers what OpenAPI files use: maps, lists, quotes, block text and `#` comments. It refuses anchors, tags and tabs with a line number instead of guessing. It reads the contract for display. It does not validate it against OpenAPI.

## views.js

`Studio.fromSpec(views)` combines the files with what they cannot hold. Every field is optional.

| Field | Meaning |
|---|---|
| `lang` | Language of the studio's own words, `"en"` or `"id"` |
| `about`, `hint` | Text under the contents list, and the search hint |
| `scope` | Class that carries the product's look, default `.product` |
| `paper` | Two color tokens, background and text, behind the component boards |
| `components` | By ID: `demo(state)` returns HTML, with `width`, `states`, `variants`, `tokens`, and `stateOf(element)` to recognize a state on a screen |
| `screens` | By ID: `html()`, with `width` and `dark: true` for a second board in the dark theme |
| `flow` | Lines between screens: `{ from: "scr-01", on: "<selector>", to: "scr-02", label }` |
| `tests` | `results()` returns `[{ id, pass }]`, `rerun()` runs them again |
| `prototype` | Devices, scenarios and an in-page mock. See below |

Mark each drawn component with `data-c="CMP-01"`, so that it can be selected on any screen. Escape data that people type with `Studio.esc()`. Text from the specification files, titles, states and field names are escaped for you. A `lead`, the value of a field and everything returned by `html()` or `demo()` is HTML.

## Prototype

| Field | Meaning |
|---|---|
| `api(db, { method, path, role, body, key })` | The mock. Returns `{ status, body }` |
| `devices` | By name: `{ width, height, phone, name, user(state), html(state) }` |
| `scenes` | By name: `{ title, text, make(), steps }`. `make()` returns a fresh state that holds `db`. A step is `{ on, text, done(state), help, label }` |
| `first` | Scenario to start with |
| `begin(state)` | Receives the state of the scenario that starts |
| `act(device, action, value)` | Called for every element with `data-act="action:value"` |
| `then` | By name: what to do with an answer. `Studio.send(device, request, "saved")` calls `then.saved` |
| `from(id)` | Returns a function that makes a state for "play from this screen", or nothing |
| `controls(state)`, `commands`, `help` | Extra controls in the side panel, such as moving the clock |

Requests run one at a time inside the page. Roles and denials are simulated and protect nothing. The request log can lose the next answer on purpose, so a scenario can show a safe retry.

## Without specification files

A page can pass a full project to `Studio.define()` and leave out `spec.js` and `data.js`. Lereng does so because its files are generated from its own data. The fields are the ones that `fromSpec` returns at the end of `spec.js`. A new project should start from specification files.

## Files

| File | Holds |
|---|---|
| `studio.js`, `studio.css` | Canvas, inspector, impact view, token editor and prototype stage |
| `spec.js` | Readers for Markdown, YAML and tokens, and the boards made from them |
| `text.js` | Every word of the studio, in English and Indonesian, and the tool's name in `STUDIO_TOOL` |
| `icons.js`, `fonts/` | Lucide icons and the Geist font |
| `build.mjs` | Writes `data.js` and lists open points |

`spec.js` and `build.mjs` have no page code of their own. A command-line tool can import `readFiles`, `build` and `review` from `build.mjs`.

## Not covered

- One prototype per project, with devices side by side
- No editing of the specification on the canvas. Token edits last until reset, can be copied, and are never written to `tokens.json`
- No history or comments

## License

This folder is under the [MIT license](LICENSE). Keep that file with copies. The icons and the Geist font keep their own terms in [icons-license.txt](icons-license.txt) and [fonts/geist-license.txt](fonts/geist-license.txt). Your specification and your own files are not covered by it.

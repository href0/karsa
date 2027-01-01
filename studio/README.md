# Studio

One canvas for a project's brief, rules, tokens, components, screens, API contract, tests and work packages. It opens from disk, without a build server, packages or network access. The folder holds no product content, so every project uses the same copy.

Five examples in the source repository run on it: [Kos Beres](https://github.com/href0/karsa/tree/main/examples/kos-beres), which agents made from a brief, [Rantang](https://github.com/href0/karsa/tree/main/examples/rantang), a small one filled from specification files, [Team expenses](https://github.com/href0/karsa/tree/main/examples/expenses), one with two phones that was started with the command line, [Lereng](https://github.com/href0/karsa/tree/main/examples/lereng), a large one written by hand, and [Raka](https://github.com/href0/karsa/tree/main/examples/raka-pos), which shows its specification without a single drawn screen.

## Fill it for a new project

1. Let [the command line](https://github.com/href0/karsa/blob/main/docs/CLI.md) set up the project, or copy the files of `templates/` that the project needs into `spec/`, `templates/blueprint/` into `blueprint/`, and this folder into `studio/`.

   ```text
   my-project/
     studio/      this folder, never edited
     spec/        PRD.md, DOMAIN.md, DESIGN.md, openapi.yaml, tokens.json, fixtures.json and the others
     blueprint/   index.html, mock.js, views.js, product.css and the generated data.js
   ```

2. Write the specification. It is the source for everything except the look of screens and components.
3. Run the build. It needs Node 20 or later and lists every open point by ID or file.

   ```sh
   node studio/build.mjs .
   ```

4. Open `blueprint/index.html` in a browser. Every screen and component already has a board that shows what the specification says about it.
5. Draw screens and components one at a time in `blueprint/views.js` and `blueprint/product.css`. Write the rules in `blueprint/mock.js` and a scenario when the flow is ready for a prototype. Reload the page after each change. Only a change in `spec/` needs a new build.

Use `node studio/build.mjs . --check` in the project's own checks. It writes nothing and fails on stale data or an open point.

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
| `fixtures.json` | Nothing on the canvas. `blueprint/mock.js` reads its records from it |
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

### Use the tokens in the product

The canvas gets its CSS variables from `tokens.json`. The product gets the same ones from a file:

```sh
node studio/build.mjs . --css web/tokens.css
node studio/build.mjs . --check --css web/tokens.css
```

The second line belongs in the product's own checks. It fails when the file is old. Dark values count inside `data-theme="dark"`.

### Hand a token change back

Select nothing, or one component, and change a color or a size in the inspector. Every screen follows, and the examples to try as well. **Undo** and **Reset** go back. A code that is no color is marked and not used.

**Copy JSON** gives only the tokens that changed, as entries of `tokens.json`. Replace the entries of the same name in the file and run the build. The canvas then looks like the preview.

```json
{
  "color": { "action.primary": { "light": "#2C8C6C", "dark": "#7FD1B5", "role": "Main action" } },
  "belowTarget": [{ "pair": ["action.on", "action.primary"], "theme": "light", "ratio": 4.1, "target": 4.5 }]
}
```

`belowTarget` is there only when a changed color takes a pair below its target. It is a note for the person who decides, so leave it out of the file. The inspector says the same, and the build names such a pair too. When the browser refuses to copy, a dialog shows the text already selected.

The YAML reader supports maps, lists, quotes, block text and `#` comments. It reads the contract for display. Run the contract check for OpenAPI validation.

A mapping such as `'401': &denied {description: Sign in}` can be reused later in the same file with `'401': *denied`. The mapping can also start on the next indented line. Write merged fields inline instead of using the merge key `<<`. Quote `"<<"` for a literal property. Avoid tags and tabs. Aliases must point to completed mappings. Studio limits expansion to 100 levels and a combined budget of one million nodes and key and string characters. If a serializer emits unsupported anchors, disable aliases or repeat each mapping inline. For large responses, define a component and use a local `$ref`. Studio never downloads external references.

## Follow one ID

Open a rule, requirement or test by its ID, from the search or from any ID on the canvas. Everything that depends on it stays lit and the rest fades. A screen, an operation and a component have **Show impact** in the inspector for the same.

The bar on top counts what is linked, and says why when a kind has nothing. Escape, the button on the bar and a click on an empty spot all close the filter. They bring back the place, the zoom, the selection and the keyboard focus from before it. Choosing another board while the filter is open closes it too, and stays at that board. The view moves only when nothing that is lit was in sight. A reload starts from the full canvas.

The links are the rows of `TRACEABILITY.md`, read by the same rules as [the trace check](https://github.com/href0/karsa/blob/main/docs/TRACEABILITY.md). Components are not in that table. Their rules come from `DESIGN.md` or `COMPONENTS.md`, and their screens from the drawings.

With a trace table, the tests section gets a board **Missing links**. The same words mark the ID on its own board and in the inspector.

| Mark | Meaning |
|---|---|
| not defined | A row or a sentence names the ID, and no file defines it |
| not linked | A file defines the ID, and no row holds it. The board also lists each requirement and rule that shares no row with a test |
| left out on purpose | The second table of `TRACEABILITY.md` gives the reason |

## views.js

`Studio.fromSpec(views)` combines the files with what they cannot hold. Every field is optional.

| Field | Meaning |
|---|---|
| `lang` | Language of the studio's own words, `"en"` or `"id"` |
| `about`, `hint` | Text under the contents list, and the search hint |
| `scope` | Class that carries the product's look, default `.product` |
| `paper` | Two color tokens, background and text, behind the component boards |
| `components` | By ID: `demo(state, variant, size)` returns HTML, with `width`, `states`, `variants`, `sizes`, `tokens`, `stateOf(element)` to recognize a state on a screen, and `try`. See below |
| `screens` | By ID: `html()`, with `width` and `dark: true` for a second board in the dark theme |
| `flow` | Lines between screens: `{ from: "scr-01", on: "<selector>", to: "scr-02", label }` |
| `tests` | `results()` returns `[{ id, pass }]`, `rerun()` runs them again |
| `prototype` | Devices, scenarios and an in-page mock. See below |

Mark each drawn component with `data-c="CMP-01"`, so that it can be selected on any screen. Escape data that people type with `Studio.esc()`. Text from the specification files, titles, states and field names are escaped for you. A `lead`, the value of a field and everything returned by `html()` or `demo()` is HTML.

## Components

The table of components in `DESIGN.md` or `COMPONENTS.md` may have the columns **Family**, **Variants**, **Sizes** and **States**, or **Kelompok**, **Varian**, **Ukuran** and **Keadaan**. All are optional. Write several names in one cell with commas, and a dash for none.

- **Family** — Components of one family stand together under its name, on the canvas and in the contents list. A component without one goes under **Not grouped**. If no component has a family, the section stays one list.
- **Variants, sizes and states** — Each drawn component gets a board with every state of every variant, and a row that compares the sizes. The names in the table and in `views.js` must be the same. The build lists each name that is only in one of the two.

In `views.js`, `states` is a list of names. `variants` and `sizes` are lists of `[key, name]`. The key goes to `demo()`.

**Try it** in the inspector opens one component in a dialog. The boards stay pictures. A reviewer picks a state, variant and size, uses the component with pointer or keyboard, and starts over. The example works on a copy of its own data, so the prototype and the boards do not change.

Every drawn component can be tried without extra work. It takes focus, hover and typing, and the dialog names the action that the product would receive. Add `try` to let it respond. Every part is optional.

| Part of `try` | Meaning |
|---|---|
| `make(state)` | Starting data. The studio copies it and adds `state` |
| `act(data, action, value, later)` | A control with `data-act="action:value"` was pressed, or a button without one. Change `data` or `data.state`. `later(fn)` runs `fn` after a short wait, to show a pending control |
| `input(data, field, value)` | Someone typed into an element with `data-in="field"` |
| `html(data, variant, size)` | Markup for the current data. Without it the studio calls `demo(data.state, variant, size)` |

```js
"CMP-01": {
  width: 200, states: ["Default", "Disabled", "Busy"], sizes: [["", "Regular"], ["wide", "Full width"]],
  demo: (state, variant, size) => button({ state, wide: size === "wide" }),
  try: { act: (data, action, value, later) => { data.state = "Busy"; later(() => { data.state = "Default"; }); } },
}
```

Never read the state of the prototype in `try`.

## Prototype

| Field | Meaning |
|---|---|
| `api(db, { method, path, role, body, key })` | The mock, from `blueprint/mock.js`. Changes `db` and returns `{ status, body, op }`. `op` is the name in the request log |
| `devices` | By name: `{ width, height, phone, name, user(state), html(state) }` |
| `scenes` | By name: `{ title, text, make(), steps }`. `make()` returns a fresh state: `db`, and one object per device under its name, such as `{ db: seed(), phone: {} }`. A step is `{ on, text, done(state) }`, with `on` a device. Once true, `done` has to stay true, because the first step that is not done leaves all later ones open. Ask the records or `state.log`, never what a screen shows at the moment |
| `first` | Scenario to start with |
| `begin(state)` | Receives the state of the scenario that starts |
| `act(device, action, value)` | Someone pressed an element with `data-act="action:value"`. The action has lowercase letters only |
| `input(device, field, value)` | Someone typed into an element with `data-in="field"`. Keep the value in the state of the device. The studio does not draw again |
| `escape(device)` | Someone pressed Escape on the device |
| `then` | By name: what to do with an answer. `Studio.send(device, request, "saved")` calls `then.saved(answer, request)` and draws again. A lost answer has status 0 and the code `OFFLINE` |
| `from(id)` | Returns a function that makes a state for "play from this screen", or nothing |
| `controls(state)`, `commands` | What the product has no button for, such as moving the clock or a second person. `controls` returns HTML for the side panel, such as `Studio.kb("Next day", "", "skip:1", "ln")`. Pressing that calls `commands.skip("1")`, which changes the state and ends with `Studio.draw()` |
| `help` | By name, a function that does a step for the reader. A step with `help: "name"` and a `label` gets a button for it |

The starter `views.js` uses every field that most projects need, for one screen, one command and one refusal.

**State.** Everything that a device shows lives in `state[device]`. Set its `busy` before `Studio.send()`, to draw the pending control. The studio clears `busy` when the answer arrives. It also adds `log`, the requests with the newest first, which a step can read in `done(state)`.

**Helpers.** `Studio.draw()` draws the devices again after a change without a request. `Studio.attr({ disabled: true, "data-act": "save" })` writes attributes and leaves out empty ones.

Requests run one at a time inside the page. `Studio.send()` sets `key` itself, also over one that you pass, and keeps it for the same request until an answer arrives. Roles and denials are simulated and protect nothing. The request log can lose the next answer on purpose, so a scenario can show a safe retry.

### One mock, in the page and over HTTP

Write the rules once, in `blueprint/mock.js`, and the records once, in `spec/fixtures.json`. The page calls `api()` itself. A frontend, [the provider tests](https://github.com/href0/karsa/blob/main/docs/PROVIDER_TESTS.md) and the journeys reach the same function through a small server:

```sh
node studio/mock.mjs . --port 4010
```

- It starts with the records of the scenario in `first`. `POST /test/reset` with JSON replaces them. A seed therefore looks like `db`: lists of records as a service stores them. `api()` adds what is only worked out for an answer, such as a total.
- `role` comes from the header `X-Demo-Role` and `key` from `Idempotency-Key`. Send the name of a person, such as `ana`, and let the mock look up the role in its records. A rule such as “only your own” needs the person.
- `path` includes the query. `size` is the number of bytes of the body. The page does not send it.
- `body` is the parsed JSON. Text that cannot be parsed arrives as a string, so check that it is an object. Any other content type, such as `image/jpeg`, arrives as `{ type, size }` without the bytes.
- To answer with something else than JSON, such as a sample photo, return a text `body` and its `type`.

It handles one request at a time on this computer only. A project without the canvas needs a server of its own.

### Keyboard focus and messages

The studio draws a device again after every action. It keeps focus on the same control, and moves it on purpose when that control is gone or disabled. Three marks in a project's own HTML tell it enough.

| Mark | Effect |
|---|---|
| `data-panel="name"` on a panel | Opening it moves focus to its heading. Closing it returns focus to the control that opened it. Its own buttons, such as Cancel, belong inside it |
| `role="alert"` on a refusal | Focus moves to a new one. When it goes away, focus returns to the control that was refused |
| `aria-invalid="true"` on a field, and `data-error` on the message in the same `<label>` | The message is read out while someone types. Another wrapper needs `data-field` |

While a button has `disabled` and `aria-busy="true"`, focus waits beside it, so the next key presses nothing. Without any mark, focus goes to the heading of the same `<section>` or `<aside>`. `Studio.say(text)` reads out what only the eye would notice, also inside an open dialog.

## Keyboard and touch

| Where | Keys |
|---|---|
| Canvas | Arrows pan, `+` and `-` zoom, `1` shows everything, `2` the selection. **Enter** selects the next component of the selected screen, **Shift + Enter** the previous one. **Escape** closes a filter, or goes back to the screen |
| Search | **Enter** opens the first result |
| Panels and dialogs | **Escape** closes, and focus returns to the button that opened it |

One finger pans, a tap selects and two fingers zoom. Up to 1040 px the contents and the inspector open on top of the canvas. When the stage is narrower than 1000 px, or 760 px without a phone beside a wide screen, it shows one device at a time.

## Without specification files

A page can pass a full project to `Studio.define()` and leave out `spec.js` and `data.js`. Lereng does so because its files are generated from its own data. The fields are the ones that `fromSpec` returns at the end of `spec.js`. A section holds `rows` of boards, or `groups` of `{ title, rows }` for families. `trace` holds the rows as lists of IDs. `leftOut` maps an ID to the reason, as HTML, and `unknown` maps an undefined ID to the IDs that name it. Both may be missing. A new project should start from specification files.

## Files

| File | Holds |
|---|---|
| `studio.js`, `studio.css` | Canvas, inspector, impact view, examples to try, token editor and prototype stage |
| `spec.js` | Readers for Markdown, YAML and tokens, and the boards made from them |
| `text.js` | Every word of the studio, in English and Indonesian, and the tool's name in `STUDIO_TOOL` |
| `icons.js`, `fonts/` | Lucide icons, the Geist font and three more faces for mockups: Atkinson Hyperlegible Next (its zero is slashed, so keep it away from amounts and dates), Plus Jakarta Sans and Literata |
| `build.mjs` | Writes `data.js` and lists open points. With `--css` it also writes the tokens for the product |
| `mock.mjs` | Serves the mock of the prototype over HTTP |

`spec.js` and `build.mjs` have no page code of their own. A command-line tool can import `readFiles`, `build` and `review` from `build.mjs`.

## Not covered

- One prototype per project, with devices side by side
- No editing of the specification on the canvas. Token edits last until reset, can be [copied](#hand-a-token-change-back), and are never written to `tokens.json`
- No history or comments
- A device on the stage is a scaled picture of the product. It keeps the width from `devices`, and what the product draws beyond it is cut off. Its controls can be smaller than in the product itself

## License

This folder is under the [MIT license](LICENSE). Keep that file with copies. The icons and the fonts keep their own terms in [icons-license.txt](icons-license.txt) and in the `-license.txt` file beside each font in [fonts/](fonts/). Your specification and your own files are not covered by it.

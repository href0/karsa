# Licensing inventory

Checked on 25 December 2026 at revision 409d4b2 for [issue #22](https://github.com/href0/karsa/issues/22). This page records facts and open questions. It is not legal advice. The notices themselves are listed in [third-party notices](../THIRD_PARTY_NOTICES.md).

## Project license

The owner chose the license on 25 December 2026. The decision is recorded in ADR-006 of the [decision log](DECISIONS.md).

| Material | License | What a user does |
|---|---|---|
| Karsa's own files, including skills, rules, scripts, examples and docs | [MIT](../LICENSE) | Keep the copyright and license notice with copies or substantial portions |
| Everything in `templates/` | [MIT-0](../templates/LICENSE) | Nothing. No notice is needed |
| Specifications, designs and code that users produce with the skills | Not covered by Karsa's license | Nothing, unless a substantial part of Karsa's MIT files is copied into them |
| Third-party files listed below | Their own licenses | See [what a redistributor must keep](#what-a-redistributor-must-keep) |

Neither license mentions names or marks. See [names that belong to others](#names-that-belong-to-others).

## Redistributed files

These files come from someone else and are stored in this repository.

| Files | Origin and version | License and copyright line | Notice kept at | Evidence |
|---|---|---|---|---|
| `examples/lereng/studio/fonts/barlow-latin-{500,600,700}-normal.woff2` | [Barlow](https://github.com/jpt/barlow) 1.408, Latin subset from npm @fontsource/barlow 5.3.1 | OFL-1.1. Copyright 2017 The Barlow Project Authors | [barlow-license.txt](../examples/lereng/studio/fonts/barlow-license.txt) | Byte-identical to the package |
| `examples/lereng/studio/fonts/barlow-semi-condensed-latin-{500,600}-normal.woff2` | [Barlow](https://github.com/jpt/barlow) Semi Condensed 1.408, Latin subset from npm @fontsource/barlow-semi-condensed 5.3.1 | OFL-1.1. Copyright 2017 The Barlow Project Authors | [barlow-semi-condensed-license.txt](../examples/lereng/studio/fonts/barlow-semi-condensed-license.txt) | Byte-identical to the package |
| `studio/fonts/geist-latin-wght-normal.woff2`, also loaded by `examples/index.html` | [Geist](https://github.com/vercel/geist-font) 1.800, variable Latin subset from npm @fontsource-variable/geist 5.3.1 | OFL-1.1. Copyright 2024 The Geist Project Authors | [geist-license.txt](../studio/fonts/geist-license.txt) | Byte-identical to the package |
| `studio/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2` | [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) 2.001, variable Latin subset from npm @fontsource-variable/atkinson-hyperlegible-next 6.0.1 | OFL-1.1. Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors | [atkinson-hyperlegible-next-license.txt](../studio/fonts/atkinson-hyperlegible-next-license.txt) | Byte-identical to the package |
| `studio/fonts/plus-jakarta-sans-latin-wght-normal.woff2` | [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) 2.071, variable Latin subset from npm @fontsource-variable/plus-jakarta-sans 5.3.1 | OFL-1.1. Copyright 2020 The Plus Jakarta Sans Project Authors | [plus-jakarta-sans-license.txt](../studio/fonts/plus-jakarta-sans-license.txt) | Byte-identical to the package and to Raka's `font.woff2` |
| `studio/fonts/literata-latin-wght-normal.woff2` | [Literata](https://github.com/googlefonts/literata) 3.103, variable Latin subset from npm @fontsource-variable/literata 6.0.3 | OFL-1.1. Copyright 2017 The Literata Project Authors | [literata-license.txt](../studio/fonts/literata-license.txt) | Byte-identical to the package |
| `examples/raka-pos/studio/font.woff2`, also loaded by `examples/clinic-booking/index.html` | [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) 2.071, variable Latin subset from npm @fontsource-variable/plus-jakarta-sans 5.3.1 | OFL-1.1. Copyright 2020 The Plus Jakarta Sans Project Authors | [font-license.txt](../examples/raka-pos/studio/font-license.txt) | Byte-identical to the package |
| `studio/icons.js`, 22 icons, and `examples/lereng/studio/icons.js`, 23 icons | [Lucide](https://lucide.dev/license) 1.96.0 | ISC. Copyright (c) 2026 Lucide Icons and Contributors. MIT for icons derived from Feather, Copyright (c) 2013-present Cole Bemis | [icons-license.txt](../studio/icons-license.txt), and [the same text](../examples/lereng/studio/icons-license.txt) in Lereng | Shapes match lucide-static 1.96.0. Notice matches upstream |
| `examples/raka-pos/studio/icons.js`, 35 icons | [Lucide](https://lucide.dev/license) 0.468.0 | ISC. Lucide Contributors 2022, portions Cole Bemis 2013-2022 as part of Feather (MIT) | [icons-license.txt](../examples/raka-pos/studio/icons-license.txt) | Shapes match lucide-static 0.468.0. Notice matches upstream at that version. Karsa added the Feather MIT text, which Lucide published later |
| `tools/contract/vendor/yaml/dist/`, 73 files, copied into every project with the contract tools | [yaml](https://github.com/eemeli/yaml) 2.9.1, the `browser/dist/` folder of the npm package | ISC. Copyright Eemeli Aro | [LICENSE](../tools/contract/vendor/yaml/LICENSE), the package's own | Byte-identical to the package. [The contract tests](../tools/contract/test.mjs) compare it with the pinned copy |

The license texts of the first seven font files were compared with the upstream repositories on the same day; those files carry their copyright line and license address in their own metadata. The three faces added to `studio/fonts` for mockups on 2026-12-31 were compared with their npm packages: their license files are the packages' own, and their metadata carries the same copyright line. The Atkinson Hyperlegible Next and Literata files have no license address in their metadata, so the stored notice is their license record. None of the five font projects declares a Reserved Font Name; Source Serif 4, which does, was left out for that reason. The Geist repository has since moved its line to 2026. The line stored here matches the font file that is stored here.

`tools/uipro/package-lock.json`, `tools/contract/package-lock.json` and `tools/typescript/package-lock.json` hold npm metadata and no package code. The renderer at the end of Raka's `icons.js` and the icon wrapper in the studio are Karsa code.

## Used but not redistributed

| Material | Where it appears | License |
|---|---|---|
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), npm ui-ux-pro-max-cli 2.15.0 | Installed by the [adapter](UPSTREAM.md) into an ignored folder. Its MIT text is [stored here](../licenses/ui-ux-pro-max-MIT.txt) and copied into the installation | MIT. Copyright (c) 2024 Next Level Builder. See note below |
| The other 22 packages in the adapter's npm lock | Installed with npm in a temporary folder | 21 MIT, 1 ISC (signal-exit). The lock agrees with the npm registry |
| Google Fonts and Phosphor catalog data | Inside the UI UX Pro Max installation | Not reviewed. Check before copying any of it into Karsa |
| Georgia and Arial | Named as system fonts in Raka | Not bundled |
| ajv, ajv-draft-04, ajv-formats, yaml, @apidevtools/openapi-schemas and four packages they need | Installed by npm into the ignored `tools/contract/node_modules` for [the contract check](CONTRACTS.md). The browser build of yaml is also stored, see above | 7 MIT, 1 ISC (yaml), 1 BSD-3-Clause (fast-uri), as declared in the lock |
| TypeScript 7.1.2 with the compiler package of one platform | Installed by npm into the ignored `tools/typescript/node_modules`, only to check types in this repository. Not copied into projects | Apache-2.0, as declared in the lock |
| Redocly CLI, Chromium | Mentioned as review tools | Not bundled |

**UI UX Pro Max note.** The README inside the 2.15.0 npm package says CC-BY-NC-4.0. Its package metadata, the npm registry and the repository's LICENSE file say MIT. The repository changed to MIT in 363cd89 on 5 December 2025 and corrected that README line in b2ac9b2 on 6 September 2026, after 2.15.0 was published. The npm package contains no root license file, so keep the stored copy. A search for shared runs of eight words found only generic markup, imports and contrast wording in Karsa. No copied passage was found.

## Karsa's own files

Everything else was written for this repository by the owner or by coding agents working for the owner (Claude, and Codex in earlier rounds). The history has no other contributor. On 25 December 2026 the owner confirmed that the first Raka code, imported in 08fe659, is their own and holds nothing from a client or employer.

| Area | Content |
|---|---|
| `skills/karsa-*`, `rules/`, `templates/` | Instructions and starter files that users are invited to copy |
| `scripts/`, `studio/`, `examples/**/*.{js,mjs,css,html}` except the files above | Code and prototypes |
| `docs/`, root Markdown, `examples/**/spec`, contracts and fixtures | Documentation and synthetic data |
| `docs/trials/` | Prompts, scores and model output from the role evaluations |
| Gear drawings in Lereng, product drawings in Raka, the marks of both studios | Inline SVG written in the source. None of its fixed paths matches a path in Lucide or Simple Icons. See gaps 1 and 2 |
| `examples/lereng/preview.jpg` | Screenshot of the Lereng studio. It shows the fonts and icons listed above |
| `examples/*/pictures/`, `examples/kos-beres/preview.jpg` | Screenshots of the examples. They show the fonts, icons and drawings listed above |

## What a redistributor must keep

- **Fonts.** Ship the copyright line, the license notice and the OFL text with each font. Fonts stay under the OFL and may not be sold by themselves. Pages, screenshots and other works made with them are not covered by the OFL. See the [OFL FAQ](https://openfontlicense.org/ofl-faq/), questions 1.3, 1.13 and 1.20.
- **Icons.** Ship the ISC notice, and the MIT notice for icons that come from Feather.
- **UI UX Pro Max.** Ship the MIT notice with copies or substantial portions.
- **Karsa.** Ship the [MIT notice](../LICENSE) with copies or substantial portions. Files from `templates/` need none.

## Packaging check

`git archive` was compared with the table above. There is no published package yet, so repeat this when one is defined.

| Copied unit | Notices present |
|---|---|
| Whole repository | Yes, with `LICENSE` and `templates/LICENSE` |
| `examples/` | Yes, for its fonts and icons |
| `studio/` | Yes. Its `LICENSE` is a copy of the root file, and `check_studio.mjs` compares the two |
| `examples/lereng/studio/` | Yes, for its own fonts and icons. The page needs `studio/` from the root |
| `examples/rantang/`, `examples/expenses/` | Contain no third-party files. Each page needs `studio/` from the root |
| `examples/raka-pos/studio/` | Yes |
| `examples/raka-pos/blueprint/` | Contains no third-party files. The page needs `studio/` from the root |
| `templates/` | Contains no third-party files. Its MIT-0 text is inside the folder |
| A client written by [the generator](CLIENT.md) | Needs none. Its runtime comes from `templates/client/`, under MIT-0 |
| The folder that [the command line](CLI.md) copies into a project | Yes, for Karsa, the studio's font and icons, the templates and UI UX Pro Max. `cli/test.mjs` compares them |
| `skills/`, `rules/`, `scripts/` or an example on its own | No Karsa license inside. Copy the root `LICENSE` too |
| `examples/index.html` with only `font.woff2` | No. Copy `font-license.txt` too |

## Gaps and open questions

1. **Raka's studio mark.** Its three stacked layers closely resemble the Buffer logo. The coordinates differ and the origin of the idea is not recorded. The owner should decide whether to redraw it.
2. **Invented product labels in Raka.** Pandan, Surya, Manis, Milko, Kopi and Mi Enak are demo labels. They were not compared with existing brands.
3. **Agent-written work.** Much of the text and code was produced by coding agents. How copyright applies to such work differs by country and is unsettled. It was not assessed.

## Names that belong to others

No Dota artwork, audio, icon or font file was found in the repository. The names and stories appear as text.

- [Brand exploration](BRANDING.md), [specialists](SPECIALISTS.md) and the trial records use Dota 2 hero names and summarize their stories, with links to Valve pages. The texts are written as summaries. They were not compared word for word with Valve's pages.
- Valve lists Dota, the Dota 2 logo and Defense of the Ancients among its trademarks on its [legal page](https://store.steampowered.com/legal/). Hero names are not on that list. That alone does not show that they are free to use.
- The skills karsa-oracle and karsa-invoker carry hero names and are the entry points for their work, see ADR-009 in the [decision log](DECISIONS.md). This makes hero names part of what users install.
- The README, the vision, the hero roles page and brand exploration state that Karsa claims no affiliation with Valve. Such a statement does not settle the question below.
- **Open.** The owner keeps the lore as a core concept. Before a public release, decide with qualified advice how hero names may appear in skill names, product naming and promotion.
- UI UX Pro Max, Figma, Storybook, Codex and Claude Code are named to describe sources, references or supported tools. The name Karsa itself has had no trademark search, as [brand exploration](BRANDING.md) records.

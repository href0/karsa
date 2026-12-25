# Licensing inventory

Checked on 25 December 2026 at revision 409d4b2 for [issue #22](https://github.com/href0/karsa/issues/22). This page records facts and open questions. It is not legal advice. The notices themselves are listed in [third-party notices](../THIRD_PARTY_NOTICES.md).

**The owner has not chosen a license for Karsa's own work.** Until that choice is recorded in the [decision log](DECISIONS.md), nothing in this repository states one.

## Redistributed files

These files come from someone else and are stored in this repository.

| Files | Origin and version | License and copyright line | Notice kept at | Evidence |
|---|---|---|---|---|
| `examples/lereng/studio/fonts/barlow-latin-{500,600,700}-normal.woff2` | [Barlow](https://github.com/jpt/barlow) 1.408, Latin subset from npm @fontsource/barlow 5.3.1 | OFL-1.1. Copyright 2017 The Barlow Project Authors | [barlow-license.txt](../examples/lereng/studio/fonts/barlow-license.txt) | Byte-identical to the package |
| `examples/lereng/studio/fonts/barlow-semi-condensed-latin-{500,600}-normal.woff2` | [Barlow](https://github.com/jpt/barlow) Semi Condensed 1.408, Latin subset from npm @fontsource/barlow-semi-condensed 5.3.1 | OFL-1.1. Copyright 2017 The Barlow Project Authors | [barlow-semi-condensed-license.txt](../examples/lereng/studio/fonts/barlow-semi-condensed-license.txt) | Byte-identical to the package |
| `examples/lereng/studio/fonts/geist-latin-wght-normal.woff2` | [Geist](https://github.com/vercel/geist-font) 1.800, variable Latin subset from npm @fontsource-variable/geist 5.3.1 | OFL-1.1. Copyright 2024 The Geist Project Authors | [geist-license.txt](../examples/lereng/studio/fonts/geist-license.txt) | Byte-identical to the package |
| `examples/raka-pos/studio/font.woff2`, also loaded by `examples/index.html` | [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans) 2.071, variable Latin subset from npm @fontsource-variable/plus-jakarta-sans 5.3.1 | OFL-1.1. Copyright 2020 The Plus Jakarta Sans Project Authors | [font-license.txt](../examples/raka-pos/studio/font-license.txt) | Byte-identical to the package |
| `examples/lereng/studio/icons.js`, 55 icons | [Lucide](https://lucide.dev/license) 1.96.0 | ISC. Copyright (c) 2026 Lucide Icons and Contributors. MIT for icons derived from Feather, Copyright (c) 2013-present Cole Bemis | [icons-license.txt](../examples/lereng/studio/icons-license.txt) | Shapes match lucide-static 1.96.0. Notice matches upstream |
| `examples/raka-pos/studio/icons.js`, 35 icons | [Lucide](https://lucide.dev/license) 0.468.0 | ISC. Lucide Contributors 2022, portions Cole Bemis 2013-2022 as part of Feather (MIT) | [icons-license.txt](../examples/raka-pos/studio/icons-license.txt) | Shapes match lucide-static 0.468.0. Notice matches upstream at that version. See gap 1 |

The license texts were compared with the upstream repositories on the same day. All seven font files carry their copyright line and license address in their own metadata. None of the three font projects declares a Reserved Font Name. The Geist repository has since moved its line to 2026. The line stored here matches the font file that is stored here.

`tools/uipro/package-lock.json` holds npm metadata and no package code. The renderer at the end of Raka's `icons.js` and the icon wrapper in Lereng are Karsa code.

## Used but not redistributed

| Material | Where it appears | License |
|---|---|---|
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill), npm ui-ux-pro-max-cli 2.15.0 | Installed by the [adapter](UPSTREAM.md) into an ignored folder. Its MIT text is [stored here](../licenses/ui-ux-pro-max-MIT.txt) and copied into the installation | MIT. Copyright (c) 2024 Next Level Builder. See note below |
| The other 22 packages in the adapter's npm lock | Installed with npm in a temporary folder | 21 MIT, 1 ISC (signal-exit). The lock agrees with the npm registry |
| Google Fonts and Phosphor catalog data | Inside the UI UX Pro Max installation | Not reviewed. Check before copying any of it into Karsa |
| Georgia and Arial | Named as system fonts in Raka | Not bundled |
| Redocly CLI, Ajv, Chromium | Mentioned as review tools | Not bundled |

**UI UX Pro Max note.** The README inside the 2.15.0 npm package says CC-BY-NC-4.0. Its package metadata, the npm registry and the repository's LICENSE file say MIT. The repository changed to MIT in 363cd89 on 5 December 2025 and corrected that README line in b2ac9b2 on 6 September 2026, after 2.15.0 was published. The npm package contains no root license file, so keep the stored copy. A search for shared runs of eight words found only generic markup, imports and contrast wording in Karsa. No copied passage was found.

## Karsa's own files

Everything else was written for this repository by the owner or by coding agents working for the owner (Claude, and Codex in earlier rounds). The history has no other contributor.

| Area | Content |
|---|---|
| `skills/karsa-*`, `rules/`, `templates/` | Instructions and starter files that users are invited to copy |
| `scripts/`, `examples/**/*.{js,mjs,css,html}` except the files above | Code and prototypes |
| `docs/`, root Markdown, `examples/**/spec`, contracts and fixtures | Documentation and synthetic data |
| `docs/trials/` | Prompts, scores and model output from the role evaluations |
| Gear drawings in Lereng, product drawings in Raka, both studio marks | Inline SVG written in the source. None of its fixed paths matches a path in Lucide or Simple Icons. See gaps 2 and 3 |
| `examples/lereng/preview.jpg` | Screenshot of the Lereng studio. It shows the fonts and icons listed above |

## What a redistributor must keep

- **Fonts.** Ship the copyright line, the license notice and the OFL text with each font. Fonts stay under the OFL and may not be sold by themselves. Pages, screenshots and other works made with them are not covered by the OFL. See the [OFL FAQ](https://openfontlicense.org/ofl-faq/), questions 1.3, 1.13 and 1.20.
- **Icons.** Ship the ISC notice, and the MIT notice for icons that come from Feather.
- **UI UX Pro Max.** Ship the MIT notice with copies or substantial portions.
- **Any project license** covers Karsa's own files only. It does not replace the terms above.

## Packaging check

`git archive` of this branch was compared with the table above. There is no published package yet, so repeat this when the CLI in [#18](https://github.com/href0/karsa/issues/18) defines one.

| Copied unit | Third-party notices present |
|---|---|
| Whole repository | Yes |
| `examples/` | Yes, for its fonts and icons |
| `examples/lereng/studio/` | Yes |
| `examples/raka-pos/studio/` | Yes, except the Feather MIT text in gap 1 |
| `templates/`, `skills/`, `rules/` | Contain no third-party files |
| `examples/index.html` with only `font.woff2` | No. Copy `font-license.txt` too |

## Gaps and open questions

1. **Feather notice in Raka.** Raka's notice names Feather as MIT but does not include the MIT text. Lucide published it that way at 0.468.0 and added the full text later. Ten of Raka's icons are on Lucide's current Feather list: check, chevron-left, chevron-right, maximize, minus, moon, plus, search, trash-2 and x. The text is in Lereng's notice, so the whole repository has it. A copy of the Raka studio alone does not. Add it to Raka's `icons-license.txt` when no other branch is changing that studio.
2. **Raka's studio mark.** Its three stacked layers closely resemble the Buffer logo. The coordinates differ and the origin of the idea is not recorded. The owner should decide whether to redraw it.
3. **Invented product labels in Raka.** Pandan, Surya, Manis, Milko, Kopi and Mi Enak are demo labels. They were not compared with existing brands.
4. **First Raka import.** Raka arrived in 08fe659 as a finished prototype. [References](REFERENCES.md) calls it an independent worked example. The owner should confirm that it holds nothing from a client or employer.
5. **Agent-written work.** Much of the text and code was produced by coding agents. How copyright applies to such work differs by country and is unsettled. It was not assessed.

## Names that belong to others

No Dota artwork, audio, icon or font file was found in the repository. The names and stories appear as text.

- [Brand exploration](BRANDING.md), [specialists](SPECIALISTS.md) and the trial records use Dota 2 hero names and summarize their stories, with links to Valve pages. The texts are written as summaries. They were not compared word for word with Valve's pages.
- Valve lists Dota, the Dota 2 logo and Defense of the Ancients among its trademarks on its [legal page](https://store.steampowered.com/legal/). Hero names are not on that list. That alone does not show that they are free to use.
- Pull request #35 would add skills named karsa-oracle and karsa-invoker. This makes hero names part of what users install.
- Brand exploration states that no affiliation with Valve is intended. The README carries no such statement.
- **Open.** The owner keeps the lore as a core concept. Before a public release, decide with qualified advice how hero names may appear in skill names, product naming and promotion.
- UI UX Pro Max, Figma, Storybook, Codex and Claude Code are named to describe sources, references or supported tools. The name Karsa itself has had no trademark search, as [brand exploration](BRANDING.md) records.

## Decision for the owner

Two answers are needed. Which license covers Karsa's own work, and what applies to files that users copy out of `templates/` or produce with the skills.

| Option | For people who use Karsa | For files they copy from templates |
|---|---|---|
| MIT | Use, change and sell. Keep the copyright and license notice | The notice travels with substantial copies |
| Apache-2.0 | As MIT, with an explicit patent grant. State changes and keep NOTICE content | The same duties travel with copies |
| MIT, with MIT-0 for `templates/` | As MIT | No notice needed |
| MPL-2.0 | Changed Karsa files stay open when distributed. Other files may use other terms | Copied template files stay under MPL |
| AGPL-3.0 | Distributed or hosted derivatives must share source under the same license | Copies may bring the same duty into a user's project |
| No license | GitHub users can view and fork. No general permission to use or change | The README invites copying, but no permission is stated |

The third-party files keep their own licenses under every option. Sources: [choosealicense.com](https://choosealicense.com/licenses/), its page on [no license](https://choosealicense.com/no-permission/) and the OSI text of [MIT-0](https://opensource.org/license/mit-0).

After the choice, add the license file, record the decision in the [log](DECISIONS.md), state the coverage of templates and output in the README, and update the contribution terms.

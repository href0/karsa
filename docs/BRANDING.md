# Brand exploration · Karsa

**Paused on 25 December 2026.** Karsa stays the working name. Agent roles built from Dota 2 lore are a settled product concept under [ADR-009](DECISIONS.md). This page is about the product name and look. Earlier suggestions below remain exploratory. No name, domain, tagline, logo or migration has been approved.

## Earlier finalists · Oracle and Arc Warden

The owner reviewed Invokarsa, Maguspec, Fatespec, Zetflux and Spekarsa on 25 December 2026. None clicked. The owner then asked for a deeper search across the six philosophical heroes, with Oracle as the most promising story and Arc Warden close behind. These names start from the idea in the lore and use a word that already means it.

| Name | Hero and idea | What the word means | Tagline sketch |
|---|---|---|---|
| Prefata | Oracle. Nerif's prophecies shape the future instead of only predicting it | Latin prae, before, and fata, a prophetic pronouncement or oracle. Shares its root with preface and fate | Say it before you build it. |
| Adirupa | Arc Warden. A mind existed before the universe and its fragments | Sanskrit ādi, first, and rūpa, form. Monier-Williams glosses it as first appearance. Indonesian adi- also means superior | The first form, before the first line of code. |

Both had .com, .id and .dev unregistered and no npm package on 25 December 2026 at 03:13 UTC. Two cautions apply. Ayurvedic texts use ādirūpa for the first symptom of a disease, and Adirupa is a given name in India. Romanian readers may see Prefata as their word for preface.

**Lore correction.** Zet did not create the world. [Valve's text](https://www.dota2.com/workshop/requirements/arc_warden) describes a primordial mind that was scattered while the universe came into being. Zet is the third fragment and seeks unity.

**A local parallel.** In the legend of Aji Saka, two loyal messengers receive conflicting orders and both die. He then creates the Javanese script in their memory. The story fits two agents working from different instructions. Caraka, messenger, is registered everywhere. Dwicaraka, two messengers, is free but heavy to say.

## Earlier names and their availability

Checked on 25 December 2026 between 03:01 and 03:15 UTC. Domains were looked up in the registries through RDAP for .com, .id and .dev. karsa.com, karsa.id and karsa.dev returned as registered, and random strings returned as unregistered. An unregistered domain can still be reserved or sold at a premium. Trademarks were not checked.

- **All three free, npm free, not chosen:** Invokarsa, Maguspec, Fatespec, Zetflux, Spekarsa, MagusKit, Rekalar, RekaSpec, RearmKit, Cymurri.
- **.com taken, .id and .dev free:** ThirdWill, Zetform, Nerif, Trivoke, ThirdShard, Wexort, Foreform, Prekoda, BeforeCode, Urbild, Edikta, Nalarupa, Namarupa.
- **.com and .id taken:** Rekarupa, Prakata, Suratan, Jangka, Arketipe, Kelir, Pranala.

**Migration size.** On this date the name appears in 38 tracked files, including 14 skill folders and 45 repository URLs. The repository has no stars, forks, releases or tags, and nothing is published on npm. Requirement IDs such as KA-01 can stay as they are.

## Resume here · the thought before the split

The owner wants a name with a story, preferably a subtle reference a Dota player might recognize. The owner first mentioned Spectre, then Rubick the Grand Magus, then narrowed the philosophical candidates to **Invoker, Oracle, Rubick, Enigma, Tinker and Arc Warden**. None of the proposed names has clicked yet. The rankings below were assistant suggestions, not owner votes.

The last proposal was to go one step earlier than Arc Warden and explore **the primordial mind** as the origin of the brand. This question is still unanswered.

> Before frontend, backend, database, infrastructure or interface exist, the product is one idea. As people and agents develop different parts of it, what keeps their understanding of that idea intact?

There are two distinct stories to compare in the next session.

- **Origin.** One intention becomes many forms. A brief becomes a product specification, a component showcase, a prototype, an architecture, contracts and tests. The primordial mind represents the time before those forms diverge.
- **Alignment.** Many independent efforts remain coherent. Zet represents the work of reconciling interpretations after the split. A shared API contract lets frontend and backend work in parallel. A checkpoint preserves decisions when work moves from Codex to Claude Code.

Use the Raka POS example to test the story. A cashier, a warehouse operator and a developer may all see a different view of one order. Each view must preserve the fact that a shipped order can still be unpaid. This is what a shared specification protects.

**Earlier discussion prompt** — Ask which promise should lead, origin or alignment. Consider a third option, Oracle's idea that describing a future helps shape it. Develop a few distinctive names from the chosen story. Avoid repeating a long list of suffix variations. Keep the Indonesian meaning of Karsa in play. Do not rename the repository during exploration.

Suggested prompt in Indonesian:

> Lanjutkan diskusi brand Karsa dari docs/BRANDING.md. Mulai dari Primordial Mind, lalu bandingkan dengan Zet dan makna Karsa sebagai kehendak. Cari nama yang punya cerita, enak diucapkan dan dipakai di CLI. Jangan rebrand dulu.

## Why the name is open again

The first working title was ui-ux-starter. The original goal was to see components, states and artboards before writing application code. UI UX Pro Max informed the visual workflow. The scope expanded to product planning, architecture, contracts, testing and handoff between developers and agents. See [vision](VISION.md) and [references](REFERENCES.md).

Rekarupa captured the visual origin. Karsa was chosen for its sense of will or intention, short spelling and room for growth. The owner later reported that karsa.id and karsa.com were taken. [Karsa.app](https://karsa.app/) also presented an AI automation product for a similar developer audience. These findings reopened naming before deeper investment.

Aim for a memorable name, ideally 5–9 letters, easy to pronounce in Indonesian and internationally, easy to type in lowercase and broad enough for an open-source toolkit, CLI, studio, gallery and possible standalone product. The length is a preference. Test the spoken name, a repository slug, a package name, a skill prefix and commands like `<name> init`, `<name> design` and `<name> handoff`. Commands here are naming sketches.

## Dota lore and product interpretations

The linked Valve biographies are the lore references. The mappings are creative interpretations. Agent roles take their stories from these heroes, see [hero roles](SPECIALISTS.md). No affiliation with Valve is claimed. Whether the product name or visual identity should also refer to Dota is not decided.

### Arc Warden · Zet

The owner recalled Arc Warden as a possible creator of the world. [Valve's account](https://www.dota2.com/workshop/requirements/arc_warden) describes a primordial consciousness that broke into fragments as the universe came into being. Radiant and Dire were two opposing fragments. Zet was a third fragment that sought unity and bound the other two in a celestial prison orbiting an existing world. The prison later shattered. The story does not identify Zet as the sole creator. “Primordial Mind” is our shorthand for that earlier consciousness.

The most meaningful connection to the old name is **ThirdWill**. “Third” evokes Zet, and “Will” retains the meaning of Karsa. ThirdShard emphasizes fragmentation. Zetform emphasizes giving a thought a tangible shape. The Tempest Double association also suggested parallel work. Frontend and backend are complementary disciplines, not opposing factions.

### The other five philosophical candidates

| Inspiration | Lore or mechanic | Meaning for the toolkit |
|---|---|---|
| [Oracle · Nerif](https://www.dota2.com/workshop/requirements/oracle) | His predictions appear to influence what comes to pass. | Discovery and specifications make a possible future concrete. Show the outcome before implementation. |
| [Invoker](https://www.dota2.com/workshop/requirements/invoker) | A master of memory and complex spells. [Invoke](https://www.dota2.com/hero/invoker/) combines Quas, Wex and Exort. | Combine product, design and engineering. Preserve useful knowledge between sessions. Trivoke is the strongest expression of this idea from the earlier discussion. |
| [Rubick · Grand Magus](https://www.dota2.com/workshop/requirements/rubick) | Rubick learns and replicates others' magic. The Insubstantial Eleven award the title. The account does not establish an absolute power ranking. | Adopt upstream skills, evaluate them and compose them into a workflow. UI UX Pro Max is the concrete example. Preserve provenance and licenses. |
| [Enigma](https://www.dota2.com/workshop/requirements/enigma) | A mysterious force associated with the void and gravity. Origin stories are uncertain. | A singularity suggests a shared center for scattered requirements, context and contracts. |
| [Tinker · Boush](https://www.dota2.com/workshop/requirements/tinker) | A rational investigator and inventor. Rearm suggests reuse. | Build repeatable generators, validation and automation that make the process reproducible. |

An earlier sketch assigned Oracle to discovery, Invoker to knowledge, Rubick to the skill registry, Enigma to shared context, Tinker to tooling and Arc Warden to coordination. It helped the name search and is superseded for agent roles by the [ownership map](SPECIALISTS.md#ownership-map), where Enigma has no role.

### Earlier direction · Spectre

[Mercurial the Spectre](https://www.dota2.com/hero/Spectre) inspired the idea of multiple manifestations of one identity. The beginning of “Spectre” suggests “specification”. Spekarsa combined that sound with Karsa. A proposed visual direction used layered translucent geometry, violet and lavender on charcoal.

## Last shortlist

| Candidate | Story | Tagline sketch |
|---|---|---|
| ThirdWill | The third fragment and the will behind Karsa | One vision. Many possibilities. One will. |
| Zetform | Unity given tangible form | From a single thought to a complete system. |
| Nerif | Oracle shapes what comes next | Define what comes next. |
| Trivoke | Three elements become one workflow | Three disciplines. One workflow. |
| ThirdShard | Reconcile separate pieces | Bring every fragment together. |
| Maguspec | Magus and specification share an S | Master the craft. Define before you build. |
| Wexort | Wex and Exort, a subtle player reference | Invoke your next project. |
| Foreform | Give the product form before building | Explore the result before implementation. |

Earlier favorites included Spekarsa, MagusKit, Prekoda, Rekalar, RekaSpec, BeforeCode and Rekarupa. MagusKit suited a future skill registry. Maguspec suited specification-driven development. “Cast” and “invoke” were possible names for an orchestration command. BeforeCode and Prekoda emphasized everything before the first line of code. The first Karsa tagline was “Think. Design. Define. Build.”

Visual sketches included three colored elements for Invoker and a modular geometric mark for Rubick using lime #84CC16, violet #8B5CF6, dark #0C1017, surface #171D27 and text #F1F5F9. Use original artwork. No assets or palette were adopted.

## Candidate archive

These are brainstorming notes. Proposed word blends are creative associations, not established etymologies or verified names.

- **Early developer toolkit:** DesignForge, InterfaceKit, DesignSpec, Framebase, DraftUI, DesignPilot, UIBlueprint, Prebuild, SpecForge, BeforeCode, ZeroCommit, ProjectZero, SpecFlow, DevPrelude, BuildSpec, FirstDraft, SpecKitten, BlueprintOS, Preflight, SpecCanvas.
- **Early Indonesian roots:** Rupa, Rangka, Reka, Tata, Pola, Raut, Kanvas, Prarupa, Rekarupa, Tatarupa, Prakarsa, Rancang, Cikal, Purwa, Wujud, Nalar, Laras, Gatra, Karsa, Teras, Padu, Rintis.
- **Early coined names:** Forma, Artora, Framora, Pixora, Layora, Mokara, Visora, Canvra, Strata, Draflo, Archora, Specora, Planora, Structra, Formiq, Arqiva, Synara, Foundra, Incepta, Orkesa, Karsana, Prakara, Rancana, Nalaris, Nara, Orka, Arka, Nexa, Kora, Reva, Prava.
- **After the domain conflict:** Rekalar, Rangkarsa, Rekanalar, Ciptara, Rancana, Prawujud, Rekacipta, Rangkit, Nalareka, Prakarya, RekaSpec, RancangKit, Specora, Specraft, Prekoda, Draftbase, Archkit, Specseed, Formaplan, DevPurwa, Rekivo, Nalore, Arqeno, Pravora, Krevia, Renvio, Forqia, Vireka, Orvexa, Narevo.
- **Spectre:** Spekarsa, Spectra, Spektral, Spektara, Specura, Mercura, Spekarya, Spectiv, Specveil, Spektra.
- **Invoker:** Invoka, Invora, Invoq, Quasra, Wexort, Exora, Quvex, Invokraft, Trivoke, Invokarsa, Quascore, Exort, Sempira. Other cues included Quas and Sempiternal Cantrap.
- **Rubick and Grand Magus:** Magus, MagusKit, Maguspec, Magora, Magistra, Magnium, Magivra, Magusry, Maginex, Magnara, Magivoke, Magusflow, Rubiq, Ruvik, Rubrix, Rubika, Rubiqo, Rubivex, Rubikarya, Rubinara, Rubitect, Rubiforge, Eleven.
- **Magic and local roots:** Spellforge, Spellbase, Spellcraft, Spellkit, Grimoire, Grimora, Arcanum, Arcanix, Arcanora, Arcaforge, Arcavex, Arcaspec, Codemagus, Runespec, Magarsa, Magikarsa, Rekamagi, Arkanalar, Mantraka, Mantrasa, Arkarsa, Rekantra, Mantraksa, Aksaramagi.
- **Arc Warden:** Zet, Zetcore, Zetform, Zetflux, Zetcraft, Zetwise, Zetmind, Zetbase, Zetara, ThirdShard, ThirdWill, OneArc, Arcseed, Tempest, Primordial.
- **Oracle:** Nerif, Nerift, Neriva, Nerion, Oracraft, Oraspec, Foreform, Forecode, Fatespec, Fateweave, Cymurri.
- **Other heroes and items:** Oracra, Tinkra, Enigra, Morphiq, Chroniq, Visara, Arcvex, Weavra, Tinkara, Phantra, Appara, Aghara, Aghanim, Sceptra, Aegira, Runara, Arkana, Vortera, Mantora, Daelus, Octara, Radiara, Ethereka, Eidolon, Eidolyn, Voidseed, Singulark, Rearm, RearmKit, Boush.

## Checks before committing to a name

Earlier searches flagged potential overlaps with [Zetara](https://zetara.app/), [Spectara](https://www.spectara.ai/), [Wexora](https://www.wexora.io/) and an AI specification tool called SpecRune. Treat these as leads to recheck. No candidate has been cleared. Search silence is not evidence of availability.

1. Shortlist up to three names. Test spelling, pronunciation, Indonesian and English associations, CLI readability and relevance beyond UI.
2. Separately verify .com, .id and .dev at a registrar, npm package and binary names, GitHub projects and similar software. Record dated evidence and uncertainty.
3. Check trademark and character-name conflicts in intended markets. Prefer original wording and visuals. Avoid suggesting endorsement.
4. Ask the owner to select the name before any migration. Then inventory repository URLs, package and skill names, symlinks, docs, examples, issue references and compatibility aliases. Preserve the Git history and third-party notices.

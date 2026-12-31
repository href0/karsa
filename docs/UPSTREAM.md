# Upstream policy

[UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) by Next Level Builder is Karsa's design reference. Supported clients are Codex and Claude Code. Python 3.10+, Node 20+, npm and relative directory symlink support are needed for provisioning. In a project set up with [the command line](CLI.md) the commands below start with the toolkit folder.

Default CLI init/update provisions the exact project pin, using the npm cache when available, without querying latest or upgrading. Explicit --no-upstream allows core nonvisual/offline setup; it does not remove a previous install or establish readiness. Standalone install outside init requires owner authorization; sync always needs explicit upgrade authorization. No global install or personal configuration changes.

## Commands

| Command | Behavior |
|---|---|
| `python3 scripts/uipro.py install` | Reproduce the locked release, or reuse a valid existing payload and repair missing native aliases without npm. An uncached pin can need network. Exit 0 only when local readiness is verified; nonzero on failure. No freshness claim. |
| `python3 scripts/uipro.py check` | Read-only, offline local readiness: validate lock, marker/digest, required skill/search/data/license and both native paths. Exit 0 for valid pin, nonzero for missing, mismatched, modified/unmanaged or unusable source/aliases. Does not query npm. |
| `python3 scripts/uipro.py freshness` | Independent fresh npm latest lookup; exit 0 if the pin matches latest, nonzero if different or unavailable. DNS/registry failure means freshness unknown, not local unreadiness. Run check separately. |
| `python3 scripts/uipro.py sync` | Explicit upgrade only: resolve npm latest, stage both agent templates, test search, install one shared skill and refresh pin pair if necessary. |
| `python3 scripts/uipro.py remove --dry-run` | Preview removal of exact managed aliases and validated generated payload; omit --dry-run to remove. Modified/unmanaged files are kept. The project CLI remove runs this before core removal. |

Latest means the npm latest tag of [ui-ux-pro-max-cli](https://www.npmjs.com/package/ui-ux-pro-max-cli) at lookup time. GitHub main may not have shipped. Avoid the older uipro-cli package. The current locked version is 2.15.0; the exact integrity is in the lock, not inferred from the version.

## How the adapter works

1. Read the exact dependency in [package.json](../tools/uipro/package.json) and integrity metadata in [package-lock.json](../tools/uipro/package-lock.json). Isolated staging disables npm lifecycle scripts; the upstream executable and dependencies still run as code. npm ci prefers cached packages and validates lock integrity.
2. Run both agent templates using the pinned npm CLI with --offline in separate staging directories. Select only ui-ux-pro-max, normalize the equivalent agent-path references and heading, compare the trees, run a deterministic search probe and retain the license. Do not publish if either template differs.
3. Publish one ignored canonical skills/ui-ux-pro-max directory with a marker recording package, integrity and content digest. In the checkout, existing relative agent links resolve to it. In initialized projects, both native skill directories contain relative directory aliases to the canonical toolkit source so upstream's native-relative script paths also work. Verify the paths, not just the marker. No additional Karsa skill or duplicated data. The 17 Karsa entries remain managed by the core manifest; adapter ownership is separate (exact generated alias target and validated payload marker/digest).
4. Existing valid pinned payloads are reused even when registry is unavailable; missing aliases are repaired locally. Incorrect or unmanaged native entries are refused, not replaced. Modified canonical content is refused. An unavailable pin leaves core setup and any previous valid install intact; rerun init after resolving the prerequisite. Normal errors roll back the staged publish; run one install/sync at a time. If forcibly interrupted mid-staging, preserve any staging backup until the prior valid payload and lock pair are recovered; rerun init when coherent.
5. On authorized sync, review the manifest and lock together, recheck [the upstream license](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/blob/main/LICENSE) and notices before committing changed pins. Generated content remains untracked. Roll back by restoring the reviewed earlier pin pair and running install. Do not run raw upstream init in Karsa or elsewhere as a replacement for the adapter.

If a native alias is wrong or another tool owns the path, move it aside only after reviewing it. If the filesystem cannot create directory symlinks, provisioning reports failure, not success; use a supported filesystem or explicitly opt out for nonvisual setup. The marker detects edits, not an independent security attestation. Do not trust arbitrary sibling installations.

## Verification and visual prerequisite

```sh
python3 scripts/uipro.py check
python3 -B skills/ui-ux-pro-max/scripts/search.py "<product type, audience, platform and mood>" --design-system -p "<project>"
python3 -B skills/ui-ux-pro-max/scripts/search.py "<closest product type, by its exact name>" --domain product -n 1
python3 -B skills/ui-ux-pro-max/scripts/search.py "<product type> dashboard admin daily-use app, not landing page, <mood>" --domain style
python3 -B skills/ui-ux-pro-max/scripts/search.py "<the same words>" --domain color
python3 -B skills/ui-ux-pro-max/scripts/search.py "<the same words>" --domain typography
python3 -B skills/ui-ux-pro-max/scripts/search.py "<main task and platform>" --domain ux
```

The `--design-system` pattern always comes from the upstream landing-page table. For an app that people use every day, Karsa records it as rejected and takes the direction from the product type row and the separate searches, as [the query recipe](../skills/karsa-upstream/SKILL.md#query-from-the-brief) says.

Follow [karsa-upstream](../skills/karsa-upstream/SKILL.md): before rendering a design, gallery, design system or upstream-dependent work, verify local pin, read the canonical upstream skill and run or reuse relevant task-specific search evidence. Report version, freshness, recommendations and limitations. Critical review of suggestions and existing approvals remain required. Missing/unusable evidence blocks the affected visual output unless the owner expressly authorizes independent/provisional fallback. Unknown remote freshness alone does not block local pinned use. Pre-init consultation, lightweight inline exploration, nonvisual work and read-only observation require no automatic setup or remote lookup. A native path check cannot establish actual client discovery or model compliance.

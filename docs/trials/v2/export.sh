#!/usr/bin/env bash
# Export a runner copy for the v2 specialist evaluation without trial material.
# Usage: bash docs/trials/v2/export.sh REVISION DEST
set -euo pipefail
rev="$1"; dest="$2"
[ -e "$dest" ] && { echo "refusing to overwrite $dest" >&2; exit 1; }
mkdir -p "$dest"
git -C "$(dirname "$0")/../../.." archive "$rev" | tar -x -C "$dest"
git -C "$(dirname "$0")/../../.." rev-parse "$rev" > "$dest/REVISION"
rm -f "$dest/docs/SPECIALIST_TRIALS.md" "$dest/docs/SPECIALISTS.md"
rm -rf "$dest/docs/trials"
grep -v 'trial protocol' "$dest/skills/README.md" > "$dest/skills/README.md.tmp"
mv "$dest/skills/README.md.tmp" "$dest/skills/README.md"
if grep -rIl -e 'SPECIALIST_TRIALS' -e 'docs/trials' -e 'KEY.md' "$dest" >/dev/null; then
  echo "trial references remain:" >&2; grep -rIl -e 'SPECIALIST_TRIALS' -e 'docs/trials' -e 'KEY.md' "$dest" >&2; exit 1
fi

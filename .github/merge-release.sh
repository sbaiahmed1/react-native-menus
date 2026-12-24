#!/usr/bin/env bash
set -euo pipefail

# Only the tag's original commit was verified against npm. Never push a tag.
test "$(git branch --show-current)" = main
test "$(git rev-parse "refs/tags/v$VERSION^{commit}")" = "$RELEASE_COMMIT"
if git merge-base --is-ancestor "$RELEASE_COMMIT" HEAD; then
  echo "v$VERSION is already on main."
  exit 0
fi

git merge --ff --no-edit -m "chore: merge release v$VERSION" "$RELEASE_COMMIT"
test "$(jq -r .version package.json)" = "$VERSION"
grep -Fq "[$VERSION]" CHANGELOG.md
git push origin HEAD:refs/heads/main

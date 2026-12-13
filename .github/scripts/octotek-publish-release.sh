#!/usr/bin/env bash
# Publishes the release once one platform's installer is uploaded, so Mac and Windows ship
# independently. Only marks it latest when no newer release is already out.
# Env: GH_TOKEN, GITHUB_REPOSITORY, VERSION, KEY, UPSTREAM, PLATFORM
set -euo pipefail

# The product name lives in src/shared/branding/brand.json.
product="$(node -p "const b = require('./src/shared/branding/brand.json'); b.productName + (b.trademark || '')")"

tag="v$VERSION"
latest_tag="$(gh release view --repo "$GITHUB_REPOSITORY" --json tagName --jq .tagName 2>/dev/null || true)"
newest="$(printf '%s\n%s\n' "${latest_tag#v}" "$VERSION" | sed '/^$/d' | sort -V | tail -n1)"
if [ "$newest" = "$VERSION" ]; then
  latest_flag=--latest
else
  latest_flag=--latest=false
  echo "::notice::$latest_tag is newer than $tag; publishing $tag without marking it latest."
fi

gh release edit "$tag" --repo "$GITHUB_REPOSITORY" --draft=false "$latest_flag" \
  --title "$product $VERSION" \
  --notes "$product build of upstream Orca https://github.com/stablyai/orca/commit/$UPSTREAM

Build key: $KEY"
echo "Published $tag after the $PLATFORM build."

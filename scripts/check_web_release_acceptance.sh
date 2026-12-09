#!/usr/bin/env bash
set -euo pipefail

receipt=.github/web-release.json
if [[ ! -e "$receipt" ]]; then
  echo 'ready=false' >> "$GITHUB_OUTPUT"
  echo '::notice::CD BLOCKED：等待经审查的五项 Web 发布验收回执'
  printf '### CI PASS · CD BLOCKED\n\n等待经审查的五项 Web 发布验收回执。\n' >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi

version="$(git show HEAD:VERSION)"
if ! jq -e --arg version "$version" '
  (.tested_sha | strings | test("^[a-f0-9]{40}$")) and
  (.mod_version | strings | . == $version and test("^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)(-(alpha|beta|rc)\\.[1-9][0-9]*)?$")) and
  (.gates as $g | all(["gameplayLegality", "pacing", "endgame", "postEndgame", "saveCompatibility"][];
    $g[.].status == "PASS" and ($g[.].evidence | strings | test("^https://[^[:space:]]+$"))))
' "$receipt" >/dev/null; then
  echo '::error::BLOCKED：版本、受测 SHA 或五项游戏验收证据不完整'
  exit 1
fi

tested_sha="$(jq -r .tested_sha "$receipt")"
git merge-base --is-ancestor "$tested_sha" HEAD
if ! git diff --quiet "$tested_sha" HEAD -- index.html src modules public .nojekyll VERSION LICENSE MOD-LICENSE NOTICE.md \
  crates/oreki-core scripts/check_mod_version.py scripts/prepare_tauri_assets.py .github/workflows/oreki-core-ci.yml; then
  echo '::error::BLOCKED：候选部署内容与五项验收所测版本不同'
  exit 1
fi
echo "version=$version" >> "$GITHUB_OUTPUT"
echo 'ready=true' >> "$GITHUB_OUTPUT"

#!/usr/bin/env bash
set -euo pipefail

event="${1:?缺少 GitHub 事件名}"
run_game=false
run_browser=false
while IFS= read -r -d '' path; do
  case "$path" in
    wiki/*|.github/workflows/wiki-ci.yml) continue ;;
  esac
  run_game=true
  if [[ "$event" != pull_request ]]; then
    run_browser=true
    continue
  fi
  case "$path" in
    docs/*|reports/*|AGENTS.md|archive/项目暂停记录.md|WEB_ANDROID_DIFFERENCES.md|README.md|CHANGELOG.md|LICENSE|MOD-LICENSE|NOTICE.md)
      ;;
    *) run_browser=true ;;
  esac
done

printf 'run_game=%s\nrun_browser=%s\n' "$run_game" "$run_browser"

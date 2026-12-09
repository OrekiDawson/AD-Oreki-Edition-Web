#!/usr/bin/env bash
set -euo pipefail

classifier="$(dirname "$0")/../classify_web_ci_paths.sh"

check_paths() {
  local event="$1" expected_game="$2" expected_browser="$3" result
  shift 3
  result=$(printf '%s\0' "$@" | bash "$classifier" "$event")
  [[ "$result" == "run_game=$expected_game"$'\n'"run_browser=$expected_browser" ]] || {
    printf '路径分类不符：%s / %s\n实际输出：%s\n' "$event" "$*" "$result" >&2
    exit 1
  }
}

check_paths pull_request false false 'wiki/content/开始游玩.md' wiki/quartz.config.ts
check_paths push false false 'wiki/content/开始游玩.md'
check_paths pull_request false false .github/workflows/wiki-ci.yml
check_paths pull_request false false .github/workflows/windows-client-ci.yml scripts/test_windows_installer.ps1
check_paths push false false src-tauri/src/lib.rs .github/workflows/android-client-ci.yml scripts/verify_android_candidate.py
check_paths push false false wiki/content/index.md src-tauri/icons/icon.ico
check_paths push true true src-tauri/src/main.rs scripts/prepare_tauri_assets.py
check_paths pull_request true true src-tauri/Cargo.lock
check_paths pull_request true true src-tauri/tauri.conf.json
check_paths pull_request true false wiki/content/index.md README.md
check_paths push true true wiki/content/index.md README.md
check_paths pull_request true true wiki/content/index.md src/game.js
check_paths pull_request true true crates/oreki-core/Cargo.toml
check_paths pull_request true true 'wiki-old/index.html'

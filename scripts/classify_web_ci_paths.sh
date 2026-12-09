#!/usr/bin/env bash
set -euo pipefail

event="${1:?缺少 GitHub 事件名}"
run_game=false
run_browser=false
while IFS= read -r -d '' path; do
  case "$path" in
    # 保守排除明确属于其他产品的路径。Tauri 清单、锁文件、配置和资源准备
    # 仍参与共享核心的制品校验，故不能按 src-tauri/ 整目录排除。
    wiki/*|.github/workflows/wiki-ci.yml|.github/workflows/windows-client-ci.yml|.github/workflows/android-client-ci.yml|\
    src-tauri/src/*|src-tauri/capabilities/*|src-tauri/icons/*|src-tauri/build.rs|src-tauri/README.md|\
    scripts/package_windows_candidate.ps1|scripts/test_windows_installer.ps1|scripts/verify_android_candidate.py|\
    scripts/tests/test_android_candidate.py) continue ;;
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

#!/usr/bin/env bash
# 从 Wiki 根目录执行，输出可供浏览器验证的独立 Quartz 站点。
set -euo pipefail

target="${1:?必须指定新的 Quartz 构建目录或 --source-only}"
if [[ "$target" != --source-only ]] && [[ -e "$target" || -L "$target" || ! -d "$(dirname -- "$target")" ]]; then
  printf '构建目录必须尚未存在，且其父目录必须存在：%s\n' "$target" >&2
  exit 1
fi

node --check scripts/ai/daily-guard.mjs
node --check scripts/ai/lib.mjs
node --check scripts/ai/sync.mjs
node --check scripts/acceptance.cjs
bash -n scripts/verify-https.sh
node --test --test-concurrency=1 scripts/tests/https-监控.test.mjs scripts/tests/wiki-paths.test.mjs

for check in translation fonts title-length motion; do
  node "scripts/check-$check.mjs"
done
for check in archive public-links public-audit-leaks mod-terminology cjk-spacing; do
  node "scripts/check-$check.mjs"
done
if [[ "$target" == --source-only ]]; then exit 0; fi

bash scripts/bootstrap-quartz.sh "$target"
cd -- "$target"
npm ci
node quartz/bootstrap-cli.mjs plugin install --from-config
node scripts/check-content.mjs
node scripts/check-navigation.mjs
node quartz/bootstrap-cli.mjs build
node scripts/preserve-alias-fragments.mjs

for check in navigation archive public-links public-audit-leaks mod-terminology cjk-spacing title-length fonts; do
  node "scripts/check-$check.mjs" --built public
done
node scripts/verify-build.mjs

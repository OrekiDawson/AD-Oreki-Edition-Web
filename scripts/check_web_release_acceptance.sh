#!/usr/bin/env bash
set -euo pipefail

receipt=.github/web-release.json
if [[ ! -e "$receipt" ]]; then
  jq -n --arg sha "$WEB_SHA" --arg ci "$WEB_CI_RUN_ID" --arg run "$GITHUB_RUN_ID" \
    --arg attempt "$GITHUB_RUN_ATTEMPT" --argjson elapsed "$(( $(date +%s) - CD_STARTED_AT ))" \
    --arg retry "$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/workflows/deploy.yml" '
    {web_sha:$sha, web_ci_run_id:$ci, web_cd_run_id:$run, web_cd_run_attempt:$attempt,
     version:null, pages_deployment_id:null, artifact_sha256:null, ci_status:"PASS", cd_status:"BLOCKED",
     deployment_status:"NOT RUN", online_status:"NOT RUN", recovery_status:"NOT RUN",
     elapsed_seconds:$elapsed, reason:"missing_gameplay_acceptance_receipt", retry_url:$retry}
  ' > "$RUNNER_TEMP/web-delivery-receipt.json"
  echo 'ready=false' >> "$GITHUB_OUTPUT"
  echo '::notice::CD BLOCKED：等待经审查的五项 Web 发布验收回执'
  printf '### CI PASS · CD BLOCKED\n\n等待经审查的五项 Web 发布验收回执。\n' >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi

if ! jq -e '
  (.tested_sha | strings | test("^[a-f0-9]{40}$")) and
  (.mod_version | strings | test("^[0-9A-Za-z][0-9A-Za-z.+_-]{0,63}$")) and
  (.gates as $g | all(["gameplayLegality", "pacing", "endgame", "postEndgame", "saveCompatibility"][];
    $g[.].status == "PASS" and ($g[.].evidence | strings | test("^https://[^[:space:]]+$"))))
' "$receipt" >/dev/null; then
  echo '::error::BLOCKED：版本、受测 SHA 或五项游戏验收证据不完整'
  exit 1
fi

tested_sha="$(jq -r .tested_sha "$receipt")"
git merge-base --is-ancestor "$tested_sha" HEAD
if ! git diff --quiet "$tested_sha" HEAD -- index.html src modules public .nojekyll LICENSE MOD-LICENSE NOTICE.md; then
  echo '::error::BLOCKED：候选部署内容与五项验收所测版本不同'
  exit 1
fi
echo "version=$(jq -r .mod_version "$receipt")" >> "$GITHUB_OUTPUT"
echo 'ready=true' >> "$GITHUB_OUTPUT"

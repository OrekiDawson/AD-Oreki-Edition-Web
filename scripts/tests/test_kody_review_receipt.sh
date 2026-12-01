#!/usr/bin/env bash
set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
selector="$root/scripts/select_kody_review_receipt.jq"
sha="0123456789abcdef0123456789abcdef01234567"

select_id() {
  jq -er --arg sha "$sha" -f "$selector" | jq -er '.id'
}

check() {
  local id=$1 conclusion=$2 status=${3:-completed} app=${4:-413034} head=${5:-$sha}
  printf '{"id":%s,"status":"%s","conclusion":"%s","head_sha":"%s","name":"Kody Code Review","app":{"id":%s,"slug":"kody-ai"}}' \
    "$id" "$status" "$conclusion" "$head" "$app"
}

run_case() {
  local name=$1 expected=$2 input=$3 actual
  actual="$(printf '%s' "$input" | select_id)" || {
    echo "FAIL: $name: no receipt selected" >&2
    return 1
  }
  if [[ "$actual" != "$expected" ]]; then
    echo "FAIL: $name: expected $expected, got $actual" >&2
    return 1
  fi
  echo "PASS: $name"
}

run_case "later skip does not erase successful review" 1 \
  "$(printf '[{"check_runs":[%s,%s]}]' "$(check 1 success)" "$(check 2 skipped | jq -c '.output={title:"Code Review Skipped",summary:"No changed files in this pull request."}')")"
run_case "later failure overrides successful review" 2 \
  "$(printf '[{"check_runs":[%s,%s]}]' "$(check 1 success)" "$(check 2 failure)")"
run_case "later cancellation overrides successful review" 3 \
  "$(printf '[{"check_runs":[%s,%s,%s]}]' "$(check 1 success)" "$(check 2 skipped)" "$(check 3 cancelled)")"
run_case "later in-progress review blocks previous success" 2 \
  "$(printf '[{"check_runs":[%s,%s]}]' "$(check 1 success)" "$(check 2 null in_progress)")"
run_case "unknown skip does not reuse previous success" 2 \
  "$(printf '[{"check_runs":[%s,%s]}]' "$(check 1 success)" "$(check 2 skipped)")"
run_case "confirmed no-change skips select the highest ID" 3 \
  "$(printf '%s\n' "$(check 2 skipped)" "$(check 3 skipped)" "$(check 1 skipped)" | \
    jq -cs '[{check_runs: map(.output={title:"Code Review Skipped",summary:"No changed files in this pull request."})}]')"
run_case "skip-only receipt remains explicit skip" 2 \
  "$(printf '[{"check_runs":[%s]}]' "$(check 2 skipped)")"
run_case "foreign app and different head are ignored" 1 \
  "$(printf '[{"check_runs":[%s,%s,%s]}]' "$(check 1 success)" \
    "$(check 2 failure completed 999)" \
    "$(check 3 failure completed 413034 1111111111111111111111111111111111111111)")"

unexpected="$(printf '[{"check_runs":[%s,%s]}]' \
  "$(check 1 success 4 999)" "$(check 2 failure 4 413034 1111111111111111111111111111111111111111)")"
if printf '%s' "$unexpected" | select_id >/dev/null 2>&1; then
  echo "FAIL: unrelated receipts must not be selected" >&2
  exit 1
fi
echo "PASS: unrelated receipts are rejected"

temp_dir="$(mktemp -d)"
trap 'rm -rf "$temp_dir"' EXIT
cp "$root/scripts/check_kody_review.sh" "$temp_dir/check_kody_review.sh"
if output="$(GITHUB_REPOSITORY=owner/repo bash "$temp_dir/check_kody_review.sh" "$sha" 1 2>&1)"; then
  echo "FAIL: missing helper must block" >&2
  exit 1
fi
if [[ "$output" != *"缺少 select_kody_review_receipt.jq"* ]]; then
  echo "FAIL: missing helper must identify the dependency" >&2
  exit 1
fi
echo "PASS: missing helper is reported"

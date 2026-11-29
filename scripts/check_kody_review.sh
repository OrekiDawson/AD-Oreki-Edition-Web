#!/usr/bin/env bash
set -euo pipefail

head_sha=$1
[[ "$head_sha" =~ ^[0-9a-f]{40}$ ]]
gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/commits/$head_sha/check-runs?check_name=Kody%20Code%20Review&filter=all&per_page=100" |
  jq -e --arg sha "$head_sha" '
    [.[].check_runs[] | select(.app.id == 413034 and .app.slug == "kody-ai" and
      .head_sha == $sha and .name == "Kody Code Review")] | sort_by(.id) | last |
    .status == "completed" and .conclusion == "success"
  ' >/dev/null

#!/usr/bin/env bash
set -euo pipefail

head_sha=$1
number=$2
[[ "$head_sha" =~ ^[0-9a-f]{40}$ ]]
[[ "$number" =~ ^[1-9][0-9]*$ ]]
check="$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/commits/$head_sha/check-runs?check_name=Kody%20Code%20Review&filter=all&per_page=100" |
  jq -er --arg sha "$head_sha" '
    [.[].check_runs[] | select(.app.id == 413034 and .app.slug == "kody-ai" and
      .head_sha == $sha and .name == "Kody Code Review")] | sort_by(.id) | last |
    select(.status == "completed" and .conclusion == "success") | .id
  ')" || { echo '当前 HEAD 缺少官方 Kody 审查成功回执'; exit 1; }

if ! gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/check-runs/$check/annotations?per_page=100" |
  jq -e 'all(.[][]; .annotation_level != "failure")' >/dev/null; then
  echo 'Kody 回执含阻断注释，或注释不可读'
  exit 1
fi

# GraphQL variables are expanded by GitHub.
# shellcheck disable=SC2016
query='query($owner:String!, $repo:String!, $number:Int!, $endCursor:String) {
  repository(owner:$owner,name:$repo) { pullRequest(number:$number) {
    headRefOid reviewDecision
    reviewThreads(first:100,after:$endCursor) {
      nodes { isResolved }
      pageInfo { hasNextPage endCursor }
    }
  } }
}'
if ! gh api graphql --paginate --slurp -f query="$query" -f owner="${GITHUB_REPOSITORY%/*}" \
  -f repo="${GITHUB_REPOSITORY#*/}" -F number="$number" |
  jq -e --arg sha "$head_sha" '
    length > 0 and all(.[].data.repository.pullRequest;
      .headRefOid == $sha and .reviewDecision != "CHANGES_REQUESTED" and
      (.reviewThreads.nodes | type == "array") and all(.reviewThreads.nodes[]; .isResolved == true))
  ' >/dev/null; then
  echo 'PR HEAD 已变化、存在未解决线程或变更请求，或无法读取审查状态'
  exit 1
fi

# A top-level Kody finding has no review thread to resolve. Require the owner
# to record the disposition against both its comment ID and the reviewed SHA.
if ! gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/issues/$number/comments?per_page=100" |
  jq -e --arg sha "$head_sha" '
    [.[][]] as $comments |
    all($comments[] | select(.user.login == "kody-ai[bot]" and
      ((.body | split("\n")[0]) | test("severity_level-(critical|high|medium|blocker)-"; "i")));
      .id as $id | any($comments[]; .author_association == "OWNER" and
        (.body | split("\n") | index("Kody disposition " + ($id|tostring) + " " + $sha)) != null))
  ' >/dev/null; then
  echo 'Kody 主评论中有未处置的阻断发现，或评论不可读'
  exit 1
fi

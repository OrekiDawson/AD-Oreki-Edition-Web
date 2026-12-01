#!/usr/bin/env bash
set -euo pipefail

head_sha=$1
number=$2
[[ "$head_sha" =~ ^[0-9a-f]{40}$ ]]
[[ "$number" =~ ^[1-9][0-9]*$ ]]
helper="$(dirname "$0")/select_kody_review_receipt.jq"
[[ -r "$helper" ]] || { echo '缺少 select_kody_review_receipt.jq，请同步共享 checker 的全部文件' >&2; exit 1; }
receipt="$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/commits/$head_sha/check-runs?check_name=Kody%20Code%20Review&filter=all&per_page=100" |
  jq -er --arg sha "$head_sha" -f "$helper")" ||
  { echo '当前 HEAD 缺少完整官方 Kody 审查回执'; exit 1; }
check="$(jq -er '.id' <<< "$receipt")"
if ! jq -e '.status == "completed"' <<< "$receipt" >/dev/null; then
  echo '最新官方 Kody 审查尚未完成'
  exit 1
fi

if jq -e '(.pull_requests // []) | length == 0' <<< "$receipt" >/dev/null; then
  pr="$(gh api "repos/$GITHUB_REPOSITORY/pulls/$number")"
  if ! jq -e --arg sha "$head_sha" --arg repo "$GITHUB_REPOSITORY" '
    .head.sha == $sha and .base.repo.full_name == $repo and .base.ref == "main" and
    (.state == "open" or (.merged_at != null and (.merge_commit_sha | test("^[0-9a-f]{40}$"))))
  ' <<< "$pr" >/dev/null; then
    echo '目标 PR 的受审 HEAD 或主干信息不匹配'
    exit 1
  fi
  merged="$(jq -c '.merged_at != null' <<< "$pr")"
  association_sha="$(jq -r 'if .merged_at != null then .merge_commit_sha else .head.sha end' <<< "$pr")"
  if ! gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/commits/$association_sha/pulls?per_page=100" |
    jq -e --arg sha "$head_sha" --arg repo "$GITHUB_REPOSITORY" --argjson number "$number" \
      --arg association "$association_sha" --argjson merged "$merged" '
      [.[][] | select(.base.repo.full_name == $repo and .base.ref == "main" and .head.sha == $sha and
        (if $merged then .merged_at != null and .merge_commit_sha == $association
         else .state == "open" end)) | .number] | unique == [$number]
    ' >/dev/null; then
    echo '官方 Kody 回执缺少可唯一验证的 PR 关联'
    exit 1
  fi
elif ! jq -e --arg sha "$head_sha" --argjson number "$number" '
  .pull_requests | (map(.number) | unique == [$number]) and all(.[]; .head.sha == $sha and .base.ref == "main")
' <<< "$receipt" >/dev/null; then
  echo '官方 Kody 回执与当前 PR 或受审 HEAD 不一致'
  exit 1
fi

case "$(jq -r '.conclusion' <<< "$receipt")" in
  success) ;;
  skipped)
    if ! jq -e '.output.title == "Code Review Skipped" and
      (.output.summary | startswith("All Files Ignored — ") and endswith("(Ignored: AGENTS.md)"))' \
      <<< "$receipt" >/dev/null ||
      ! gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/pulls/$number/files?per_page=100" |
        jq -e '([.[][]] | length == 1 and .[0].filename == "AGENTS.md" and
          (.[0].status == "modified" or .[0].status == "added"))' >/dev/null; then
      echo '官方 Kody 跳过回执未满足纯 AGENTS.md 例外'
      exit 1
    fi
    ;;
  *) echo '官方 Kody 审查未通过'; exit 1 ;;
esac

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
if ! comments="$(gh api --paginate --slurp "repos/$GITHUB_REPOSITORY/issues/$number/comments?per_page=100")"; then
  echo '无法读取 PR 主评论，请检查 GitHub API 错误及 Issues 读取权限'
  exit 1
fi
if ! jq -e --arg sha "$head_sha" '
    [.[][]] as $comments |
    all($comments[] | select(.user.login == "kody-ai[bot]" and
      ((.body | split("\n")[0]) | test("severity_level-(critical|high|medium|blocker)-"; "i")));
      .id as $id | any($comments[]; .author_association == "OWNER" and
        (.body | split("\n") | index("Kody disposition " + ($id|tostring) + " " + $sha)) != null))
  ' <<< "$comments" >/dev/null; then
  echo 'Kody 主评论中有未处置的阻断发现'
  exit 1
fi

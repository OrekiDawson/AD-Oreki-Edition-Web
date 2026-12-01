[.[].check_runs[] | select(.app.id == 413034 and .app.slug == "kody-ai" and
  .head_sha == $sha and .name == "Kody Code Review")] as $all |
(
  [$all[] | select(
    (.status != "completed") or
    (.conclusion != "skipped") or
    (.output.title != "Code Review Skipped") or
    (.output.summary != "No changed files in this pull request.")
  )] |
  sort_by(.id) | last
) //
(
  [$all[] | select(.status == "completed")] |
  sort_by(.id) | last
) |
select(. != null)

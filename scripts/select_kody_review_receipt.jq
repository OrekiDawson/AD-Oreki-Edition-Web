[.[].check_runs[] | select(.app.id == 413034 and .app.slug == "kody-ai" and
  .head_sha == $sha and .name == "Kody Code Review")] as $all |
(
  [$all[] | select(.status == "completed" and .conclusion != "skipped")] |
  sort_by(.id) | last
) //
(
  [$all[] | select(.status == "completed")] |
  sort_by(.id) | last
) |
select(. != null)

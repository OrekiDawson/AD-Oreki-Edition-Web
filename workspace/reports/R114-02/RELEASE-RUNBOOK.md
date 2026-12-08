# R114-02 release-gate 执行手册（04:10 Android 跑次结束后按序执行）

## 0. 已冻结输入
- APK: reports/R114-01/candidate-43735315296/ad-oreki-candidate/antimatter-dimensions.apk
- APK SHA-256: a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87（81,587,691 B，versionCode 30210001）
- candidate_run_id=43737843028（source_sha=e200ec02，web_ref=fffd66f），verification_run_id=43738245605
- delivery_tool_sha=db64a94ec3b507180c472adba79393dcc1d7755c（已核验存在、behind main、push ci 成功）
- Web completion（真实）：started 2026-11-16T01:06:02+08:00，finished 2026-11-16T01:41:13+08:00，elapsed 2111.2s，fresh_save=true，game_end=true，evidence_commit 48c81dd0（Web main 祖先），evidence 文件 reports/R104/web/run-20261116-010600/{summary.json,console.log,run.log,samples.jsonl}

## 1. 抽取 Android completion 证据（跑次结束自动生成 verdict.json 后）
```bash
python3 /home/oreki/AD-Oreki-Unified/reports/R114-01/build_completion_evidence.py
# 输出 docs/avd-acceptance/2026-11-16-a12b5cd6/run-180min/{verdict.json,samples-summary.json,logcat-excerpt.txt,android-completion.json}
```

## 2. 提交 evidence commit B（普通 PR + merge，禁 squash，确保 B 是 main 祖先）
```bash
cd worktrees/android/acceptance-evidence && git fetch origin && git merge origin/main
# 复制 run-180min 目录 + 更新 README
git add docs/avd-acceptance/2026-11-16-a12b5cd6 && git commit -m 'R114-02 Android 发布级 180 分钟完成证据（candidate a12b5cd6）' && git push
gh pr create ... && gh pr merge <n> --merge   # merge commit!
git ls-remote/verify: B=$(git rev-parse <merge head>)
```

## 3. 生成 acceptance.json（commit A）
```bash
# checks-file 需包含 checks + screenshots + completion_runs（android 用 run-180min/android-completion.json 的真实值；web 用上面真实值）
python3 scripts/ci/build_acceptance_json.py \
  --apk <candidate apk> --candidate-run-id 43737843028 --verification-run-id 43738245605 \
  --source-sha e200ec02795818dd7b8401fae3ad8a1c6cbc836e --web-ref fffd66fb4569068c52dc2f9ac60624c83c6cc1d1 \
  --acceptance-commit <A 占位: 提交前用当前 HEAD? 工具要求 40hex；用 branch 最新 commit 先不满足则分两步> --evidence-commit <B> \
  --checks-file docs/avd-acceptance/2026-11-16-a12b5cd6/checks-with-runs.json \
  --out docs/avd-acceptance/2026-11-16-a12b5cd6/acceptance.json
```
注：`--acceptance-commit` 为包含 acceptance.json 的提交；若工具要求该 SHA 已存在，则先提交 acceptance.json 到分支（占位 A0）后取提交 SHA，再更新文件提交 A（A 含正确 A 的 SHA 不可能，需用两提交：A-1 含 acceptance.json 的 evidence_commit=B 与 acceptance_commit 占位 → 实际门禁用 --acceptance-commit A 且文件内字段被 check 的只有 evidence_commit_sha；acceptance_commit 仅用于 CLI 参数与祖先校验，工具可能不写入文件）。**以工具实际校验为准**：先试一次，若报错按错误调整。

## 4. 本地全门禁复核
```bash
python3 scripts/verify_release_acceptance.py --report <A>/docs/avd-acceptance/2026-11-16-a12b5cd6/acceptance.json \
  --sha256 a12b5cd6... --candidate-run 43737843028 --verification-run 43738245605 \
  --source-sha e200ec02... --web-ref fffd66f... --acceptance-commit <A>
python3 scripts/check_pinned_evidence.py --acceptance <...> --android-commit <A> --web-ref fffd66f...
```

## 5. dispatch release-gate（VERIFY-ONLY）→ 审批 android-release-review
```bash
gh workflow run release-gate-unified.yml -R OrekiDawson/AD-Oreki-Edition-Android --ref main \
 -f candidate_run_id=43737843028 -f verification_run_id=43738245605 \
 -f expected_sha256=a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87 \
 -f acceptance_commit_sha=<A> -f acceptance_path=docs/avd-acceptance/2026-11-16-a12b5cd6/acceptance.json \
 -f delivery_tool_sha=db64a94ec3b507180c472adba79393dcc1d7755c -f confirm=VERIFY-ONLY
bash scripts/ci/approve_pending_deployment.sh <run_id> android-release-review
```

## 6. 通过后 release-unified（PUBLISH-STABLE）→ 两次审批 stable-release
```bash
gh workflow run release-unified.yml ... -f confirm=PUBLISH-STABLE
# gate 与 publish 阶段各审批一次
```

## 7. 四渠道 SHA 核验
```bash
gh release view <tag> --json assets | 校验 SHA
rclone lsjson / sha256sum 本地 SD 目录 / 回执文件
```
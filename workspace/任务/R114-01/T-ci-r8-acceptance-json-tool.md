# T-ci-r8-acceptance-json-tool

- Goal：R114-01（发布 P1）
- Subagent：ci-r8（复用）
- 优先级：P1（Lead 在长跑结束后需立刻产出 acceptance.json，工具可降低 schema 风险）

## 已确认事实
- `scripts/verify_release_acceptance.py` 是 fail-closed 校验器；`scripts/release-gate-policy.json` 定义 required_checks 与 allowed_non_required_states。
- 历史样例：`docs/avd-acceptance/2026-11-13-bb5e0432/acceptance.json`（schema/checks/screenshots/...）。
- 本次候选：APK `a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87`，versionCode 30210001，candidate_run_id=43735315296，verification_run_id=43735739171；device=emulator-5554（ad-game-api37）。

## 任务
1. 新增脚本 `scripts/ci/build_acceptance_json.py`：从参数（apk 路径、candidate/verification run id、source_sha、web_ref、device、acceptance_commit 占位）与一个 checks 输入文件（JSON：id/state/evidence/screenshots 路径）生成符合 `verify_release_acceptance.check_report` 要求的 acceptance.json；**不伪造**任何检查结果，缺项/非 PASS 时拒绝生成或标 FAIL。
2. 提供 `--validate-existing` 或单测：用脚本生成一份 fixture 并过 `verify_release_acceptance` 校验（含 required_checks 全覆盖、状态合法性、screenshots 存在性、apk_sha256/versionCode/versionName/cert 与 policy+APK 一致）。
3. 不修改游戏代码/不发布/不占 AVD；单测与 compileall 通过；push → PR（不合并）。
4. 报告 `reports/R114-01/agents/ci-r8-acceptance-tool.md`；reply ≤8 行（脚本路径、使用方法、单测结果、PR）。
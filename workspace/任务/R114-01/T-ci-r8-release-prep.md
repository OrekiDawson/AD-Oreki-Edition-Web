# T-ci-r8-release-prep

- Goal：R114-01（发布门禁 P0）
- Subagent：ci-r8（CI/发布；复用，连续第 4 项任务）
- 优先级：P0（candidate 已通过，剩这道门禁）

## 已确认事实
- candidate run **43732467526 SUCCESS**（AGP 构建+重签 v2+v3+provenance+证书核验+upload）；独立验签 run **43732784074 SUCCESS**；产物 SHA-256 `42b8a4327075d30951c19350203e0d7af12316d4d57a39c5f119978943f8d3c7`。
- `agp/app/build.gradle.kts:15-17` 在**构建期**从 `scripts/release-gate-policy.json` 读取 `versionCode`/`versionName` ⇒ 改 policy 即改 APK 版本，无需另改 Gradle。
- `verify_release_gate.py:280/340/378/409` 用 policy 的 versionCode 与 manifest/metadata/receipt/acceptance 比对；`release-unified.yml:173-176` 拒绝 `versionCode == lastPublishedVersionCode` 或 `modVersionState=planned-not-released`。
- `delivery_tool_sha` 必须：是 PUBLIC_SOURCE（本仓 main）中存在的 commit、在 main 历史内、且有成功的 push 触发 `ci.yml` run。

## 允许改动
- `scripts/release-gate-policy.json`、必要脚本/测试、docs 说明；不改游戏业务代码、不改 Ruleset/Environment。
## 禁止
- 不发布、不占 AVD/adb、不手工上传 APK、不改签名证书或包名。

## 实施要求
1. 在独立分支把 `versionCode` bump 到 **30210001**（> lastPublished 30210000，最小安全增量）、`lastPublishedVersionCode` 保持 30210000、`modVersion` 升到 **1.0.1**、`modVersionState` 改 **ready-for-release**；`versionName` 先保持 3.21.0（渐进迁移规则），并在 PR 描述说明。
2. 跑相关单测（release gate/acceptance/pinned 等）与 source-policy 检查；push → PR，checks 全绿后**不要自行合并**，报告给 Lead 合并。
3. 合并后（Lead 动作）你负责：重新 dispatch candidate（新 main SHA）→ 审批 → 验证产物 `versionCode=30210001` 且 v2/v3、provenance、verify-unified 全 PASS；报告新 candidate_run_id/verification_run_id/APK SHA-256。
4. 同时确认并报告 `delivery_tool_sha` 的可用值（选 main 上最近一个有成功 push ci.yml 的 commit，给出 run id 与 compare 状态），供 Lead 在 release-gate dispatch 时使用。
5. 报告更新到 `reports/R114-01/agents/ci-r8-release-prep.md`；reply ≤10 行。
## §B（00:07，Lead 实测）PR #116 的 CI 失败与修复要求
- `源码规范与回归检查` 失败：现有单测把 versionCode 写死为 30210000，bump policy 后 `verify_release_acceptance` 抛 `AcceptanceError: versionCode does not match the verified candidate`，导致 6 个 test 失败（run 43733069670）。
  ⇒ 请把测试/fixture 改为**从 `scripts/release-gate-policy.json` 派生** versionCode（或同步更新为 30210001），不要为过测放宽校验；并为「policy 与 fixture 一致」加断言。
- 同 job 还有 `[四渠道发布] PREFLIGHT FAIL: onedrive: graph fallback probe failed`：请判定它是**环境/凭据探测**还是代码缺陷；若是探测在 CI 无凭据时的错误行为，改为 skip/明确 NOT RUN 而不是 fail（不得删除真实发布前的凭据检查；发布 job 内仍须 fail-closed）。
- 更新 PR #116（同分支新 commit），本地跑相关单测与 source-policy；checks 全绿后报告 Lead 合并。
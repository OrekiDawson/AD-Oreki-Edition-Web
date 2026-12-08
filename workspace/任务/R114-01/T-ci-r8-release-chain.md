# T-ci-r8-release-chain

- Goal：R114-01（发布稳定性子目标）
- Subagent：ci-r8（CI/CD、AGP、签名、发布门禁；不改游戏业务代码）
- 优先级：P1

## 已确认事实（用户长期授权）
- 发布已长期授权，无需每轮询问；Environment Required Reviewer 由仓库所有者程序化审批：`scripts/ci/approve_pending_deployment.sh <run_id> [env]`（实测 `current_user_can_approve=true`）。
- 上一轮审计：candidate-unified 仍走 build_mod 旧链；CI 无 AGP/jar 入口；无 `agp-provenance.json` 生产者；缺 repo variables `OREKI_BUILD_BUNDLE_URL/SHA256`；`release-gate-policy.json` versionCode=30210000 需 bump；acceptance.json 待真实 AVD 验收；PR #106 已修 enforce_agp_only 误判。

## 允许改动
- `.github/workflows/candidate-unified.yml`、`verify-unified.yml`、`release-*.yml`、`scripts/`、`scripts/ci/**`、`.github` 相关脚本与测试；`scripts/release-gate-policy.json` 仅在明确需要 bump 时由 Lead 批准。
## 禁止改动
- 禁止改 Ruleset/Environment 保护、禁止绕过签名与 SHA 校验、禁止改 Android 游戏业务代码、禁止占用 AVD/构建目录做长时间跑次。

## 实施要求
1. 让 candidate 走 **AGP 9.5.1 + game jar** 产出与本地 `build/r114-final` 等价 APK，并生成 `agp-provenance.json`；说明 bundle 来源与 SHA 校验方式。
2. 修复 workflow 引用/产物路径等真实缺陷；给最小 diff 与测试；不合并。
3. 明确仍需的仓库设置（repo variables / versionCode bump / acceptance 证据），逐项给准确位置。

## 最小验证
`python -m unittest` 相关测试、`actionlint`（若可用）、workflow 干跑或 PR CI；不得真实发布。
## 交付物与完成标准
PR + 报告 `reports/R114-01/agents/ci-r8-release-chain-2.md`（改动、blocker 清单、需 Lead/设置动作）；Lead 验收后合并并安排 candidate 实跑。
## §B 追加（22:50，Lead 决策）
1. **B9 采用 (a)**：在 `agp/app/build.gradle.kts` 的 fullGame signingConfig 显式启用 v3（`enableV3Signing = true`，保留 v1/v2 现状），使 AGP 产物满足 verify_release 的 v2+v3 口径；**不**放宽 verifier。请在你 PR #108 分支实现并本地用 r114-final 重签验证 `{v2:true,v3:true}`（真机构建可等长跑结束后跑；先做配置+单测/静态验证）。
2. **B10 逐项分析**：对 `verify_patch_contract.py` 的 4 项失败逐条给出「真缺陷 / 契约过时」判定与证据（smali/DEX/Kotlin 实现），并提出最小对齐方案；若某项确已被 Kotlin 接管应删除该契约项，必须附证据与影响面（不得仅为过检而放宽）。
3. 其余：bundle gamejar + repo variables（OREKI_GAME_JAR_SHA256 等）与 versionCode bump/acceptance 仍待 Lead 决策，先不接线 candidate-unified。
4. 结果追加到 `reports/R114-01/agents/ci-r8-release-chain-2.md` §B。

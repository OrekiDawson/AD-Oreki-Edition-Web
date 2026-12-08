# T-facts-split-release-chain

- Goal：R114-01（事实库 P2）
- Subagent：facts-split（docs/facts 治理）
- 优先级：P2（不阻塞主线；不占 AVD）

## 需写入的事实（均需证据）
1. build/ci 主题：`candidate-unified` 私有 build bundle 现托管于 **OrekiDawson/AD-Oreki-Unified** draft release `r114-build-inputs`（asset 751422489 旧、新一轮待更新），Environment 变量 `OREKI_BUILD_BUNDLE_URL/SHA256`、`OREKI_GAME_JAR_SHA256=5f0fcf39…`；旧 `AD-Oreki-Build-Inputs` 已 404（废记）。
2. build/ci 主题：`android-signing` 等 Environment 的 Required Reviewer 可由仓库所有者用 `pending_deployments` API 程序化审批（`environment_ids[]` 必传；`current_user_can_approve=true`），保留保护规则；PR #112 修正脚本。
3. build/ci 主题：AGP fullGame 使用 `enableV3Signing=true`；本机 apksigner 实测该配置产物为 `v3 only`（v2=false），CI candidate 的 `build_agp_candidate.sh` 需 v2+v3 重签以通过 verify_release（记录为待验证/风险）。
4. quality：CI `check_kotlin_naming.py` 全量审计为 advisory（continue-on-error），硬门禁是 `check_kotlin_naming_delta.py`（只拦新增）；实测 main 仍有 15 项历史违规（advisory）。

## 允许改动
- `docs/facts/**`（按主题）、根索引 1 行、`docs/facts/MIGRATION.md`（如需）；不改历史报告。
## 禁止
- 不新建 FACTS 备份/滚动文件；不改 Android/Web 代码；不占 AVD。

## 实施要求
1. 每条事实给 CONFIRMED/INFERRED/UNKNOWN + 证据（run id、命令输出、file:line）。
2. 跑 `scripts/check_facts_governance.py` + 单测；push → PR（不合并）。
3. 报告 `reports/R114-01/agents/facts-split-release-chain.md`；reply ≤10 行（新增/更新 FACT、check 输出、PR）。
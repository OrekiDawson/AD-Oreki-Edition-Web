# T-ci-r8-candidate-wiring

- Goal：R114-01（发布链路 P1）
- Subagent：ci-r8（CI/CD、AGP、签名、发布门禁；不改游戏业务代码）
- 优先级：P1（不阻塞 180 分钟长跑，但阻塞「合格稳定版」交付）

## 已确认事实
- PR #108 已合并（eb9612f5）：`scripts/ci/write_agp_provenance.py`、`scripts/ci/build_agp_candidate.sh`、fullGame `enableV3Signing=true`、patch-contract 四项判为契约过时（报告 `reports/R114-01/agents/ci-r8-release-chain-2.md`）。
- candidate-unified.yml 仍走 build_mod 旧链；verify/release-gate/release/release-validate 强制 `agp-provenance.json`。
- 用户已长期授权四渠道发布；Environment Reviewer 可用 `scripts/ci/approve_pending_deployment.sh` 程序化审批。

## 允许改动
- `.github/workflows/candidate-unified.yml`、`verify-unified.yml`（仅必要处）、`scripts/ci/**`、相关测试。可用 `gh api` 设置 repo variables（不得写入 secrets 明文）。
## 禁止
- 不改游戏业务代码、不改 Ruleset/Environment 保护、不真实发布、不占用 AVD、不削弱验签/SHA 门禁。

## 实施要求
1. 查明现有私有 bundle 的**真实托管位置与获取方式**（读 candidate-unified.yml 现有下载步骤、文档、历史 run 日志；找不到就给出准确缺口与最小可行方案）。
2. 用 #108 的两个脚本把 candidate-unified 的构建/签名/证据步骤接到 AGP 路径（保留旧链为 fallback 由你判断是否需要，但正式路径必须 AGP）。
3. 需要的 repo variables（如 `OREKI_GAME_JAR_SHA256`、bundle URL/SHA）——能设置的用 `gh variable set` 设置并列出；不能设置的写明准确设置位置与值。
4. `versionCode` 是否 bump 由 Lead 决定：只在报告给建议（`scripts/release-gate-policy.json` 需 >30210000），**不要**擅自修改。
5. 验证：`unittest`、YAML 语法、actionlint（若可用）、PR CI；不得真实发布；端到端 candidat 实跑需 Lead 批准（AVD 验收后）。

## 交付物与完成标准
PR（base main，不合并）+ 报告 `reports/R114-01/agents/ci-r8-candidate-wiring.md`（bundle 结论、改动文件、变量清单与设置结果、阻断项、建议动作序列）；Lead 验收后决定合并与 candidate 实跑。
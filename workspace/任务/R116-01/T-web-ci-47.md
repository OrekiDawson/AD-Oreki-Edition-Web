# T-web-ci-47 — R116-01：修复 Web PR #47 的 CI 策略迁移冲突

## 0. 归属
- 轮次 R116-01 / 任务 T-web-ci-47
- 负责 Subagent：web-ci
- 优先级：P1（阻塞 Bot 接入与后续 Required Check 研究）
- 仓库：`/home/oreki/AD-Oreki-Unified/web/AD-Oreki-Edition`
- 请新建独立工作树：`/home/oreki/AD-Oreki-Unified/worktrees/web/r116-audit-ci`
  - 分支基于远端 PR 分支：`origin/r115-01/audit-port`（PR #47 head）
  - 在该分支上追加修复 commit（推回同一分支，续做 PR #47，不新建 PR）

## 1. 只允许修改
- `scripts/tests/test_no_deepseek_ci.py`
- 如确有必要：`.github/workflows/oreki-audit.yml`（仅做最小调整，例如把 LLM 端点改为仓库变量）
- 报告：`/home/oreki/AD-Oreki-Unified/reports/R116-01/agents/web-ci.md`
不得修改游戏源码、部署配置、Android 仓、AVD、签名与发布资产。

## 2. 已确认事实
- PR #47：https://github.com/OrekiDawson/AD-Oreki-Edition-Web/pull/47 （OPEN，head `r115-01/audit-port`，base `main`）
- 失败 Check：`Node checks`，run 43849255601，job 133237261068。
- 失败断言：`scripts/tests/test_no_deepseek_ci.py::test_workflows_do_not_call_deepseek_api`，
  在 `path='oreki-audit.yml'` 上发现 `api.deepseek.com`（该工作流第 135 行 `LLM_API_BASE: https://api.deepseek.com/v1`）。
- 该测试的代码与 Android 仓当前版本完全相同；Android 仓 main **尚未**合入 audit 工作流，所以不存在可直接照抄的 allowlist。需要本任务自行设计最小、可审计的迁移规则。
- 同一次 PR 的其它 Check 已 PASS：`Decide whether PR changes require browser smoke`、`Mobile Chromium smoke`、`自动 PR 规模与风险提示`。

## 3. 修复要求（硬性）
1. **修复测试，不删除测试**：测试必须仍然禁止所有未受信任工作流调用 DeepSeek API。
2. 只允许受信任的 `.github/workflows/oreki-audit.yml` 出现模型端点/密钥引用；并**同时**对该文件追加严格断言，防止把 allowlist 变成绕过口：
   - 必须只由 `pull_request_target` / `schedule` / `workflow_dispatch` 触发，不得出现 `pull_request:`；
   - `actions/checkout` 必须 `persist-credentials: false`；
   - 必须引用 `scripts/audit/preflight.py`（高峰窗口与 CNY 余额≥¥10 守卫）；
   - 不得 checkout/执行 PR head（不得出现 `github.event.pull_request.head.sha` 作为 `ref:`）；
   - 使用的 Action 必须固定版本（40 位 SHA 或明确 tag），不得使用 `@main`/`@master`；
   - App Token 权限保持最小（`contents: read`、`pull-requests: read`、`checks: write`）。
3. 其它任何 `.github/workflows/*.yml` 仍不得出现 `DEEPSEEK_API_KEY`、`api.deepseek.com`、`deepseek_ci_triage.py`。
4. 保持 `test_legacy_ai_triage_entrypoints_removed` 原语义。
5. 建议在测试内以常量白名单 + 文件级校验实现，注释写清「为什么只有这一个文件可豁免」，中文注释。

## 4. 必须执行的验证（真实输出，不得编造）
1. `python3 -m unittest discover -s scripts/tests -p 'test_no_deepseek_ci.py' -v` → PASS
2. 该 PR 的 `Node checks` 其余测试：按 `.github/workflows/ci.yml` 实际步骤本地跑一遍（至少 python 单测与 node 检查）。
3. Push 后等 GitHub Actions：`gh run list --repo OrekiDawson/AD-Oreki-Edition-Web --branch r115-01/audit-port`，确认新的 `Node checks` 与 `Mobile Chromium smoke` 结果。
4. 若 Audit 工作流被触发，记录 Review 作者是否为 `oreki-audit[bot]`（若未触发，记录 NOT RUN 与原因，不要伪造）。

## 5. 交付
- 分支 `r115-01/audit-port` 已追加 commit 并 push（中文 commit message）。
- 报告 `reports/R116-01/agents/web-ci.md`：修改内容、验证命令与真实结果、Actions run 链接、PASS/FAIL/BLOCKED/NOT RUN、剩余风险。
- 完成后消息只报：任务编号 + 报告路径 + 一句话状态。

## 6. 禁止
- 不碰 AVD / `emulator-5554` / Android 构建。
- 不部署 oreki.net、不改 main、不新建 PR、不强推。
- 不把高峰/余额守卫移除或弱化。

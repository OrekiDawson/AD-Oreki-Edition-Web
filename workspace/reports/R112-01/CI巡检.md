# R112-01-C 双端 CI/CD 巡检报告

- 巡检轮次：R112-01-C（CI/CD 独立开发者）
- 巡检时间：2026-11-15 02:26–02:40（北京时间，周日低谷时段）
- 认证：`gh auth status` → PASS，GitHub 账号 OrekiDawson，token scopes 含 `repo`/`workflow`
- 仓库基线：Android `OrekiDawson/AD-Oreki-Edition-Android` origin/main = `8c00c5a7`；Web `OrekiDawson/AD-Oreki-Edition-Web` origin/main = `09d513f`
- 总体结论：**Android 与 Web 最新 main 流水线全绿，没有需要在源码侧修复的红色流水线。** 唯一红色为 Web「申请已批准的 Web Pages 部署」工作流，根因是 `web-production` 环境未配置 `PAGES_DEPLOY_TOKEN`（工作流按设计 fail-closed），属 **BLOCKED**（需生产凭据 + 实际部署，超出本轮授权）。本轮只做 1 项低风险、可验证的改动：Android actionlint 校验覆盖补全（PR #70，CI 全绿）。

## 1. 最近 15 次 workflow runs 枚举

查询命令：`gh run list --limit 15`（两仓分别执行，无失败、无 in_progress/queued）。

### Android（15/15 success）

| Run ID | 工作流 | 事件 | 分支 | 时间（CST） | 结论 | 链接 |
| --- | --- | --- | --- | --- | --- | --- |
| 43622481833 | Android 源码持续集成 | push | main | 2026-11-15 01:41 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43622481833 |
| 43622221932 | Android 源码持续集成 | pull_request | r111-01/sigbackfill | 01:38 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43622221932 |
| 43622221856 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/sigbackfill | 01:38 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43622221856 |
| 43621579530 | Android 源码持续集成 | push | main | 01:31 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43621579530 |
| 43621342384 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/p0-evidence2 | 01:29 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43621342384 |
| 43621342369 | Android 源码持续集成 | pull_request | r111-01/p0-evidence2 | 01:29 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43621342369 |
| 43621195560 | Android 源码持续集成 | push | main | 01:27 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43621195560 |
| 43620814308 | Android 源码持续集成 | pull_request | r111-01/p0-evidence | 01:23 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43620814308 |
| 43620812391 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/p0-evidence | 01:23 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43620812391 |
| 43620105632 | Android 源码持续集成 | pull_request | r111-01/p0-evidence | 01:15 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43620105632 |
| 43620105546 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/p0-evidence | 01:15 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43620105546 |
| 43617333917 | Android 源码持续集成 | push | main | 00:45 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43617333917 |
| 43617191519 | Android 源码持续集成 | pull_request | r111-01/ci-candidate-kotlin | 00:43 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43617191519 |
| 43617189871 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/ci-candidate-kotlin | 00:43 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43617189871 |
| 43617130733 | Android 源码持续集成 | push | main | 00:43 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43617130733 |

### Web（15/15 success）

| Run ID | 工作流 | 事件 | 分支 | 时间（CST） | 结论 | 链接 |
| --- | --- | --- | --- | --- | --- | --- |
| 43605224696 | Web 持续集成 | push | main | 2026-11-14 22:30 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43605224696 |
| 43605055255 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/ci-pages-observability | 22:28 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43605055255 |
| 43605055088 | Web 持续集成 | pull_request | r111-01/ci-pages-observability | 22:28 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43605055088 |
| 43603884003 | Web 持续集成 | push | main | 22:15 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43603884003 |
| 43603781483 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r111-01/ci-web-cache | 22:13 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43603781483 |
| 43603781480 | Web 持续集成 | pull_request | r111-01/ci-web-cache | 22:13 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43603781480 |
| 43590946608 | Web 持续集成 | push | main | 19:37 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590946608 |
| 43590886589 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | rules/deepseek-owns-pages-20261114 | 19:37 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590886589 |
| 43590886551 | Web 持续集成 | pull_request | rules/deepseek-owns-pages-20261114 | 19:37 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590886551 |
| 43590327102 | Web 持续集成 | push | main | 19:30 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590327102 |
| 43590253348 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | rules/deepseek-cicd-autonomy-20261114 | 19:29 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590253348 |
| 43590253316 | Web 持续集成 | pull_request | rules/deepseek-cicd-autonomy-20261114 | 19:29 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590253316 |
| 43590138899 | PR 规模与高风险范围自动提示（非阻断） | pull_request_target | r110-01/ci-autonomy-rules | 19:27 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590138899 |
| 43590138885 | Web 持续集成 | pull_request | r110-01/ci-autonomy-rules | 19:27 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43590138885 |
| 43585308221 | Web 持续集成 | push | main | 18:26 | success | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43585308221 |

## 2. 扩展检查（最近 60 次 runs 中的真实失败）

| Run ID | 仓库/工作流 | 时间（CST） | 结论 | 处置 |
| --- | --- | --- | --- | --- |
| 43591790766 | Android / Android 源码持续集成 | 2026-11-14 19:48 | failure（历史） | 已由同分支后续提交修复 |
| 43591790861 | Android / Android R8 实验构建（不发布） | 2026-11-14 19:48 | failure（历史） | 同上 |
| 43551377126 | Web / 申请已批准的 Web Pages 部署 | 2026-11-14 11:23 | failure | **BLOCKED**（凭据缺失，见 2.2） |

### 2.1 Android 历史失败（已修复，非本轮修复）

- 分支 `r110-01/buildmod-c1-tutorial-asset`（提交级问题，非 main）。
- 根因日志（job 132437883070）：`agp/app/build.gradle.kts` 第 183–185 行 `java.nio.charset.CodingErrorAction`、`java.nio.ByteBuffer` 报 `Unresolved reference 'nio'`，Gradle 配置阶段脚本编译失败：
  ```
  e: build.gradle.kts:183:44: Unresolved reference 'nio'.
  * What went wrong: Script compilation errors
  FAILURE: Build failed with an exception.
  ```
- 同分支 2 分钟后（19:50）的 run `43591926432`（源码 CI）与 `43591926434`（R8 实验）均 success；当前 main 最新 run 43622481833 success。结论：**历史 FAIL，已被修复；当前 main 无该问题，本轮无需改动。**

### 2.2 Web「申请已批准的 Web Pages 部署」失败（BLOCKED）

- Run https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43551377126 （workflow_dispatch，main @ 8914ea5b）。
- gate 作业 `复用精确源码 commit 的成功 Web CI` **success**：复用 CI run 43551150141，并确认 `Node checks` 与 `Mobile Chromium smoke` 均 success。
- dispatch 作业 `将不可变 Web 源码发送至官方 Pages Artifact 工作流` 在步骤「检查 Pages Actions 权限范围」失败，日志原文：
  ```
  test -n "$PAGES_DEPLOY_TOKEN" || { echo "::error::BLOCKED：请在 web-production 环境设置 Pages Actions:write 凭据"; exit 1; }
  env: PAGES_DEPLOY_TOKEN:
  ##[error]BLOCKED：请在 web-production 环境设置 Pages Actions:write 凭据
  ##[error]Process completed with exit code 1.
  ```
- 旁证：`gh api repos/OrekiDawson/AD-Oreki-Edition-Web/environments/web-production/secrets` → `[]`；仓库级 `actions/secrets` → `[]`。即 `web-production` 环境确实没有 `PAGES_DEPLOY_TOKEN`。
- Pages 侧链路本身可用（只读核查）：Pages 仓库 `deploy-approved-web` 工作流 run 43555968675（2026-11-14 12:18 CST）success；Pages 仓库最近 8 次工作流全部 success。
- 判定：这是**按设计的 fail-closed 保护**，不是 workflow 代码缺陷；补齐需要创建具备 Pages `Actions:write` 的凭据并真正触发生产部署。本轮明确不部署 oreki.net、Pages 仓库只读，故 **BLOCKED**，不提交任何「修复」PR。

## 3. 特别检查项

### 3.1 Android

| 项目 | 结论 | 证据 |
| --- | --- | --- |
| Source CI（Android 源码持续集成，workflow 415873832） | PASS | main push run 43622481833 success；Required Check `Source checks (no proprietary APK baseline)` 为 Ruleset 必需项 |
| actionlint 覆盖 | PASS（本轮补全） | 见第 4 节；PR #70 run 43627020735 中 actionlint 对全部 8 个工作流执行成功 |
| candidate-unified（Android candidate build，workflow 417050351） | BLOCKED / NOT RUN | `workflow_dispatch` only；build 作业 `environment: android-signing`（2 条保护规则）且依赖签名 secrets（OREKI_KEYSTORE_B64 / OREKI_KS_PASS / OREKI_BUILD_BUNDLE_TOKEN）与人工环境审批。最近一次 run 43408627390（2026-11-13 18:22 CST，分支 ci/r105-public-build-migration）success，说明流程可用；本轮禁止 APK 构建/签名、无权批准受保护环境，未触发 |
| release-gate-unified / release-unified / release-validate-unified | NOT RUN | 三个发布门禁工作流无任何运行记录（按设计仅在发布审批后触发），本轮不触碰发布链 |

### 3.2 Web

| 项目 | 结论 | 证据 |
| --- | --- | --- |
| Node checks | PASS | main push run 43605224696 的 `Node checks` success（Ruleset 必需项） |
| Playwright / Chromium 缓存 | PASS | 同一 run 的 browser 作业 job 132478375980：Chromium 缓存 key `playwright-chromium-Linux-X64-node26-<lockhash>-1.65.0-v1` 命中（约 292 MB），npm 下载缓存命中（约 4 MB），随后 `npm ci --ignore-scripts` 仅安装 3 个包；main 已按 R111 CI-1 移除无效的 `node_modules` 缓存（`npm ci` 会删除该目录），当前无冗余缓存步骤 |
| Mobile Chromium smoke | PASS | 同上 run `Mobile Chromium smoke` success（Ruleset 必需项） |
| Pages 部署链 | BLOCKED | Web 侧请求工作流缺 `PAGES_DEPLOY_TOKEN`（见 2.2）；Pages 仓库自身工作流只读核查全绿 |

### 3.3 Required Checks / Ruleset / 受保护 Environment（未放宽、未绕过）

- Android `main-protection`（ruleset 27188828，active）：要求 status check `Source checks (no proprietary APK baseline)`，strict 策略；PR 必须、禁删除/禁强推。**未修改。**
- Web `push`（ruleset 27178564，active）：要求 `Node checks` + `Mobile Chromium smoke`；PR 必须、禁删除/禁强推。**未修改。**
- 受保护 Environment：Android `android-signing`/`android-release-review`/`stable-release` 各 2 条保护规则；Web `web-production` 0 条保护规则但缺凭据。本轮**未创建、未修改、未绕过**任何环境与审批。
- 本轮所有操作均为只读查询 + 独立 worktree 分支 + PR；无直推 main、无强推、无关闭/放宽检查。

## 4. 本轮唯一改动：Android actionlint 覆盖补全（PR #70）

- 分支：`r112-01/ci-actionlint-coverage`，worktree：`worktrees/android/r112-ci-lint`（基于 origin/main 8c00c5a7）
- 提交：`a833dd259fd5140eb9ee051bbf783e45d9fe4786` 「CI：actionlint 覆盖仓库全部工作流」
- 改动：仅 `.github/workflows/ci.yml` 的 actionlint 文件列表（+6/−1 行），把 `ci.yml`、`r8-experiment.yml`、`pr-review-summary.yml` 纳入固定版本 actionlint v1.7.12 校验，使 8 个工作流全部受静态校验；**不改变**触发条件、权限、缓存键、门禁或任何运行逻辑。
- 收益：最常运行的 `ci.yml` 与每个 PR 都会运行的 `pull_request_target` 摘要工作流此前不在 actionlint 覆盖内，语法/表达式/权限错误只能在运行期暴露。
- 验证：
  - 本机 actionlint v1.7.12（含 shellcheck 0.11.0 集成）对 8 个工作流：exit 0，无告警。
  - `python3 -m unittest discover -s scripts/tests -p 'test_ci_migration.py' -v` → 8 tests OK。
  - PR CI：https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43627020735 （commit a833dd2）→ **success**；其中 actionlint 步骤实际对 8 个文件执行并通过（job 132545122257），必需检查 `Source checks (no proprietary APK baseline)` pass。
- PR：https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/70 （OPEN，4/4 检查 pass，未合并；合并由 Lead 按门禁决定）

## 5. 结论表

| # | 检查项 | 结论 | Run ID / 证据 |
| --- | --- | --- | --- |
| 1 | Android main 最新 push CI | **PASS** | 43622481833 |
| 2 | Android 最近 15 次 runs | **PASS**（15/15 success） | 见第 1 节 |
| 3 | Android 最近 60 次中的失败 | **FAIL→已修复**（历史，非 main） | 43591790766 / 43591790861 → 43591926432 / 43591926434 |
| 4 | Android actionlint 覆盖 | **PASS（本轮补全 8/8）** | PR #70 / run 43627020735 |
| 5 | Android candidate-unified | **BLOCKED**（受保护环境+签名凭据，未运行） | 上次成功 43408627390 |
| 6 | Android release-gate / release / release-validate | **NOT RUN**（无运行记录） | — |
| 7 | Web main 最新 push CI | **PASS** | 43605224696 |
| 8 | Web 最近 15 次 runs | **PASS**（15/15 success） | 见第 1 节 |
| 9 | Web Node checks | **PASS** | job in 43605224696 |
| 10 | Web Mobile Chromium smoke | **PASS** | job in 43605224696 |
| 11 | Web Playwright/Chromium 缓存 | **PASS** | job 132478375980 |
| 12 | Web Pages 部署请求 | **BLOCKED**（缺 PAGES_DEPLOY_TOKEN） | 43551377126 |
| 13 | Pages 仓库自身工作流（只读） | **PASS** | 43555968675 等 |
| 14 | Required Checks / Ruleset / Environment 未放宽 | **PASS** | ruleset 27188828 / 27178564 未变更 |

## 6. 未完成项与建议

1. **Web Pages 部署凭据（BLOCKED）**：需在 Web 仓库 `web-production` 环境配置具备 Pages `Actions:write` 的 `PAGES_DEPLOY_TOKEN`，并由 Lead 按受控流程触发生产部署。本轮无凭据写入权限，且明确禁止部署 oreki.net，故不处理。
2. **PR #70 合并**：Required Checks 已全绿，是否合并由 Lead 按 Ruleset 与轮次安排决定（本报告不代替合并审批）。
3. **worktree 登记**：新建 `worktrees/android/r112-ci-lint`（分支 `r112-01/ci-actionlint-coverage`）按第 12 节规则应登记到 `docs/WORKTREE_MAPPING.md`；本轮受「PM 仓库仅提交本 md」约束未改其它 PM 文件，请 Lead 补登或授权补登。
4. **边界确认**：本轮未触碰 Android APK 构建、AVD、签名、正式发布、OneDrive/GDrive/SFTP 渠道，未部署 oreki.net，未修改 Pages 仓库，未放宽任何 Required Checks / Ruleset / 受保护 Environment。

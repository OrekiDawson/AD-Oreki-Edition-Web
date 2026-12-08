# R114-02-BUILDMOD（buildmod-retirement）

- Goal：R114-02 架构主线 C；关联 Issue #52
- 负责人：buildmod-retirement（专职）
- 优先级：高（长期，逐闭包）

## 目标
- 最终**物理删除** `scripts/build_mod.py`，正式构建/验证/发布不再依赖它或换名复制品；不得只改名/包 Kotlin 调用器/复制旧 Smali 文本补丁逻辑。

## 第一个最小闭包（本轮）
1. 只读核对 `build_mod.py` 实际执行调用链：CI workflow、`scripts/agp/*`、本地构建入口；读 `docs/BUILDMOD_RETIREMENT_LEDGER.md`，区分「真实生产依赖 / 已迁移功能 / 历史废弃」。
2. 选一个**不与 AGP/R8 冲突**的闭包迁移：优先资源/Manifest/教程/绑定/验证类中可独立迁移的功能（Gradle 任务或 Kotlin 校验），并切换实际消费端。
3. 验证：相关构建/校验跑通；如涉及游戏运行行为，标 NOT RUN 并交 Lead 安排 AVD；CI Required Checks。
4. 更新 `docs/BUILDMOD_RETIREMENT_LEDGER.md`（闭包状态/消费端/证据）。

## 必读
- Issue #52、`docs/BUILDMOD_RETIREMENT_LEDGER.md`、`docs/DELIVERY_RULES.md` §9、`scripts/build_mod.py` 入口与 CI 引用。
## 允许修改
- `scripts/build_mod.py`（逐步移除已迁移段）、`scripts/agp/**`、`scripts/*.py` 相关验证、CI 中对该脚本的调用、ledger 文档；不改 Gradle 主构建文件（协调）。
## 禁止修改
- `agp/app/build.gradle.kts`（agp-native）、R8 规则（r8-on）、游戏业务 Kotlin 语义、正式发布配置。

## 资源与边界（三专项共用）
- 独立 worktree（`worktrees/android/<role>/`），向 `docs/WORKTREE_MAPPING.md` 追加登记；禁止在 main 直接提交。
- 不占 AVD/adb（正式 AVD 用于发布级验收）；不触碰当前长跑存档；不竞争正式签名环境；不自行发布 APK；不绕过 Required Checks。
- 实验构建使用独立 outdir（如 `build/r11402-<role>/`），不写生产 Candidate 产物目录。
- 文件所有权：`agp-native` 拥有 `agp/app/build.gradle.kts`、`settings.gradle.kts`、根 `build.gradle*` 与 Source Sets；`r8-on` 拥有 R8/Keep 规则文件与实验脚本，**不直接改** Gradle 主构建文件（需要时先与 Lead/agp-native 协调，在 PR 说明）；`buildmod-retirement` 拥有 `scripts/build_mod.py` 及其调用链、`scripts/agp/**`、`docs/BUILDMOD_RETIREMENT_LEDGER.md`，不改 Gradle 主构建文件。
- 每个闭包：最小改动 → 验证 → 结果文件 → 中文 commit → 独立 PR → Required Checks → Lead 验收合并 → 同一 Agent 继续下一闭包。
- 禁止长时间只出报告不出可验证成果；禁止为凑量改无关生产代码。
- 结果文件：`reports/R114-02/agents/<role>-<slug>.md`。
- 引用既有 Issue：#25（AGP 原生）、#61（目录标准化）、#52（build_mod 退役）与 R8 长期规则；不重复建 Issue。
## 第二个闭包（Lead 已批准方向，C5）
- C1 已合并（PR #121 -> 95c61c83）。
- C5：纯删除 build_mod.py 中已确认死代码（patch_autobuyer_unlock / patch_frame_cadence / verify / smali_file 等，按 AST 确认无调用），并更新 ledger；不触碰仍被消费的函数。
- 验证：AST 断言、python -m compileall、相关单测、CI；不得破坏现有构建；报告 + PR 不合并。
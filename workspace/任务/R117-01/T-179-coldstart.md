# R117-01-11：长跑结束后 AVD 定向复验（#179 冷启动 + pre-break 上限）

- 所属 Goal：R117-01
- 负责人：android-avd（复用）
- 前置：R117-01-10 的 180 分钟长跑结束（截止 23:04:31 或提前判定）并释放 AVD
- 被测 APK：`工作树/android/r115-p0-gate/build/r117-01-reality/r8off/app-release.apk`，SHA-256 `2f6f5dfc9c163a682d9faf2cf07cac9ddc5963a9c6c00d8334e0dfe576c57c60`（PR #179 最终构建，含 OrekiCrunchGate 冷启动重建）

## 复验 A：冷启动所有权重建（Kody critical 线程的修复）
1. 安装 APK，`pm clear`，冷启动，进新档。
2. 等待首次无限 → **在 break 之前**（`breakInfinityUpgradeBits==0`）**强杀进程并重启 App**（模拟冷启动）。
3. 让 AM 达到 1.8e308 上限，观察 60s 内是否发生真实坍缩（`infinities` 增加），正文是否保持可见（文本行占比判据）。
4. 记录：冷启动首次 `applyCrunchPolicy` 的探针输出（ownedByMod/pausedByMod/blockedByPolicy/canBigCrunch/playerClosed/decision）、是否出现 `cold start ownership reconstructed` 或 `skip forced settlement`，以及 `oreki.crunch.pausedByMod` 标记值。
**PASS 判据**：冷启动后 AM 到上限 → 1 个 tick 内真实坍缩、正文可见、`infinities` 增加；**FAIL**：卡上限且无坍缩/正文空白。

## 复验 B：玩家关闭自动化不被强制结算（fail-closed）
1. 同档在 pre-break 阶段关闭 MOD 全局自动化（或关闭自动大坍缩）。
2. 让 AM 到上限，观察 MOD **不**替玩家结算（无真实坍缩）；原版「必须坍缩」界面属预期。
**PASS 判据**：关闭后无 MOD 强制坍缩；重新开启后下一次有效 tick 恢复托管。

## 交付
- `reports/R117-01/evidence/android-179-coldstart/{screenshots,logcat.txt,probe.txt}`。
- `reports/R117-01/agents/android-avd.md` 新增两节，逐项 PASS/FAIL/BLOCKED/NOT RUN。
- 完成后释放 AVD 并通知 Lead 结果（PASS 才允许合并 #179）。
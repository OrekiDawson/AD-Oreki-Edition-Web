# T-econ-analyst-ds1-fixes

- Goal：R114-01（P0 经济链修复）
- Subagent：econ-analyst（#107 作者；复用，连续第 4 项任务）
- 优先级：P0（合并 #107 前必须修）

## 输入（必读）
- 审查报告：`reports/R114-01/agents/android-logic-hunter-ds1-review.md`（F1–F9 与 PASS 项，含 file:line）。
- PR #107（head 62b9354f，分支 r114-01/ec-tree）。

## 必须修（同一分支追加，最小改动，Kotlin only）
1. **F1 超时释放不可靠**：超时后到下一次 reality 成功（resetCount 变化）前不得重新 addHold；加 ≥15–20s 冷却与总压制时长上限（如累计 ≤10 分钟），并提供日志 `OREKI_REALITY_HOLD ds1-window cooldown/give-up`。
2. **F2 与 Laitela 互斥**：`open` 增加条件——Laitela tier<8 且该阶段需要 Reality 重置推进时不 hold（或检测 `OrekiLaitela` 处于 entropy<0/入场窗口时立即释放）；避免 tier 冻结导致 IU25 永不可买。
3. **F3 暂停失败仍跳门禁**：`runOnce` 跳过 `challengeAutoStartAllowed()` 必须仅在 `isEternityPausedForEcTree()` 为真时生效（约 2 行）。

## 建议同时修（若低风险）
- F4：`updateTreePrep` 前加 `!GameApi.inAnyChallenge()`。
- F5：MOD 关闭/早退分支释放 hold（`OrekiStageAuto` 或 pacing 提供 releaseAll 调用点）。

## 禁止
- 不写存档字段、不伪造资源/解锁、不改 Smali/Java；AVD 真跑 NOT RUN（AVD 长跑占用中）。
## 验证
- kotlinc 全量编译 EXIT=0 + `scripts/build_kotlin.py --verify-abi` EXIT=0；逐条说明每个修复对应行与验证方式。
## 交付
- push PR #107 新 commit（不合并）；报告 `reports/R114-01/agents/econ-analyst-ds1-fixes.md`（每条修复：行号、行为变化、验证、剩余风险）；reply ≤10 行。
# R118-01-07a Android PR #179 独立定向复核

- Goal：R118-01（续做中）
- 派发时间：2026-11-19 02:20（Asia/Singapore，DeepSeek 低谷）
- 承担者：android-independent-review（独立上下文 Agent）
- 优先级：P0（高风险玩法逻辑合并前复核）

## 目标

对 Android PR #179（分支 `r117-01/reality-timing`，最终 HEAD `e98f11b497a5c481feba399388a7b75bc210a461`）做**独立、对抗性、只读**的定向复核，替代已停用的 Kody 付费审查，判断是否存在真实 P0/P1 缺陷或不可破坏约束违规。不得复述 PR 作者结论，必须回到代码与调用链自行验证。

## 已确认事实（不需要重新调查）

- PR #179 共 8 个文件、+706/-18 行；`gh pr diff 179 --name-only` 可获取权威文件列表。
- 6 条 Kody review threads 均 `isResolved=true`；其中 5 条评论了旧提交，最后的 `55d6a720a`（2026-11-19 01:21）未被 Kody 覆盖。
- 最新 HEAD 的 GitHub Actions/Required Checks 全绿（源码规范、AGP 9.5.1 Kotlin DEX parity、Source checks）。
- Kody 因 BYOK 缺失已停用，`Kody Code Review` = SKIPPED；用户决策：不再触发付费审查，改以 CI + 实际运行测试 + 独立定向复核替代。
- AVD 不可用：宿主无 `/dev/kvm`，`emulator` 未安装；不得为此尝试启动模拟器。
- 本地工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate`，HEAD 即 PR HEAD。

## 必读资料

1. `gh pr diff 179 -R OrekiDawson/AD-Oreki-Edition-Android`（完整 diff）。
2. 工作树内以下文件的最新内容：
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiStageAuto.kt`
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiAutomationScheduler.kt`
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiCrunchGate.kt`
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiAutoEternityAdoption.kt`
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/GameApi.kt`
   - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiPlayerIntent.kt`
   - `agp/app/src/test/java/kajfosz/antimatterdimensions/oreki/OrekiCrunchGateTest.java`
3. PR 描述中的 3 条历史高风险项、以及 6 条 Kody 线程正文（可用 GraphQL reviewThreads 读取）。
4. `AGENTS.md`（工作区根）与 Android 仓 `AGENTS.md`：技术边界、验证、不得伪造阶段/资源/解锁。

## 复核重点（按风险排序）

1. **坍缩所有权**：`modOwnsCrunch` / `crunchPausedByStagePolicy` 的建立、维持、释放是否可能替玩家结算、跨存档误接管、或在 Reality 重置后残留。
2. **冷启动重建**：`reconstructCrunchStateOnColdStart` 的可空持久化标记、存档身份校验、失败重试、与 `OrekiPlayerIntent` 闩锁的交互；进程被杀/切档/导入存档场景是否 fail-closed。
3. **pre-break 上限兜底**：`allowPreBreakCapSettlement` 六条件是否真的不可绕过；`isPreBreakPhase()` 是否覆盖 Reality 后 break=false 的歧义；同 tick 恢复自动器后是否仍会被接管分支二次暂停。
4. **玩家意图闩锁**：`shouldInferPlayerClosed` 是否覆盖所有 MOD 自身暂停路径；是否存在反向污染或永久闩锁。
5. **阶段门禁**：首次 Infinity / Break / Eternity / Reality 的解锁与页面可见性是否可能提前；`OrekiAutoEternityAdoption` 在 Reality 后写回开关是否越过玩家关闭意图。
6. **状态与存档一致性**：prefs 标记 vs 存档字段、`saveIdentity` 稳定性、并发 tick/读写顺序、异常路径是否会卡死或双结算。
7. **测试缺口**：现有 JUnit 只测纯判据；指出哪些接线必须有真实运行验证。

## 允许修改范围

- 只读代码与 GitHub。
- 唯一可写文件：`/home/oreki/AD-Oreki-Edition/reports/R118-01/agents/android-independent-review.md`。
- 不修改源码、不提交、不推送、不触发 CI/Kody、不操作 AVD、不清理他人工作树。

## 交付物

报告文件，至少包含：

- 结论：`PASS` / `FAIL` / `BLOCKED`（按复核项分别给出）。
- 每个发现：严重度（P0/P1/P2）、`file:line`、具体触发条件与失败场景、代码证据、建议最小修复、是否需要真实运行验证。
- 对 6 条已解决 Kody 线程的独立判定：真实修复 / 仍有残留 / 误报。
- 明确列出“未验证项”（如 AVD 相关）为 `NOT RUN`，不得写 PASS。
- 复核所用命令与关键输出摘要。

## 完成标准

- 覆盖全部 8 个变更文件与第 2 节的重点。
- 每个 P0/P1 结论都有可复核的代码路径或测试证据。
- 不修改任何源码或仓库状态。
- 报告落盘后向 Lead 返回路径与 ≤10 行摘要。

# R117-01-02c：Reality 后自动化时序修复（探针 + 受管坍缩兜底 + break 后收益模式 + 自动永恒恢复）

- 所属 Goal：R117-01
- 负责人：android-fix（复用，你已完成 02a 与 PR #169 线程修复）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate`（分支 `r116-01/eternity-hold`）
- 优先级：P0（Reality 后成长与 180 分钟目标）
- AVD：当前你在用；本轮结束后先交 android-avd（UI P1 复现），再回来做本条验证

## 依据（reality-econ 只读分析，已完成，务必先读）
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/reality-econ.md`

**关键纠正**：`Player.a.m()` 是 `player.break`，**不是** imaginaryMachines；R116-02 的「未解锁 iM ⇒ IP 不随 maxAM 增长」结论不成立。失败存档 `brake=true`、`maxAM=10^1.616e9`，按公式单次坍缩 IP 指数约 5.2e6，远高于永恒门槛 1.8e308。真正问题是**坍缩没有发生/没有结算**，以及自动永恒被现实重置关掉。

## 任务（按顺序，先零风险后改动）
1. **P0-1 只读探针（先做）**：在 `OrekiStageAuto` 30s 心跳与每次 `bigCrunchReset()` 前后各打一行：`brake`、`log10(thisInfinity.maxAM)`、`log10(Infinity.d())`、`canBigCrunch()`、`auto.bigCrunch{isActive,interval,mode,amount}`、`infinities(before/after)`、`thisInfinity.time`、`eternities`、`auto.eternity.isActive`、`modOwnsCrunch`。仅日志，不改行为。
2. **P0-2 受管坍缩兜底**：若探针确认「接管后 auto.bigCrunch 已停用且受管窗口长时间不结算」，给受管坍缩加**最长 N 秒必结算一次**的兜底（N 由策略给出并写日志；超时后 `canBigCrunch() && bigCrunchReset()`）。不得绕过 `canBigCrunch()`。
3. **P0-3 break 后收益模式**：break 之后不要 100ms 级高频坍缩；改为 **AMOUNT 模式 + 极高阈值**或长窗口，使每次坍缩吃到大的 maxAM（依据：IP/次 = `10^(maxAMlog/308-0.75)`）。只改自动化模式/阈值，**不改原版公式与常量**。
4. **P0-4 Reality 后恢复自动永恒**：`EternityAutobuyerState.reset()` 在本现实永恒数 <100 时会把 `auto.eternity.isActive` 置 false，而现实重置清零 eternities ⇒ 每次现实后都被关掉。用你已有的 adoption 层在「现实后、eternities<100」窗口把开关写回 true 并打日志；只在真实阶段窗口内，尊重玩家手动关闭（若玩家显式关闭则不要强开，需记录判断依据）。
5. **P1-1 注释纠错**（零风险）：`OrekiReality.smali:21` 的 `maxRM ≥ 1e4000` → `maxEP ≥ 1e4000`；`OrekiStageAuto.kt:1904-1906` 的 `m() 是 imaginaryMachines` → `m() = player.break`；`GameApi.kt:2324` 的 canReality 注释同步改。

## 验证
- 构建：`bash scripts/agp/r109_build_ab.sh --jar ... --variant off --outdir build/r117-01-reality`。
- AVD（拿到后）：真新档 → 首无限 → 首永恒 → 首现实 → Reality 后 10 分钟内观察：`auto.eternity.isActive` 是否恢复、是否有受管坍缩、IP 是否越过 e308、有无 FATAL/ANR；记录真实墙钟与游戏内时间。
- 未拿到 AVD 前不写功能 PASS。

## 交付
更新 `reports/R117-01/agents/android-fix.md`（追加 02c 段）：逐项改动、探针日志摘录、构建 SHA、AVD 结果、遗留风险；PASS/FAIL/BLOCKED/NOT RUN 分开写。

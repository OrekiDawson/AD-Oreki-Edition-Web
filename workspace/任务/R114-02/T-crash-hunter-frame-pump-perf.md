# T-crash-hunter-frame-pump-perf

- Goal：R114-02（P1 性能/UX，只读，不占 AVD/adb/构建）
- Subagent：android-crash-hunter（复用；负责 ANR/性能相邻问题）
- 优先级：P1（不阻塞发布）

## 背景（已确认事实）
- 既有报告 `reports/R114-01/agents/android-performance-hunter.md`：P1 发现「UI 帧泵每帧 invalidate 45–120 个 TextView，median fps 53 vs 60」。
- 相关代码：`OrekiUiFramePump.kt`、`OrekiGuiStage.kt`、`OrekiNavRefresh.kt`、`reports/R101-p0-fix/PERFORMANCE-60FPS.md`。

## 任务（只读分析 + 补丁提案，不提交生产代码）
1. 复核帧泵刷新策略：每帧刷新范围、无效重绘来源、是否有可合并/节流/dirty-check 的更新（给 file:line）。
2. 量化收益上限（基于既有 Perfetto/gfxinfo/日志证据，不新跑 AVD）；列出最小改动方案（例如按脏值/低频刷新/批量 setText 合并），评估对实时性（资源/阶段变化）的影响与回归风险。
3. 给出可落地的 Kotlin 补丁形状（伪代码或 diff 片段，不提交），以及需要的验证（AVD 性能采样/帧率/功能回归）。
4. 结果写 `reports/R114-02/agents/crash-hunter-frame-pump-perf.md`；reply ≤10 行。
## 禁止
- 不占 AVD/adb、不改生产代码、不构建、不发布；不重复全量反编译。
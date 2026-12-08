# T-android-logic-hunter-ds1-review

- Goal：R114-01（P0 经济链）
- Subagent：android-logic-hunter（游戏机制/存档只读分析 + 可选 Kotlin 修复建议）
- 优先级：P1（不占 AVD/adb，不构建）

## 已确认事实
- 首阻塞：Reality 会清零 EC 完成数（completions=[5×9,0,0,0]），EC12×5 周期 3–9 分钟 vs Reality 中位 602s。
- 修复 PR #107（未合并）已实现：OrekiRealityPacing 多 hold + ds1-window（EC11&EC12 满 5 或 DS6 已买且 IU25 未买时压 Reality，180s 上限、IU25 买到即释放）+ 备树期暂停永恒/批量购买/respec。AVD 验证 NOT RUN。

## 允许改动
- 只读代码分析；可写报告与建议 diff（不提交生产改动）。
## 禁止
- 禁止 adb/AVD/Gradle 构建；不改工作树代码；不合并。

## 实施要求
1. 逐条审查 ds1-window 判定与释放路径：条件边界（EC11/EC12 满 5 判定用哪个字段）、IU25 判定（bits 14）、DOOMED/PRE_REALITY 早退、异常 fail-open、180s 上限与 20s 停滞释放、重启自愈（elapsedRealtime 归零）、与 Laitela hold 的交互。
2. 找出可能导致「永压 Reality」或「hold 泄漏」的具体代码路径与证据行号；给最小修正建议。
3. 审查备树期暂停永恒与 `challengeAutoStartAllowed` 的交互：暂停期间是否可能被误判为玩家关闭（PR #107 声称已跳过）；给出 PASS/FAIL/UNKNOWN。
4. 报告 `reports/R114-01/agents/android-logic-hunter-ds1-review.md`；reply ≤12 行（风险清单、证据行号、修正建议、结论）。
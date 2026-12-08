# R117-01 任务队列与状态板

Goal：R117-01（Android/Web 双端 Bug 修复、玩法一致性与 AGP/R8 迁移）
更新时间：2026-11-17 19:05（Lead）

| 编号 | 任务 | 负责人 | 状态 |
|---|---|---|---|
| R117-01-01a | Android AVD 新档首轮检查 | android-avd | **DONE**（P1×3、P2×1；后续复核推翻 03/04） |
| R117-01-01c | 空白/弹窗/首启弹窗根因与修复 | android-avd | **DONE（无修复）**：02 在 main 基线不复现，03 为坐标误报，04 为原版设计 |
| R117-01-01c-b | #169 分支空白定向复核 | android-avd | RUNNING |
| R117-01-01b | Web Playwright 首轮 | web-test | **DONE**：无 P0 |
| R117-01-03 | Web 自动购买器对齐 | web-test | **PARTIAL**：修 1 P1（PR #61）；01b-02 差异待决策 |
| R117-01-03b | Web PR #61 三条线程修复 | web-test | RUNNING |
| R117-01-02a | PR #169 三线程修复 | android-fix | **DONE**（HEAD f9e1c6478；AVD 回归：首无限 130.1s / 首永恒 698.4s，FATAL 0） |
| R117-01-02c | Reality 时序修复 | android-fix | **实现+构建完成**（r117-01/reality-timing：1a26b2373 + 5659ba26b）；AVD 验证待排 |
| R117-01-02b | Reality 经济链只读分析 | reality-econ | **DONE**（推翻 iM 归因；Player.a.m() 是 player.break） |
| R117-01-04 | AGP/R8 可用性 | agp-r8 | **DONE** |
| R117-01-04b | R8 ON 一键化 + 并发安全 + 自举 | agp-r8 | **DONE**（79ea1a86e，未开 PR） |
| R117-01-05 | Kody 强度统一 Balanced | lead | **DONE**（PR #174 合并） |
| R117-01-05b | PR #170 事实库线程 | facts-docs | **DONE**（f7bb1fff，0 未解决，Kody pending） |
| R117-01-06 | 合并 #169/#170/#176/Web #61 | lead | WAITING（Kody + AVD） |
| R117-01-07 | 三仓规则 PR 收口 | facts-docs | RUNNING |
| R117-01-08 | 六仓 Issue/PR 清理 | repo-triage | RUNNING |

## 今日已合并
- Android #175、Web #60、Pages #18（规则 PR）、Android #174（Kody 强度）。
- 已关闭 Issue：Android #165、Web #53。

## 关键阻塞
- #176 / #170：0 未解决线程，等 Kody 对最终 HEAD 完成（pending）。
- Web #61：Kody 曾 pass，3 条新线程由 web-test 修复中。
- #169：等 android-avd 空白定向复核结论；若为分支特有，先合入 02c 的 P0-5 再合并。
- AVD 复验：02c APK eb926445 待 android-avd 释放。
# R101 收尾任务：autoEternity=false 自动永恒阻断点

状态：已完成修复与验收；发布 3/4 渠道成功，GitHub（push + Releases）因本机凭据失效 BLOCKED
轮次：R101（不新开 R102）
完成时间：2026-11-12 03:20（Asia/Hong_Kong）

## 目标

修复「用户原始存档 autoEternity=false 却发生自动永恒」的唯一发布阻断点，完成三场景真实 AVD 验收，
并在全部门禁 PASS 后发布 R101 合格稳定版。

## 结果

- 全量枚举永恒结算入口并完成 ABI 取证（Player$Auto.o / AutobuyerState.b / EternityAutobuyerState.c）。
- 新增 Kotlin 单一门禁 OrekiAutoEternityGate；GameApi.eternityTick() 前置判据；
  build_mod.py 给 Challenges.update 的 CA 钩子加 challengeAutoStartAllowed() 判据。
- 场景 A（autoEternity=false）：canEternity=true 真实存档 40 秒窗口无结算；原档副本 240 秒无结算 PASS。
- 场景 B（手动永恒）：原版按钮结算 bigE 14→15、et 25→26、EP 4.219e6→6.673e6，冷启动保持 PASS。
- 场景 C（autoEternity=true）：新档真实条件达成后门禁 allow=true，03:03:46 自动结算 bigE 0→1、EP 0→2 PASS。
- 回归：autoBig 首拍不清零保持；存档持久化保持；性能 60.3 fps / app work p95 7.69 ms PASS。
- 最终 APK f388dc5087acaa674ecf782e0123e33b7e9d9ec6693e019f9bfa6acd899c60c9，verifyRelease 15/15。
- 交付：本地 / OneDrive / Google Drive 成功；GitHub Releases + push BLOCKED（HTTP 401 / 无凭据）。
- Web：等价修复 + 教程/附录 F 文案，check_eternity_gate.mjs 70/70；真实浏览器 NOT RUN，oreki.net 未部署。
- 提交：Android e7c750bc（本地）、Web 73ca76f（本地）；两仓 push 均因无 GitHub 凭据 BLOCKED。

## 不可破坏约束（已遵守）

- 未回退 autoBig 首拍清零修复；未改 EP/永恒/奖励公式；未伪造进度与结算；手动永恒入口不受影响。

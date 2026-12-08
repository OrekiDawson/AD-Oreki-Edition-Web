# R119-01 动态任务队列

- Goal：R119-01
- 启动：2026-11-19 02:50（Asia/Singapore）
- Lead：Claude Code + CloudCLI + DeepSeek（`deepseek-flash[1m]`）
- 复核：2026-11-19 03:10

| 编号 | 任务 | 负责人 | 状态 |
|---|---|---|---|
| R119-01-01a | CloudCLI + Claude Code + DeepSeek 最小端到端验证 | Lead | DONE：核心链路 PASS；Queue NOT RUN、Subagent R118 两次被终止；报告 `reports/R119-01/harness-verification.md` |
| R119-01-02a | Web 首现实 P0 复现与修复（Issue #69） | Lead + ad-oreki-edition-44 | FIX MERGED：Web PR #70 `2d8fc86`；载入例外实测 et 5→113、EC8=5；首现实仍未在 500s 内出现，180 分钟目标 NOT RUN |
| R119-01-03a | Android P0/P1 AVD/真机验证 | Lead | BLOCKED：宿主无 `/dev/kvm`，x86_64 AVD 无法启动；无 adb 真机 |
| R119-01-04a | GitHub Issues/PR/CI 与替代门禁处理 | Lead | PARTIAL：R118/R119 已合并 PR 门禁完成；Android #112/#107 陈旧但 CI 绿，#103 CI FAILURE，#128 draft，本轮不盲目合并 |
| R119-01-05a | AGP 9.5.1 / R8 增量核验 | Lead | PARTIAL：r8off 构建 PASS；R8 仍为实验，Draft #128 不作为正式验收 |
| R119-01-06a | Web GA 移除与 Pages 部署验证 | Lead | DONE：PR #68 `d247371` + #70 `2d8fc86` MERGED；Pages `44377531132` SUCCESS；线上 `deployment.json`=`2d8fc86`；`verify-online.mjs` PASS |
| R119-01-09a | Web et=113 第二停滞诊断与 PR #71 | ad-oreki-edition-44 + Lead | OPEN：PR #71 draft `c05ab39`（EC1/EC4 EP 门槛豁免）；4181 长跑仍停在 et=113，第二阻塞未定位；Lead 已提供 `shouldHoldReset` 假设 |
| R119-01-10a | Android EC1/EC4 收益门槛 parity | Lead | BLOCKED：Issue #184 已登记；需 Web #71 验证 + AVD/真机；当前不改 Kotlin |
| R119-01-07a | 真新档 180 分钟真实墙钟通关 | Lead | NOT RUN |
| R119-01-08a | Android 读档后 EC 链门禁修复（Web #69 同源） | Lead | DONE：PR #183 MERGED `e5175df9`；单测 12/12 PASS；AVD NOT RUN；P1 APK `19b9f31d…` 已构建 |

## 当前事实

- DeepSeek 余额：**CNY 67.59**（02:49 实测 `/user/balance`），可用；余额未知或低于 ¥10 时停止收费任务。
- CloudCLI：`cloudcli.service` active（02:27 起）；当前 Claude Code 会话由 CloudCLI 启动，模型 `deepseek-flash[1m]`，工具调用正常；会话恢复（同一 session 在中断后继续）已实际发生。
- Claude Code：`/home/oreki/.local/bin/claude` 2.1.327。
- R118 交接：Android PR #179（`1526a8b`）、#182（`f131fe2`）、Web #67（`344a065`）、Workspace #8（`db038aa`）均已合并；Kody 仍停用，`KODY NOT RUN` 不冒充 PASS。
- AVD：`/dev/kvm` 不存在；`ad-game-api37` 为 x86_64，无法软件加速启动；`adb devices` 无真机。
- Android 构建（静态 PASS，运行 NOT RUN）：
  - 修复前 main `1526a8be0`：`build/r119-01-main/r8off/app-release.apk`，SHA-256 `2aad9a64…`；
  - 含 P1 修复 main `e5175df9`：`build/r119-01-p1/r8off/app-release.apk`，SHA-256 `19b9f31d816fc691f1ad99491a5c03bd448c5cd97dd489a7b2f312b9d8e03e8b`；
  - 两次签名证书 SHA-256 均为 `95960bce…3197`；versionCode `30210002`、versionName `3.21.0`。
- Web Issue #69：修复 PR #70 **MERGED** `2d8fc86`；`_lockedLayerDriveAllowed` 载入例外改用 `_everEternitied()`，与 Android #183 同口径。并行会话实测修复前存档 et 5→15→28→76→113、EC8=5、maxEP 304268→576584；首现实未在 500s 内出现，继续按真实墙钟观察。
- **A/B 证据**：门禁受阻（4173，900s）时 et 恒 5、EC 仅 EC5=5、tsR=false、ds=[]；诊断前置 `auto.eternity.isActive=true` 时 30s 已 et=10、EC2=5，证明下游 EC 链可推进，唯一阻塞是读档后的所有权门禁。
- Web main `2d8fc86` CI（Node checks + Mobile Chromium smoke）SUCCESS；Pages 部署 `44377531132` SUCCESS；线上 `deployment.json`=`2d8fc86`，`verify-online.mjs` PASS（新档门禁、0 错误、0 外部统计）。并行会话独立复验同 PASS（首次部署传播期 503，重试 200）。
- 第二停滞诊断：并行会话 4183 扩展探针读取 `shouldHoldReset()`、crunch skip 计数、executor debugState；PR #71 仍 draft，不合并。
- **并行会话协调**：`ad-oreki-edition-44 [7a82d8]` 负责 Web Issue #69 修复与 4174/4176 运行验证；Lead 不修改 `src/core/oreki-eternity-automation.js` 与其证据文件。
- 已知风险：首现实超时需区分「正常慢」与「Reality 自动化/成长停滞」；不得直接把超时判为游戏 P0；Android 无运行验收不得称稳定版。

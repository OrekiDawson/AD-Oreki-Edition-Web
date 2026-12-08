# R114-01 Subagent 调度台账（§14 规则 9 落地）

> 更新时间：2026-11-15 21:10 +08。用途：记录任务队列、派遣与结果，供 §14 回归验收与交接。

## 当前队列（按 P0 ＞ P1 ＞ P2）
| 优先级 | 任务 | 负责人 | 状态 | 写入范围（防冲突） |
| --- | --- | --- | --- | --- |
| P0 | Android Reality P0 修复 + 真新档 180 分钟长跑（AVD 独占） | Lead | 长跑进行中（20:07:19→23:07:19） | android 主工作树 / reports/R114-01/avd-evidence |
| P1 | 膨胀（Dilation）自动化缺口只读分析与最小实现方案 | econ-analyst | 已派遣 | reports/R114-01/agents/dilation-gap.md |
| P1 | 候选 APK 独立核验（签名/包名/DEX/ABI/回执）+ PR 合并阻塞定位 | ci-r8 | 已派遣 | reports/R114-01/agents/candidate-verify.md |
| P2 | Web 合并后回归 + 跨端归属语义对照 | web-parity | 已派遣 | reports/R114-01/agents/web-postmerge.md |
| P2 | 事实库旧 § 引用收口（独立分支/PR） | facts-split | 已派遣 | worktrees/android/facts-split（docs/r114-facts-followup） |
| P2 | 原版 Wiki 全量中文翻译（CC BY-SA 4.0 署名） | wiki-editorial | 进行中 | worktrees/experiments/ad-kb-r114-tr（docs/r114-original-translation） |

## 冲突与资源纪律
- AVD/长跑：仅 Lead 操作；其他 Agent 明令禁止 adb/AVD/Gradle/发布。
- Wiki 治理与原版翻译：同一 Agent（wiki-editorial）串行，避免同文件并发；后续如拆两个 Agent 必须再分文件范围。
- facts-split 使用独立 worktree，不在 Android 主工作树写入。
- 本轮长跑期间**禁止**无必要构建；仅 Lead 在必要时构建候选。

## 完成即处理（本轮已执行）
- 已完成的子 Agent：web-parity（Web 修复已合并）、econ-analyst（经济链分析）、ci-r8（CI 审计）、facts-split（FACTS 拆分 PR #93）、wiki-editorial（PR #25 已合并部署）。
- 上述完成后 Lead 均检查结果、记录 PASS/FAIL/BLOCKED/NOT RUN，并重新派遣了新的可执行任务（本轮 4 项），未让可用 Agent 闲置。

## 回归验收对照（§14 六、）
1. Subagent 完成后 Lead 正常收到结果：PASS（21:00:38 唤醒实测 + 各 Agent 报告均收到）。
2. Lead 能产生实际可见回复：PASS（21:01 / 21:03 / 21:06 / 21:09 回合均有可见正文）。
3. 待办队列存在时空闲 Subagent 能接手：**本轮执行中**（4 个空闲 Agent 已各自接手新任务）。
4. Lead 等 AVD 时独立文档任务仍推进：PASS（长跑期间完成 FACTS 拆分、Wiki 治理、诊断报告、规则修订）。
5. 没有可执行任务时正常释放：PASS（无占位任务；已完成的 Agent 未强行续派无关工作）。
6. 用户暂停或高峰停工时全部调度停止：规则已写入 §14 第 12 条（本轮未触发）。
7. 无无限空轮次/重复派遣/文件冲突：PASS（4 个 Agent 写入范围互不重叠，且均禁用构建与 AVD）。
## 完成记录（21:14）
- **web-parity**：合并后回归 4 PASS / 1 FAIL（换存档失效）→ 立即复用派发「最小修复」；
  已交付 PR #41（commit dfae477，+43/−2，worktree worktrees/web/r114-saveid，未动分歧的本地 main）：
  诊断用例 24/27 → **27/27 PASS**；check_eternity_gate 87/0、check_stage_gate 18/18、check_managed_autobuyer_state 14/0 全 PASS；CI（含 Mobile Chromium smoke）全 PASS。
  Lead 决策：**已合并**（squash 78003079），Web main CI 重新运行中。该 Agent 当前无其它 Web 任务 → 正常释放（不造占位任务）。
- 记录：Web 侧「换存档失效」缺口 = CLOSED（PR #41）；Android 侧对应能力由 OrekiAutoEternityAdoption.bindSave() 提供。

## 合并记录（21:40）
- **Android PR #92 已合并**：951fa231（Reality P0 修复 + 3 P1 + 1 P2 Codex 修复；5 项 Required Checks 全绿，评审线程全 resolve）。
- Android PR #93 8e288779（FACTS 拆分）、#95 5813f314（事实收口 v2）、#96 7ef66727（R114 事实写入）均已合并；#94 已关闭由 #95 取代。
- KB PR #25 eb460f8（反日志化+部署 PASS）、#26 0efd04c2（原版中文专区第一批）、#27 0d2c74bd（状态页+覆盖率台账）、#29 fe939071（七位天神全部译完）已合并；#28 因 main 前进冲突，editorial 正在重接。
- 候选 APK 与 release 说明：fix3/fix5 均早于 #92 合并 HEAD；**最终候选必须从合并后 main 重建**，且 versionCode 需 bump 后才能作为新正式发布。

## 事件：180 分钟长跑中断与恢复（22:00-22:06）
- 原因：**用户主动重启电脑**（非 Harness/脚本故障）。旧跑次于 21:52:36 t=6317.0s（105.3 分钟）中断，emulator/adb 随重启消失；中断时 realities=9、autoEt=true、Lai'tela tier 8、credits=false，无 verdict。
- 证据保留：android/AD_Oreki_Edition_Android/reports/R114-01/avd-evidence/fresh-180min/（run.log/samples.json/logcat.txt/milestones.json），另存中断存档 aborted-run-player.json（realities=9）。
- AVD 恢复方式（抗会话归档/重启）：systemd user 单元 ad-avd-emulator.service（Restart=always、enable、loginctl Linger=yes），不再作为 Harness bash 作业子进程启动。
- 长跑恢复方式：systemd user 单元 ad-r114-run.service（工作目录 + PATH 固定，日志 append 到 fresh-180min-final/service.log），22:04:39 安装最终 APK、22:04:40 pm clear 真新档、22:04:55 开始，预计 **01:04:55** 结束。
- 最终 APK：build/r114-final/ab/r8off/app-release.apk = **f7f900ae61f41a52f1c0308c1a044e171d2d6914d059f487669a841cdeb8c51a**，与 build/r114-fix6 完全相同（合并后 main 树等价）；包含 #92 Reality P0 + #97 EC 门禁/EventHub 短名。
- 已合并：#100 b8be89e4（事实库）、#97 33e15f7（Bug Hunter 修复，5 项 Required Checks 全 PASS）。
## 文件交接规范落地（22:40）
- 新增 `tasks/R114-01/` 任务派发目录与 README；已落盘：T-wiki-editorial-nav-prose、T-wiki-translation-prose、T-ci-r8-release-chain、T-econ-analyst-ec-tree-verify。
- AGENTS.md 新增 §17（Subagent 文件交接强制规范）；此后 send_message 只发任务文件路径。
- 结果统一写 `reports/R114-01/agents/<agent>-<slug>.md`，Lead 读文件验收。
## 23:03 进展快照
- 长跑：realities=5 @t=3314s，autoEt=true，无崩溃；预计 01:04:55 终局。
- 组合验证 APK 重建为 combo2（含 #103 + #107 + 命名修正）：SHA-256 8f6a1d3b2decd6220287a3a16aa34fb88cb3846a786e513247ebea056c3f95c1，已更新 ad-r114-verify.service。
- PR #108 已合并（AGP provenance 生产者 + AGP 候选入口 + fullGame v3 签名 + patch-contract 四项判为契约过时）。
- PR #107 命名增量违规已修（dilationStudy6Bought），CI 重跑中；AVD 验证前不合并。
- Wiki：全部内容/导航 PR 已合并并部署，线上 https://wiki.oreki.net/ 200 且首页出现「游戏总览/入门指南/原版 Wiki 中文翻译」新导航文案。

## 23:22 发布链路合并快照
- Android 已合并：#110 2353c9cd（bundle 组装脚本）、#111 0ff543e0（patch-contract 4 项对齐，真实 APK 17/17）、#109 0464d0fb（candidate-unified 接 AGP 路径 + provenance + 强制 v2+v3，删除旧链入口）。
- 合并冲突已人工解决并保留双侧测试步骤（ci.yml），YAML 校验通过。
- 仍未解除：C1 bundle 上传（assets/baseline/legacy/gamejar/modtree → 私有仓 AD-Oreki-Unified release asset，01:05 后执行）、versionCode bump、8 项 AVD acceptance.json、delivery_tool 审计。
- 长跑：realities=7 @4578.2s（76.3 分钟），autoEt 持续 true。

## 23:26 Wiki 导航线上验收（PASS）
- 用 curl 抓取 https://wiki.oreki.net/ 的 HTML，13 个导航项全部存在，出现顺序为：
  游戏总览 → 入门指南 → 原版 Wiki 中文翻译 → MOD 玩法与机制 → 当前项目状态 → 架构与运行时 → 逆向与语义映射 → 构建与交付 → 故障排查 → 参考资料 → 历史归档 → 知识库规则 → 版权与许可。
- 与用户要求的 11 项一级 + 末尾站务链接完全一致（服务端渲染顺序，非运行时 JS 排序）。
## 23:33 发布链路关键突破（C1 解除 + 程序化审批实测成功）
- 私有 bundle 已上传：`OrekiDawson/AD-Oreki-Unified` draft release `r114-build-inputs`，asset `oreki-build-inputs-r114.tar.gz` 421,014,297 B，SHA-256 `7d7644f7fbb5fce2f2964b0ef6a1248e3ea05d722e5b00d639d975512bb16f72`（顶层布局已按 #109 的校验修正为 legacy/apktool.yml）。
- `android-signing` Environment 变量已更新：`OREKI_BUILD_BUNDLE_URL=…/releases/assets/751422489`、`OREKI_BUILD_BUNDLE_SHA256=7d7644f7…`、`OREKI_GAME_JAR_SHA256=5f0fcf39…`。
- 已 dispatch candidate（run **43730492485**，source_sha=0464d0fb，与 origin/main 一致）；`pending_deployments` 实测 `current_user_can_approve=true`，用 `environment_ids[]=27178153730` 程序化审批成功，run 从 waiting → **in_progress**，validate job PASS，构建/签名 job 进行中。
- 审批脚本修正 PR **#112**（原实现漏传 environment_ids 导致 HTTP 422，已修并 fail-closed）。
## 180 分钟目标达成（真实新档连续跑次，未注入任何资源）
- 跑次：ad-r114-run.service，2026-11-15 22:04:55 开始，APK f7f900ae61f41a52f1c0308c1a044e171d2d6914d059f487669a841cdeb8c51a（origin/main 树构建，含 #92/#97/#100）。
- creditsFinished=true 于 t≈6864.9s（真实墙钟 114.4 分钟），远小于 180 分钟上限。
- 三证：credits-6870s.png（通关界面截图）、credits-player.json、logcat-credits.txt（92,713 行）。
- 存档真值：realities=9、creditsFinished=true、pelle.doomed=true、pelle.records.totalAntimatter≈1.52e646457009、laitela tier=8、imaginaryUpgradeBits=16400（bit4=Laitela、bit14=IU25 已买）、dilation.active=false（该 APK 不含 #103）。
- 关键日志：OREKI_PELLE Pelle 毁灭已进入（原版 initializeRun）23:54:08 → 23:59:20 credits 触发。
- records.fullGameCompletions=0 说明：该字段统计完整重置（再玩一遍）次数，不是通关判定；通关判定为 creditsFinished（原版 endState≥1，由 Pelle totalAntimatter 越阈值置位）。
- 跑次继续至 180 分钟（01:04:55）采集稳定性与脚本 verdict，不提前终止。
## 00:12 签名核验方法修正（重要，避免误判）
- 对 candidate APK 42b8a432 实测：直接 `apksigner verify --verbose` 会因 APK minSdk=32 报 `v2=false / v3=true`；加 `--min-sdk-version 24` 后同一文件报 **`v2=true / v3=true`**（36.0.0 与 37.0.0 两个 build-tools 一致）。
- 结论：该 APK **确为 v2+v3 双签名**，与此前 CI verify-release.json 的 `schemes.v2=true/v3=true` 一致；此前 combo3/combo4 的 v2=false 测量同样是测量方法问题，需用 `--min-sdk-version 24` 复核。
- 对后续验收/门禁/事实记录的强制口径：检查 v2 必须传 `--min-sdk-version 24`（或更小），否则会误报缺失并可能误导发布决策。
## 00:40 四渠道 preflight 与开发机 checkout 修正
- ci-r8 只读核查（报告 reports/R114-01/agents/ci-r8-four-channel-preflight.md）：GitHub Releases 读 PASS（Latest=R103/android-update-3.21.0-3d924271）；OneDrive rclone 读 PASS；Google Drive rclone 读 PASS；第四渠道本地 pull 服务 PASS 但**开发机 checkout HEAD=66ba5b38 过旧**（缺 0f547d11 pull 修复、policy 仍 30210000）⇒ 发布后会拒新版。
- 已修正开发机运行 checkout：从 origin/main 更新 scripts/pull_stable_release.py（EXPECTED_VERSION_CODE 改由 policy 派生）与 scripts/release-gate-policy.json（versionCode=30210001/ready-for-release），实测读取正确。未切换分支、未丢弃任何未提交文件。
- release 命令序列（ci-r8 §4）：release-gate-unified(candidate=43735315296/verify=43735739171/expected_sha256=a12b5cd6…/acceptance_commit_sha/acceptance_path/delivery_tool_sha=db64a94e/confirm=VERIFY-ONLY) → 审批 android-release-review；通过后 release-unified 同输入 confirm=PUBLISH-STABLE → 审批 stable-release 两次（gate/publish），共用 concurrency 串行。
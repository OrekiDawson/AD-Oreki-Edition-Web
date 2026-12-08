# R110-01 执行报告（进行中）

- 轮次：R110-01（2026-11-14 起，北京时间 UTC+8，周六全时段低谷）
- Lead：DeepSeek（Harness）；本轮未启用子 Agent
- 承接：R109-01 全部真实成果（Android 技术分支 aa3a2efb、R109 AVD 证据、R8 构建实验、Web/Pages 已验证状态）
- 纪律：只记录真实验证过的结果；未运行 = NOT RUN，失败 = FAIL，受阻 = BLOCKED；不写 Player 字段、不注入资源、不伪造结算。

---

## 1. 启动状态核对（15:13–15:30）

| 项 | 实测 |
| --- | --- |
| 宿主时间 | 2026-11-14 15:1x +08（周六，全时段低谷；下一高峰周一 09:00） |
| AVD | emulator-5554（AVD ad-game-api37）在线；游戏进程存活，无 FATAL/ANR |
| 采样器 | R109 m4-gameend 采样器在交接时已终止；15:16 以 --no-restart 续采到 m4-gameend-cont |
| Android 仓库 | r107-01/agp-runtime HEAD aa3a2efb；本轮新增改动见 §5 |
| Web 仓库 | feat/r108-01-web-reality-chain HEAD 416ce947（本轮未动） |

---

## 2. P0-A：Android 原版真实 gameEnd —— PASS（夹具存档）

### 2.1 结论

**Android 端已真实达成原版 isGameEnd=true。** 证据链：

| 证据 | 值 |
| --- | --- |
| player.celestials.pelle.records.totalAntimatter | **1e1048.0788**（>= 1e1000） |
| 用构建内 MOD 判据（OFFSET=1.0 / TARGET=1001.0）重算 endState | **1.01018 >= 1** |
| player.isGameEnd | **true**（存档 player-gameend-e1048.json） |
| 结束 UI | credits 结束序列 →「通关游戏 / 再玩一遍？/ 选择符文皮肤」 |
| logcat | 15:41:56.519 OREKI_PELLE: GAME_END_REACHED isGameEnd=true（原版 GameEnd.gameLoop 置位） |
| 崩溃/ANR | 无 |

证据目录：android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m6-gameend/
（README.md、player-gameend-e1048.json、live-01..10.png、endseq-1..3.png、logcat-gameend-filtered.txt）

### 2.2 修复的真实 Bug（根因 → 最小修复）

- 现象：Doom 后期 AM 指数长期停在 e612~e615，现实碎片仅按墙钟累积，Pelle 可重复升级
  rebuyables 卡在 [8,4,0,0,0]（下一级 antimatterDimensionMult 需 1e10 碎片）。
- A/B 实测（Oreki 设置页切换倍率，只读采样 player.json）：
  - 倍率 100× → 10000×：维度产量提升约 100–115×（倍率对产量生效）；
  - 同样对照下现实碎片速率都约 2.7e6/s（**完全不吃倍率**）。
- 代码根因：Game.gameTick 中 Pelle.gameTick 用的是 move-wide/from16 v2, p2 的 raw diff，
  未经过 4.1 的 OrekiSpeed.apply 注入点（维度产量用的是已放大的 Ref$DoubleRef.element）。
  这与 R1 已修过的 a.d(DZ)（Ra 记忆/动量/莱特拉暗物质）是同一类缺陷。Web 端 game.js 的
  唯一放大点让 Pelle.gameLoop 同口径吃倍率，因此这是真实的双端不一致。
- 最小修复：scripts/build_mod.py 新增 4.1c，在 Game.gameTick 调用 Pelle.gameTick 前对 v2/v3
  执行 OrekiSpeed.apply(D)；只改这一处，不动真实时间语义入口。构建自检从「apply 恰好 1 处」
  收紧为「恰好 2 处：gameTick 主差 + Pelle 末日差」，并分别断言两处存在。
- 修复后：现实碎片随倍率放大（1e12 级）→ antimatterDimensionMult 8→10、timeSpeedMult 4→6 →
  维度倍率 10^(x^5.1/1e3) 爆炸 → totalAM 冲到 e1048 → endState 过 1 → 原版置 isGameEnd=true。

### 2.3 边界（必须如实说明）

1. 本次结束发生在**同签名覆盖安装后首次冷启动的「离线补帧」阶段**（加载界面显示“在你离开的 18 秒里”），
   不是从零开始的实时墙钟跑次。它证明「Android 原版判据可真实达成、修复有效」，
   **不等于** P0-B「默认新档 ≤180 分钟」通过。
2. 存档是 R109-01 注入夹具（用途：终局链机制验证），非玩家真实新档。
3. 结束后 isGameEnd=true，原版按设计冻结保存（本次捕获到 endState 刚过 1 时的存档）。

### 2.4 构建产物

- APK：build/gradle-stage/反物质维度.apk，84,691,115 bytes
- SHA-256：2054c083601bd15fe26a3232185e0d5ac28c5f70afd3ce1e9f619d22bc18e555
- 签名：v3；证书 SHA-256 95960bce0d8806124d72755d827fcd9216919cac29147635767a967360ed3197（原身份）
- 构建：./gradlew assembleRelease --offline --no-daemon（1m41s，含 smali 自检）

---

## 3. PASS / FAIL / BLOCKED / NOT RUN 一览

| 项 | 状态 | 说明 |
| --- | --- | --- |
| P0-A Android 原版真实 isGameEnd | **PASS（夹具存档 + 离线补帧结束）** | totalAM=e1048、endState=1.0102、isGameEnd=true、结束 UI 与 logcat 齐全 |
| P0-A 末日阶段倍率不一致根因 | **PASS（已修复并验证）** | A/B 实测 + 构建自检 + 结束结果三证 |
| P0-A 旧长跑进程/存档保护 | PASS | 未清档；改动前存档已备份；仅在验证修复必需时重启游戏 |
| P0-B 默认新档 ≤180 分钟 | **NOT RUN**（进行中） | 依赖修复版 APK 的真实新档跑次 |
| P0-C AGP R8 OFF/ON AVD 运行 | NOT RUN | 未开始 |
| P1 CI/PR 整合 | NOT RUN | 未开始 |
| Web/Pages | 沿用 R109-01 已验证结论（本轮未重测、未改动） | — |

---

## 4. 本轮时间线

- 15:13–15:30 启动核对、续采 m4、定位末日停滞。
- 15:30–15:40 倍率 A/B 实测（100× / 10000×），定位 Pelle.gameTick raw diff 问题。
- 15:40–15:42 修改 scripts/build_mod.py（4.1c + 自检）、重建 APK、覆盖安装。
- 15:41:56 原版 GameEnd 置 isGameEnd=true。
- 15:46–15:49 重启复现 + 存档取证：totalAM=1e1048、endState=1.0102、isGameEnd=true、
  通关 UI（再玩一遍/符文皮肤）截图。
- 15:50 以后：补证据 README、更新报告、启动 P0-B 新档跑次。

---

## 5. 变更清单

- android/AD_Oreki_Edition_Android/scripts/build_mod.py
  - 4.1c：Game.gameTick → Pelle.gameTick 前对 v2/v3 应用 OrekiSpeed.apply(D)
  - verify_payload：apply 注入点自检 1 → 2 处，并分别断言
- android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m4-gameend-cont/（续采 + UI 现场）
- android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m6-gameend/（gameEnd 证据）

---

## 6. 环境与安全

- 同一时间只允许一个重型 Android 构建；AVD 由 Lead 独占操作。
- 未对共享 AVD 执行无协调的 pm clear/卸载/存档清理；改动前 player.json 已备份。
- 速度设置已恢复默认 10000×（oreki_prefs.xml 核对）。
- OOM/AVD：本轮无 OOM；qemu 进程稳定。

---

## 7. 恢复点 / 下一步

1. P0-B：用修复版 APK 执行 --fresh 真实新档跑次（≤180min 墙钟、默认设置、独立采样），
   记录完整里程碑（首无限/首永恒/首现实/RU/Teresa/IU15/Lai tier8/IU25/Pelle/Armageddon/Break/AM e1000/isGameEnd）。
2. P0-C：AGP R8 OFF 先验收（隔离 AVD），再 R8 ON；复用 R109 的 R8 候选产物减少重复构建。
3. P1：PR #43 / #31 安全整合与 CI 核验。
4. 正式交付：Candidate → Verify → Release → 四渠道同一 SHA-256。

---

## 8. P0-B 进行中（15:51:49 启动）

- APK：build/gradle-stage/反物质维度.apk（SHA-256 2054c083601bd15fe26a3232185e0d5ac28c5f70afd3ce1e9f619d22bc18e555）
- 方式：scripts/tests/r109/endgame_loop.py --fresh --seconds 11400 --sample 15
  （pm clear 真新档、默认设置、真实墙钟计时、只读采样 player.json + logcat）
- 目录：android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m7-fresh-180/
- 启动后手动点了一次加载页「开始游戏」（未写任何存档字段）
- 早期采样：t=45s AM=e89；t=180s AM=e136（realities=0、break=false），游戏在正常推进
- 门禁：真实墙钟 <= 10800s 且原版 isGameEnd=true 才算 PASS；否则记录精确墙钟/最后阶段/瓶颈

## 9. Web / Pages 与 PR 状态复核（本轮只读）

- oreki.net /deployment.json：web_sha=8914ea5b842aad34a36116b5947b3b03f6df6955、
  web_ci_run_id=43551150141 —— 与 R109-01 交接一致，线上为已验证版本；本轮未动 Web 代码、未重新部署。
- Android PR #43（r109-01/ci-integration，head 2f8d8f10）：Draft、MERGEABLE、
  4 个检查全部 SUCCESS（run 43557989232 / 43557989250）。
- Android PR #31（r107-01/agp-runtime，head 已更新为本轮 c6526cf2）：Draft、CONFLICTING。
- PR #35/#30/#15：Draft。
- 结论：P1 的合并/整合需要独立工作树与 PR 权限内操作，本轮尚未开始；未关闭 Draft 保护、未跳过任何检查。

## 10. P1 进展（16:0x）

- 在 _wt_r109_ci 工作树（PR #43 分支 r109-01/ci-integration，原 head 2f8d8f10，工作树干净）上
  合并 origin/r107-01/agp-runtime（c6526cf2）：把 R109-01 六项真机修复 + R110-01 Pelle 末日倍率修复
  带进 PR #43 基线。
- 冲突 2 个 Kotlin 文件，已按「保留双方语义」手工解决：
  - OrekiPelle.kt staticCall：采用 staticMethodOf（R109-01 ABI 修复），变量名沿用 PR #43 的语义命名 clazz/method；
  - OrekiLaitela.kt imaginaryMachines：采用 getter h()D + declared-field 回退（R109-01 private 字段修复），
    变量名沿用语义命名 clazz/fieldRef；
  - build_mod.py 自动合并，含 4.1c 与「apply 注入点恰好 2 处」自检；py_compile 通过。
- 合并提交 791be582 已 push 到 origin/r109-01/ci-integration（PR #43 Draft 保持 Draft，未关闭保护）。
- CI 待触发/观察中；未合并到 main、未跳过任何检查、未改 Ruleset。

## 11. P1 结果：PR #43 已按保护规则合并到 main（2026-11-14 16:08）

- 合并前 head：e72fa87d（在 791be582 合并基础上修复 CI 编译/命名问题）
- 合并后 main：**89dd3cb6**（merge commit，主题含 R110-01 P0-A）
- CI：4 项全部 PASS
  - 源码规范与回归检查（含新增 Kotlin 命名零新增违规，run 43574026359）
  - AGP 9.5.1 Kotlin DEX parity（run 43574026359）
  - Source checks (no proprietary APK baseline)（必需检查，run 43574026359）
  - R8 优化前后 Release 对照（不发布，run 43574026369）
- 修复的真实问题（合并后 CI 首轮失败 → 修复）：
  1. 表达式体函数内 return（Kotlin 2.x 禁止）：GameApi.requestDimensionBoost/requestGalaxy、
     OrekiLaitela.imaginaryMachines/exitRun 改为块体；
  2. 新增命名违规：iu25Cost 的 m/e → mantissaNumber/exponentNumber、exitRun 的 m → exitMethod、
     ds6 → ds6Bought；命名增量检查 PASS（current 11 < old 63，零新增）。
- 保护规则遵守：main-protection ruleset 未修改；必需检查为 Source checks；未强推、未改历史、
  未删除旧技术分支；PR #31 保持 Draft 与历史证据。
- 发布门禁未触发：Candidate/Verify/Release 仍 fail-closed，本轮未发布任何 APK。

### P1 补充：main 合并后 CI

- main head 89dd3cb6 的 Android 源码持续集成 run 43574406523：**SUCCESS**（2026-11-14T08:08:55Z）。
- 旧 main 068e93e9 的 run 43554126961 仍为历史成功记录，未改写。

## 12. P0-B 第一次跑次（m7）：Teresa hold 自锁 FAIL —— 已定位并修复

- 跑次：15:51:49 启动 --fresh 真实新档（APK 2054c083…，默认设置）。
- 真实进度（PASS 的部分）：
  - 首次永恒 ~3.75 min（et=1、EP=2.1e8）；
  - 首次现实 ~9.75 min（realities=1，16:01:13，由 180s hold timeout 放行）；
  - EC1..EC12 全部 5/5（16:11 左右）、ds6 于 ~20.5 min 买入、IM 4.7e10（>IU15 成本）。
- FAIL 点（真实自锁）：16:01 以后 realities 卡在 1 长达 15 分钟以上；
  OREKI_REALITY_DIAG 持续 teresaHolding=true，OREKI_TERESA_HOLD 每 4s 打印
  pouredAmount=149.0（远未 1e24），而存档 reality.upgradeBits=0、realityMachines=0。
  ⇒ 「压现实 → 没有 RM → 浇不动 → 继续压现实」死锁；hold timeout 180s 只在 16:01:13 出现一次。
  日志：reports/R110-01/avd-evidence/m7-fresh-180/logcat.txt。
- 修复（最小、Kotlin 业务 + Smali 只转发）：
  - 新增 Kotlin OrekiTeresaGate.check(rawHolding)：独立复核 hold——
    ① 一次性 RU 必须 20/20；② realityMachines>0；③ 每次 hold 最长 180s 墙钟，
    超时强制放行并冷却 60s；任何异常一律放行（fail-open，避免冻结游戏）。
  - OrekiReality.smali 在 isHolding() 结果后调用该闸门（只读，不写存档字段）。
- 处置：m7 判定 FAIL（180 分钟门禁未通过），停止该跑次；用修复版 APK 从 pm clear 新档重跑 m8。

### m8 跑次（修复版）

- APK：build/gradle-stage/反物质维度.apk，84,695,211 bytes，
  SHA-256 336acf72d2320b7977b5f7a848d28d559f791fac174a872eee7c3e689b6d9a01，签名证书 95960bce…3197。
- 启动：16:23:10（--fresh，pm clear 后全新存档；15s 后手动点了一次加载页「开始游戏」）。
- 目录：android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m8-fresh-180/
- 门禁：真实墙钟 <= 10800s 且原版 isGameEnd=true。

## 13. 目录整理（用户 R110-01 补充指令，2026-11-14 16:24–16:45）

### 13.1 整理前根目录（节选）

- 21 个 _wt_* 开发工作树（约 13 GB）散落在根目录：_wt_android_actions/ci/mainfix/r8/r8_avd_evidence/r8_followup/r8_fullgame/zh、_wt_r109_build/ci/endgame/web、_wt_r110_fix、_wt_web_actions/ci/zh、_wt_pages_ci/actions/smoke/zh（其中 _wt_pages_ci 是 Pages 仓库主检出）。
- 其它：android/、web/、frame-observer/、build/（75M）、test-results/、work/、environment/、shared/、docs/、tasks/、reports/（1.6G）、handoff/（65M）、archive/、skills/（6.3M）、.agents/（7.7M）、.codex-attachments/、.workbuddy/、.tmp/、package.json、skills-lock.json、AGENTS.md、FACTS.md、README.md、RULES_INDEX.md、PROJECT_PAUSED.md、WEB_ANDROID_DIFFERENCES.md。
- 根目录**没有** .git（确认不是已有仓库；未运行 git init 于错误位置，见 13.6）。

### 13.2 整理后根目录

- 正式工程：android/、web/、frame-observer/；
- worktrees/：android/（12 个）、web/（5 个）、pages/（repo + 3 个）；
- 规则/事实/文档/任务/报告/交接：AGENTS.md、FACTS.md、README.md、RULES_INDEX.md、PROJECT_PAUSED.md、WEB_ANDROID_DIFFERENCES.md、docs/、tasks/、reports/、handoff/、archive/；
- 工具与既有产物：scripts/、shared/、environment/、work/、build/、test-results/、skills/、skills-lock.json、package.json、.agents/、.codex-attachments/、.workbuddy/、.tmp/；
- 根目录已无 _wt_*。

### 13.3 Git Worktree 迁移清单与路径映射

- 完整表见 docs/WORKTREE_MAPPING.md（旧路径→新路径、仓库、分支、HEAD、迁移前脏文件数）。
- Android：12 个全部用 git worktree move 迁入 worktrees/android/（actions、ci、mainfix、r8、r8-avd-evidence、r8-followup、r8-fullgame、zh、r109-build、r109-ci、r109-endgame、r110-fix）。
- Web：4 个 git worktree move 迁入 worktrees/web/（actions、ci、zh、r109-web）；web/_wt_deploy 一并迁为 worktrees/web/deploy。
- Pages：3 个 worktree move 迁入 worktrees/pages/（actions、smoke、zh），主检出 _wt_pages_ci 整体 mv 为 worktrees/pages/repo，并用 git worktree repair 修复双向 gitdir 链接。
- 未移动：4 个历史 prunable 登记（Windows 旧路径 C:/Users/Oreki/...，Android 2 个、Web 2 个）保留，不执行 prune。

### 13.4 未提交工作与未跟踪文件保护

- worktrees/android/r8-fullgame：3 个脏文件（agp/app/build.gradle.kts、OrekiIu15Sprint.kt、未跟踪 proguard-rules.pro）已随目录迁移保留。
- worktrees/android/r110-fix：1 个脏文件（reports/r50 二进制换行产物）保留。
- worktrees/web/zh：1 个未跟踪目录（scripts/tests/__pycache__）保留。
- 迁移前逐项记录 branch/HEAD/dirty；迁移后逐项复核一致；未执行 reset/clean/prune。

### 13.5 保留/未迁移内容及依据

- .agents/、.codex-attachments/、.workbuddy/、.tmp/、skills/：Harness/Codex/工具数据与技能目录，路径敏感，保持原位（用户：避免无意义重命名与路径迁移）。
- build/、test-results/、work/、environment/、shared/：按用户补充指令复用现有目录，不强制新建 artifacts/。
- docs/、tasks/、reports/、handoff/、archive/：保留原结构与历史路径；历史报告中的旧路径不改写，以映射表为准。
- 正在使用的共享 AVD（emulator-5554）与 m8 fresh 跑次采样器位于 android 正式工程目录内，迁移期间未中断。

### 13.6 根目录轻量项目管理仓库（评估结果）

- 确认根目录原本没有 .git；在此基础上建立**本地**轻量仓库（不包含嵌套仓库/大型证据/缓存）。
- 提交：84b4a84；167 个文本文件，36,145 行新增，约 2.6 MB；无二进制、无 apk/jks/日志、无密钥扫描命中；reports/handoff 只收 .md；android/、web/、frame-observer/、worktrees/ 由严格 .gitignore 排除，不转 submodule、不合并历史。
- 远端仓库**未创建**：需受控授权与 GitHub 管理方（ChatGPT）决策；本轮未自动创建、未上传。

### 13.7 受影响路径与验证结果

- git worktree list：Android 12 现存 + 2 prunable；Web 5 现存 + 2 prunable；Pages 1 主检出 + 3 worktree，全部指向新路径。
- 每个迁移 worktree 的 HEAD/分支/脏文件与迁移前一致（PASS）。
- 根目录无 _wt_*（PASS）；android/web/frame-observer/pages 主仓库可正常访问（PASS）。
- m8 AVD 跑次与采样器未中断（PASS）。
- 当前生效的配置/脚本/CI 未引用 _wt_* 路径；仅 docs/FACTS.md 历史记录与 DSH 历史会话包含旧路径（按规则不改写）。

### 13.8 规则固化与 Git 变更

- 根 AGENTS.md 新增第 12 节（目录与 Worktree 治理）；本地 PM 仓库随首次提交入库。
- Android AGENTS.md：PR #47（r110-01/docs-governance）新增第 12 节；Web AGENTS.md：Web PR #28（r110-01/docs-governance）新增第 12 节；均走既有 CI。
- 未改任何游戏代码、构建链、签名、版本号与发布门禁。

### 13.9 剩余 BLOCKED / 待决策

- 根目录 PM 仓库远端创建与推送：BLOCKED（需受控授权；本地仓库已就绪）。
- 4 个 Windows 历史 worktree 登记：保留 prunable，未处理（不影响开发）。

### 13.10 总管理仓库（GitHub，已创建并推送）

- 仓库：https://github.com/OrekiDawson/AD-Oreki-Unified （**Private**，2026-11-14 创建）。
- 首次推送：提交 eedf6a5，19 个文本文件，约 0.91 MB，最大单文件 732 KB（FACTS.md）；无二进制、无 gitlink、无嵌套仓库、无凭据（已扫描）。
- 只维护：AGENTS.md、FACTS.md、README.md、PROJECT_PAUSED.md、RULES_INDEX.md、WEB_ANDROID_DIFFERENCES.md、package.json、skills-lock.json、docs/WORKTREE_MAPPING.md、docs/REPOSITORIES.md、tasks/INDEX.md、handoff/INDEX.md 与最近两次交接、reports/R110-01/R110-01-REPORT.md、scripts/oreki_time.py、shared/spec/*.json。
- 严格 .gitignore（默认忽略、显式允许）：android/、web/、frame-observer/、worktrees/、build/、test-results/、.tmp/、.agents/、.codex-attachments/、.workbuddy/、skills/、二进制/APK/日志/存档/密钥/代理数据与历史大体积证据均不入库。
- 验证：GitHub API 确认 visibility=PRIVATE、19 个 blob、无 apk/jks/keystore/dex/zip/log/png/jar/xapk 文件；本地 git status 干净；Android/Web/frame-observer/Pages 独立仓库与全部 worktree 状态正常；m8 AVD 跑次未中断。
- 未做：未改为 Public、未创建子模块、未复制子仓库源码、未合并历史。

### 13.11 m8 跑次（TeresaGate 修复版）中途结论与第二个真实死锁

- APK：336acf72…（TeresaGate 首版）；16:23:10 启动 --fresh。
- PASS 项：Teresa hold 闸门真实生效（16:32:26 OREKI_TERESA_GATE: release: RU not all bought bits=0/20）；
  首次现实 **9.8 分钟**（t=586s）正常发生；第二次现实 t≈1185s（19.7 分钟）。
- FAIL 项（新根因，已修复待重跑）：
  - 16:42:14 现实重置帧 OrekiIu15Sprint armed，并打印「已关闭 8 层 ID 原版自动购买器 count=8」；
  - 随后 AM 产量归零、amE 卡 1e1、realities 卡 2、et=0、EP=0，冲刺日志持续 10 分钟到超时；
  - 根因：GameApi.dimensionAutobuyers() 是「8 个反物质维度自动器」，关掉它等于停掉 AM 主引擎；
    而 IU15 的 maxID1 是无限维度 1 的购买量，与该自动器无关 ⇒ 旧封锁既无效又自锁。
  - 另观测到 reality 重置后出现教学弹窗（粘滞键/现实机器软上限），已手动点「确定」解除（属正常玩家操作，不写存档）。
  - 附带记录：OREKI_REALITY_DIAG 出现一次 IndexOutOfBoundsException（Index -1 out of bounds for length 5），未影响主流程。
- 修复：PR #48（OrekiIu15Sprint 改为 idBuyGuardOn 拦截无限维度购买；OrekiStageAuto.tryBuyId1 冲刺期返回 false）。
- 处置：m8 判定 **FAIL（不可达 IU15 → Laitela → gameEnd）**；用修复版 APK 从新档重跑 m9。

### 13.12 m9 跑次（TeresaGate BigDouble 修复 + IU15 冲刺修复）

- APK：build/gradle-stage/反物质维度.apk，84,699,307 bytes，
  SHA-256 64235fa5ddc778e5345f3a1da8907860df9a20ab88fd56ed0e61da8648c976de，签名证书 95960bce…3197。
- 构建源：android 主工作树 r107-01/agp-runtime，新增提交（3 个 Kotlin 文件）：OrekiTeresaGate（getMantissa/getExponent 修复）、
  OrekiIu15Sprint（idBuyGuardOn 拦截无限维度购买，不再关反物质维度自动器）、OrekiStageAuto（tryBuyId1 冲刺期守卫）。
- 启动：17:02:43（--fresh，pm clear 后全新存档；15s 后手动点加载页「开始游戏」）。
- 目录：android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m9-fresh-180/
- 门禁：真实墙钟 <= 10800s（截止 20:02:43）且原版 isGameEnd=true。
- 关键观察点：首次现实（约 10 分钟）→ realities=2（约 20 分钟）→ IU15 冲刺应在现实重置帧 armed，
  预期 OREKI_IU15 不再出现「已关闭 8 层 ID 原版自动购买器」，且 amE 应持续增长到 1e8 后真实买入 IU15。

### 13.13 m9 → m10：评审发现第三处调用点，重建后重跑

- m9（APK 64235fa5…，17:02:43 启动）在运行到首次现实前被主动终止：代码评审（chatgpt-codex-connector P1）指出
  `OrekiRealityPacing.onRealityReset() -> onRealityResetHook()` 仍调用 `applyIdAutobuyerLockdown()`，
  会在每次现实重置帧再次关闭反物质维度自动器（与 m8 死锁同一根因），仅替换 tick() 内两处不足以修复。
- 修复：PR #48 追加提交 ec2d0c90，把重置钩子、预封锁、tick 共 3 处调用全部改为 `beginIdBuyBlock()`；
  代码中不再有「关闭反物质维度自动器」的执行路径（仅保留未使用的函数定义与恢复逻辑）。
- 重建 APK：84,699,307 bytes，SHA-256 **562ba58393b3ea3d075c39e85a5681ff6b9408babdf4622a8d47f377db41916b**，
  签名证书 95960bce…3197；构建源提交见 android 主工作树 r107-01/agp-runtime。
- m10：17:09:08 启动 --fresh（pm clear 新档），17:09:2x 手动点「开始游戏」；45s 时 AM=1.73e55、8th 维度 20、无限进度 17.92%（正常）。
- m10 目录：android/AD_Oreki_Edition_Android/reports/R110-01/avd-evidence/m10-fresh-180/；门禁截止 20:09:08。

### 13.14 m10 跑次：IU15 冲刺修复真实生效，但撞上「永恒自动器配置被现实重置复位」死锁（FAIL）

- APK：562ba583…（IU15 钩子修复版）；17:09:08 启动 --fresh。
- PASS 里程碑（真实）：
  - 首次现实 ~10 分钟（17:19:2x）；
  - **IU15 冲刺首次在 fresh 档真实成功**：17:28:16 现实重置钩子 armed 并拦截无限维度购买，
    17:28:43「冲刺成功：IU15 已买入 amE=1e1.40e+09 用时 26s」（OREKI_IU15 日志）；
  - 鹿颈长（Laitela）解锁并完成第 1 次 run（difficultyTier=1，entropy=-1，darkEnergy 101）。
- FAIL 点（真实死锁，已定位）：
  - 17:28:16 现实重置后，原版永恒自动器配置被游戏恢复为默认（存档 mode=2 / xHighest=1 / isActive=false），
    而 17:18:52 bootstrap 曾写入并校验 mode=X_HIGHEST / xHighest=10；
  - 之后 EP 恒 0、eternities 从 0 涨到 5e88、canReality=false、realities 卡 2，
    OrekiRealityPacing 持续 hold=laitela，OREKI_LAITELA 持续 wait entropy<0 ⇒ Laitela 无法进入下一次 run；
  - 与 [R101 P0] 记录的「每帧永恒重置」现象一致：EP 冻结、realities 卡住、isRealityAvailable 永假。
  - 另：现实重置后再次出现原版教学弹窗（粘滞键/现实机器软上限），已手动点「确定」解除；属 UI 干扰，非本次死锁主因。
- 修复（待验证）：GameApi.ensureEternityAutobuyerConfigured(10.0)（不复用一次性 flag），
  由 OrekiStageAuto 每 30s 强制复位 mode=2 / xHighest=10 / isActive=true；修复后重跑 m11。
- 处置：m10 判定 **FAIL（180 分钟门禁未通过）**；m11 从 pm clear 新档重跑。

### 13.15 m11 跑次（永恒自动器守卫版）

- APK：664a8b649199cde8f9faa50c1118813316df6c0915e67bcc69da19360dfdf63d，84,699,307 bytes，证书 95960bce…3197。
- 启动：17:42:16（--fresh，pm clear 新档；t≈22s 手动点「开始游戏」）。目录：avd-evidence/m11-fresh-180/。
- 门禁：真实墙钟 <= 10800s（截止 20:42:16）且原版 isGameEnd=true。
- 新增守卫：OrekiStageAuto 每 30s 调用 GameApi.ensureEternityAutobuyerConfigured(10.0)，
  强制 mode=2 / xHighest=10 / isActive=true；日志前缀 OREKI_ET_GATE guard。

## 14. Git 同步与 CI/CD 协作状态（用户补充指令，2026-11-18:35 执行）

### 14.1 开发起点（origin/main）

| 仓库 | origin/main | 同步前本地 HEAD | 状态 | 同步后 |
| --- | --- | --- | --- | --- |
| Android | 7af89b4f | r107-01/agp-runtime @ fe849a8c（behind 49/ahead 4） | 安全合并保留 4 个本地提交 | 06320361（已推送） |
| Web | 9bf37a8 | feat/r108-01-web-reality-chain @ 416ce94（behind 2） | fast-forward | 9bf37a8 |
| frame-observer | e7ea390 | main @ e7ea390 | 已同步 | e7ea390 |
| GitHub Pages | 8b43bb4 | ci/r108-pages-live-smoke @ c55a3e3（behind 8/ahead 1） | 合并；1 处工作流冲突取 main 版本（see 14.3） | c256b5e（已推送） |

### 14.2 本次修改文件（R110-01 已并入 main 的提交）

- PR #46（已合并 89dd3ad→main）：OrekiTeresaGate.kt、OrekiReality.smali（Teresa hold 闸门）。
- PR #48（已合并 7af89b4f）：OrekiIu15Sprint.kt、OrekiStageAuto.kt（IU15 冲刺拦截无限维度购买）、
  GameApi.kt/OrekiStageAuto.kt（永恒自动器 30s 复位守卫）。
- Android 技术分支 r107-01/agp-runtime：06320361（合并 main，保留本地构建源提交 994cdce5/fe849a8c 等）。

### 14.3 冲突处理

- Pages 仓库 `.github/workflows/deploy-approved-web.yml` 冲突：本地分支为旧英文版（c55a3e3），
  origin/main 为已增强的中文版（含 ed344e2 本分支成果再加移动端验收轮询优化）；
  处理方式：取 main 版本（`git checkout --theirs`），不丢失 main 既有增强，不重写历史；合并提交 c256b5e。
- 其他文件（site-integrity.yml、AGENTS.md）自动合并无冲突。

### 14.4 CI/CD 规则核查

- Android 工作流：ci.yml（PR/推送检查）、candidate-unified、verify-unified、release-gate-unified、
  release-unified、release-validate-unified、pr-review-summary。
  - 发布类全部 `workflow_dispatch` 手动触发，并要求输入精确 candidate run ID / verify run ID /
    APK SHA-256 / 公共提交 SHA；`release-unified` 需输入 PUBLISH-STABLE 且使用受保护 Environment
    `stable-release` / `android-release-review`；
  - 未发现任何 `git push` / `git commit` 回写 main 的步骤（CI 不自动修改业务代码）；
  - `pr-review-summary` 使用 `pull_request_target`，`contents: read`，不检出/运行未受信任 PR 代码。
- Web 工作流：ci.yml（Node/Playwright）、deploy.yml（仅 main + workflow_dispatch + Environment `web-production`，
  校验 APPORVED_SHA == GITHUB_SHA 并复用同 SHA 的 CI run）；未发现回写 main。
- 结论：符合「构建绑定明确 SHA、PR 检查与发布分离、CI 不自动改业务代码、发布防竞争」规则；
  本轮**未执行任何发布**，四渠道发布机制（GitHub Releases / OneDrive / Google Drive / SSH-SFTP）保持原状。

### 14.5 同步状态与未完成项

- Android/Web/Pages 已同步到各自 origin/main（Pages 分支领先 2 个提交等待 PR/合并策略，未强推）。
- 本地工作区保留未跟踪证据（android 178 个未跟踪文件 = AVD 证据目录），未丢弃。
- 下一轮开发前仍按本规则先 fetch/比对 origin/main。

## 15. P0-C：AGP 9.5.1 完整游戏 APK AVD 验收（首轮真实执行，2026-11-14 18:22–18:37）

### 15.1 候选与结果

| 轮次 | APK | SHA-256 | 大小 | 结果 |
| --- | --- | --- | --- | --- |
| A（R8 OFF/J8） | worktrees/android/r109-build/build/r109-r8/ab-j8/r8off/app-release.apk | ac33cc03…5300 | 81,496,059 B | **FAIL** |
| B（R8 ON/J8） | 同目录 r8on/app-release.apk | 1e09669a…879d0 | 75,259,925 B | **FAIL** |

AVD：emulator-5554（API 37），脚本 scripts/tests/r107/avd_gate.py --mode all --execute --allow-clear --allow-root。
证据：worktrees/android/r109-build/reports/R109-01/build-chain/avd/A-r8off-j8/ 与 B-r8on-j8/。

### 15.2 根因（真实崩溃）

- A（R8 OFF）：preflight PASS、install-upgrade PASS、gui-screenshot PASS；new-save/launch/restart-load/save-persist FAIL。
  crash log：`FATAL EXCEPTION: AntimatterGameThread / java.lang.NoSuchFieldError: No field a of type
  Lkotlin/coroutines/EmptyCoroutineContext; at OrekiEcContinuation.<clinit>`（PID 14849）。
  原因：AGP 运行期使用 AGP 内置 Maven kotlin-stdlib（成员名未混淆，EmptyCoroutineContext.INSTANCE），
  而 game JAR 内 payload 类（OrekiEcContinuation/OrekiChallengeAuto，来自旧 staged dex）引用原版混淆成员名 `a`。
- B（R8 ON）：new-save FAIL（fatal_exception=2、process_died=1），crash 为
  `java.lang.ClassCastException: na3 cannot be cast to fn7`（Firebase Background Thread）⇒ R8 ON 另有混淆/类型假设问题，
  与 A 不同源；B 属 R109 的 P1-B，非本轮 P0-C 必需（手册建议 A 为首选）。

### 15.3 修复尝试（进行中）

1. `scripts/build_mod.py` 新增 `OREKI_AGP_BASE=1` 分支：只在构建 AGP 基座时把 payload smali 的 4 处原版混淆
   Kotlin 成员引用改为官方名（EmptyCoroutineContext.INSTANCE、CoroutineSingletons.COROUTINE_SUSPENDED），
   并让 patch_auto_enter_eternity_challenge 的断言在 AGP 基座下接受官方名；普通 smali 构建不受影响。
2. AGP 基座重建 PASS：build/gradle-stage/反物质维度.apk SHA-256 `26cb2328928d0babeef0e7b1620fdc9801af1cb75c24aed3817d43b171836036`。
   work/mod 中 OrekiEcContinuation 已确认使用 INSTANCE / COROUTINE_SUSPENDED。
3. AGP 候选重构建 PASS（新 SHA-256 `8d23fcd48f6bd1856b59b89bd661f5d9c51483eea1ed3c8370a40f2031371975`，81,510,215 B），
   但 AVD 仍复现同一 NoSuchFieldError ⇒ 证明崩溃类来自 game JAR（旧 staged dex 的 payload 类），不是新基座。
4. 下一步（本轮已启动）：用新 staged APK 重建 game JAR（scripts/agp_gamejar2.py --reuse-existing），
   再按 J8 集替换 8 个 dex2jar 类、过滤 android.jar 重名类，重建 AGP 候选并重跑 AVD 门禁。
   未完成前 P0-C 保持 **FAIL/BLOCKED**，不得声明 AGP 完整游戏验收通过。

### 15.4 判据纪律

- 构建 PASS ≠ 运行验收；本阶段仅完成「AGP 原生构建链可产出完整 APK」的构建级证据，运行级 FAIL。
- R8 ON 仍为实验，不作为 Candidate；正式 Release 继续 fail-closed。

### 15.5 修复链进展（P0-C 仍 FAIL，已定位到协程桥接层）

第一轮修复（payload smali 原版 Kotlin 成员名）已在真实产物中生效：
- 用新 staged APK 重建 game JAR（scripts/agp_gamejar2.py，全量 enjarify；`--reuse-existing` 会复用旧
  `modded-enjarify.jar` 导致旧 payload 类混入，已记录为陷阱）；
- game-final.jar（19,417,284 B，15,344 类）中 OrekiEcContinuation 已确认 `EmptyCoroutineContext.INSTANCE`、
  `CoroutineSingletons.COROUTINE_SUSPENDED`；
- 重新组装 J8（8 类 dex2jar 替换，替换 8/8）、过滤 22 个 android.jar 重名类（15,344→15,322），
  AGP R8 OFF 候选 `bd0ed73aab455081d78b185054292d4a568d658489535d9c50a646c5bd5bab87`（81,511,143 B）；
- AVD 重跑：EmptyCoroutineContext 崩溃消失，但出现下一层真实错误：
  `java.lang.NoSuchMethodError: No direct method <init>(Lrj0;Lek0;)V in class
  Lkotlin/coroutines/jvm/internal/ContinuationImpl`（OrekiEcContinuation.<init>）。

根因（第三层，需设计级修复）：payload smali 的协程 continuation 直接继承/调用 AGP 内置 Maven stdlib 的
`kotlin.coroutines.jvm.internal.ContinuationImpl`，但构造参数仍是原版 R8 混淆后的游戏类型 `rj0`(Continuation)/
`ek0`(CoroutineContext)，完成对象是游戏类 `ld0`；AGP 运行期该构造器期望 Maven 的
`kotlin.coroutines.Continuation`/`CoroutineContext`，且游戏类经 shadow 重定位后实现的是 `oreki/shadow` 接口。
⇒ 仅改常量池名字不够，需要把该 continuation 桥接层改为按构建目标编译（Kotlin 侧实现，或 AGP 专用 smali 变体）。

判定：**P0-C FAIL/BLOCKED（运行级）**；证据目录 avd-evidence/P0C-A-r8off-fix、P0C-A-r8off-r110、P0C-A-r8off-r110b。
下一步建议（下一轮）：
1. 把 OrekiEcContinuation 从 smali 改为 Kotlin 实现（按构建目标编译：smali 构建引用原版混淆类型、AGP 构建引用 Maven 类型），
   或为 AGP 生成专用 smali 变体（由 build_mod 依 `OREKI_AGP_BASE` 改写构造器/类型）；
2. 同时核对 OrekiEternityLaunch（SuspendLambda 子类）等其余协程桥接点；
3. 通过后再跑 AVR 门禁 A（R8 OFF），B（R8 ON）另按 P1-B 处理。
不得在修复并真实通过 AVD 前声称 AGP 完整游戏验收通过。

## 16. P0-C R8 OFF AVD 运行验收：PASS（2026-11-14 19:08–19:15）

### 16.1 修复：AGP 基座 payload smali 必须指向 shadow 协程类

- 前序失败链：NoSuchFieldError EmptyCoroutineContext.a → NoSuchMethodError ContinuationImpl.<init>(Lrj0;Lek0;)V。
- 根因确认（game JAR javap 实测）：AGP 完整游戏 JAR 把官方类的 kotlin/** 引用重定位到
  oreki/shadow/kotlin/**（72 个 shadow 类，保留原版混淆成员名）：
  - oreki/shadow/kotlin/coroutines/EmptyCoroutineContext.a（INSTANCE）；
  - oreki/shadow/kotlin/coroutines/jvm/internal/ContinuationImpl 构造器 (rj0, ek0) 与 getContext():ek0。
  payload smali 仍用 Lkotlin/ 前缀 ⇒ 解析到 AGP 内置 Maven stdlib ⇒ 字段/方法名不匹配。
- 修复：build_mod.py 新增最终步骤 patch_agp_payload_shadow_prefix()（仅 OREKI_AGP_BASE=1 时执行，
  排在全部验证/补丁之后，避免破坏既有断言）：把 payload smali 的 Lkotlin/ 改为 Loreki/shadow/kotlin/，
  成员名保持原版（a / <init>(Lrj0;Lek0;)V）。
- 重建链：AGP 基座 98065c64 → game JAR 全量重建（禁止 --reuse-existing，否则复用旧 modded-enjarify）
  → J8 8 类替换 → 过滤 22 平台类 → AGP R8 OFF 候选。

### 16.2 候选与门禁结果（PASS）

- 候选：build/r109-r8/ab-j8-r110/r8off/app-release.apk，81,511,143 B，
  SHA-256 `18716d87aa0127cbff7ea0b9186ad85ce0c4ec0e5eece39243aa204f923c909b`。
- AVD 门禁（emulator-5554 API37，pm clear 新档 + 冷启动 + 重启）：
  - preflight PASS、install-upgrade PASS、new-save PASS（fatal_exception=0）、launch PASS（MainActivity resumed）、
  - restart-load PASS、save-file-persist PASS（player.json 28,066 B 重启后保留）、gui-screenshot PASS；
  - save-import/stage-gate/autobuyer-core 为脚本范围外 NOT RUN（由 Lead 补测）。
- 证据：reports/R110-01/avd-evidence/P0C-A-r8off-shadow2/（含 avd-gate-report.json 与截图/logcat）。
- 功能抽检：启动后 AM 正常增长（UI 2.78e114、每秒 5.11e111、无限进度 37.13%、维度提升 15），
  游戏速度倍率 10000× 生效（OREKI_GATE mult=10000.0），OREKI Kotlin 日志 673 行，无 FATAL/ANR。
- 说明：首次门禁 FAIL 是 logcat crash 缓冲区残留上一候选（18:53）的旧崩溃；清空 logcat 后 PASS。
  该脚本缺陷已记录（建议 avd_gate.py 在安装前清空 crash buffer）。

### 16.3 R8 ON（进行中）

- 首次 R8 ON 构建 FAIL：Missing class com.amazon.privacypass.* / dalvik.system.VMStack / libcore.io.Memory
  （R109 已用精确 -dontwarn 处理，但主工作树 agp/app/proguard-rules.pro 仍是旧 R108 精简版）。
- 已把 r109-build 工作树中经验证的 279 行 keep/dontwarn 规则同步回主工作树，重新构建 R8 ON 进行中。

## 17. CI/CD 自主管理首轮执行（2026-11-14 19:30–19:45）

### 17.1 巡检结果（真实 GitHub 状态）

- Android：最近 8 个 Run 全部 success（最新 main 29d79557 / 3e71bcd0 的「Android 源码持续集成」）；无开放 PR；开放 Issue #52/#25/#17。
- Web：最近 8 个 Run 全部 success（main 947aebf / dd83085）；无开放 PR。
- Pages：最近 6 个 Run 全部 success（含「Pages 正式部署与线上验证」6b6e67cf）；main 8b43bb4。
- frame-observer：main e7ea390，本次未涉及构建/测试变化，未操作。
- 结论：本轮无可修复的 CI 失败流水线；不重复触发无必要构建。

### 17.2 规则登记（避免重复）

- 检查发现各仓 main 已由 #53/#55、Web dd83085 等提交落地「Lead 自主管理 CI/CD 与故障自愈」规则：
  Android AGENTS §15 + DELIVERY_RULES §10；Web AGENTS §14 + DELIVERY_RULES §7；Pages AGENTS §7。
- 因此本轮不再重复登记：我创建的 Android #54、Web #32、Pages #12 因与 main 等价规则冲突，已按「不重复登记、不制造规则分叉」原则关闭（保留真实记录与说明）。

### 17.3 本轮 CI/CD 实际产出

- Android PR #56「构建迁移 C1：教程资产校验迁入 Gradle Kotlin DSL」（Issue #52 第一个闭包），源码 4 文件：
  `agp/app/build.gradle.kts`（verifyTutorialAsset + assets 源 + preBuild 依赖）、`scripts/build_mod.py`（AGP 基座跳过教程生成）、
  `build.gradle`（AGP 基座中间 APK 校验放宽）、`docs/BUILDMOD_RETIREMENT_LEDGER.md`（退役台账）。
- 本地真实验证：AGP 基座构建 PASS、AGP R8 OFF 候选构建 PASS、APK 内教程资产与提交版本 SHA-256 一致、
  候选 APK SHA-256 与既有 AVD PASS 候选 18716d87… 一致（确定性构建）。
- Issue 更新：#25（AGP R8 OFF AVD PASS + R8 ON retrace）、#52（C1 进展 + 台账）、#17（CI/CD 巡检状态）。

### 17.4 待办

- PR #56 Required Checks + 合并（进行中）。
- C2：changelog 生成迁移；C4：verify_* 迁 CI 独立任务；C5：dead/disabled 函数删除。
- R8 ON 转换语义阻塞（Issue #25）：需 Kotlin 关键闭包重建/字节码变换器，保持 opt-in，不作 Candidate。
- Candidate/Verify/Release 继续 fail-closed；四渠道未发布（无合格发布条件）。

### 17.5 C1 合并结果（2026-11-14 19:56）

- PR #56 已合并到 Android main：`7975a6c4`（合并提交；功能提交 719e2cf1）。
- 合并前 Required Checks 全绿（Source checks / 源码规范 / AGP Kotlin DEX parity / R8 对照 / 规模提示），
  Codex 评审 3 条 P2 全部按修复处理并 resolve：
  ① 旧 work/mod 自带教程资产导致 AGP 资源双来源 → `prepareFullGameAssets` 去重暂存；
  ② Copy 不清理增量残留 → 改用 Sync；
  ③ UTF-8 校验静默替换 → CharsetDecoder REPORT 严格解码。
- 合并后本地验证（每次修复后）：AGP R8 OFF 构建 PASS，APK SHA-256 恒为 `18716d87…`（与 AVD 门禁 PASS 候选一致）。
- 合并后 main CI（7975a6c4）运行中，结果以 GitHub Actions 为准。

## 18. P0-B 真实新档 180 分钟跑次 m12（AGP R8 OFF 候选，进行中）

- 开始：2026-11-14 19:59:31（北京时间），AVD emulator-5554（API 37）。
- APK：AGP R8 OFF 完整游戏候选 18716d87…（81,511,143 B），pm clear 全新存档，默认设置，无注入。
- 采样：scripts/tests/r109/endgame_loop.py --seconds 11400 --sample 15 --fresh；
  证据目录 reports/R110-01/avd-evidence/m12-agp-fresh-180/。
- 早期里程碑（真实采样）：
  - t=45s AM e83；t=105s AM e195；t=405s et=3、EP=1.4e41、maxEPexp=41；
  - EC 自动化正常（EC4 settle/respec 5/5、EC 购买推进），canReality=false（bootstrap 期预期）。
- 说明：本跑次首次使用「AGP 原生完整游戏构建产物」执行新档计时，与旧链 smali APK 的 m11 证据可对照。
- 当前结论：**进行中（NOT RUN 完成）**；以真实采样与最终 isGameEnd 为准，不得提前判定 PASS。

## 19. P0-B 结果：AGP R8 OFF 全新建档 114 分钟真实通关（2026-11-14）

### 19.1 结论

- 跑次：m12（reports/R110-01/avd-evidence/m12-agp-fresh-180）。
- 环境：emulator-5554（API 37），pm clear 全新建档，默认设置，无注入存档，无假时间。
- APK：AGP 9.5.1 完整游戏 R8 OFF 候选 `18716d87aa0127cbff7ea0b9186ad85ce0c4ec0e5eece39243aa204f923c909b`（81,511,143 B）。
- 墙钟：19:59:31 启动 → 21:53:50 观测到 `isGameEnd=true`（前次采样 21:53:35 为 false），
  实际约 **6840–6855 秒（114.0–114.3 分钟）**，满足 ≤10800 秒。
- 通关判据：`player-gameend.json` 中 `isGameEnd=true`、`celestials.pelle.doomed=true`；
  游戏内出现原版通关 UI（截图 90-gameend.png）；未写任何 Player 字段、未伪造结算。
- 稳定性：全量 logcat 102,142 行中 FATAL/ANR = 0；存档持续正常保存。

### 19.2 关键里程碑（真实证据）

| 里程碑 | 时间 | 证据 |
|---|---|---|
| 新档启动 | 19:59:31 | pm clear + 启动 |
| 首次 Reality | ~20:08 | player-040（realities 0→1） |
| IU15 购入 | ~20:20 | player-082（imaginaryUpgradeBits 0→16） |
| Reality 连续重置至 9 次 | 20:08–21:38 | player 采样 40→398，约 11 分钟/次 |
| Lai'tela tier 0→8 | ~21:27–21:49 | OREKI_LAITELA tier=8 日志 |
| IU25 原版购买 | 21:49:27.844 | `IU25 purchase ok im=2.57e20 tier=8 glyphs=0` |
| Pelle Doom（原版 initializeRun） | 21:49:28.021 | OREKI_PELLE doom ok=true |
| 原版 gameEnd | 21:53:35–21:53:50 | isGameEnd=true + 通关 UI |

### 19.3 数据异常观察（P1，未阻塞本次判据）

- 中期 `eternities` ~1e88、`EP` 指数 ~6.6e10、`records.totalAntimatter` 指数达到 9.007e15（≈2^53 双精度上限）。
- 通关由原版 GameEnd 公式对真实 Player 状态判定（未写字段/未伪造）；但数值达到浮点上限量级，
  说明 10000× 速度下存在指数膨胀现象，正式发布前需作为 P1 数据完整性/数值合理性项复核。

### 19.4 状态

- P0-B（默认新档 ≤180 分钟真实通关）：**PASS（114 分钟，原版 isGameEnd=true）**，附 §19.3 数值复核项。
- 证据：RESULT.md / player-gameend.json / 90-gameend.png / 99-full-logcat-gameend.txt / 全量 466 个采样。

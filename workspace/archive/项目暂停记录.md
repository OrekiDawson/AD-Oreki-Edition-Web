# PROJECT PAUSED — AD-Oreki-Unified

- 暂停日期：2026-11-12（Asia/Hong_Kong）13:42（DeepSeek 高峰前收尾，14:00–18:00 停止 DeepSeek 开发）
- 项目状态：R102 进行中；P0-01 插件 PR 已提交（#4）；P0-03 原档死锁修复+原版同档对照完成；P0-02（官方新档对照未做）/P0-04/P1 未完成
- 当前轮次：R102（R101 已结案，历史记录不改写）
- 已发布稳定版：f388dc5087acaa674ecf782e0123e33b7e9d9ec6693e019f9bfa6acd899c60c9（R101，四渠道已交付）
- R102 候选（P0-03，未发布）：a5eda89605026785acabc76309966f23a46c4309cc9a1b64189f9f232850a409（84,596,907 B，verifyRelease 15/15、verifyPatchContract 17/17）
- R102-P0-01：dsh-feng-gu PR #4（https://github.com/KeqingMoe/dsh-feng-gu/pull/4），commit e8e8bde，OPEN / MERGEABLE / 未合并；
  fetch/build/smoke 19/19；本地以 tarball 安装（~/.dsh/plugin-sources/dsh-feng-gu-0.1.0.tgz），服务 bundle rev 9a3bb34a47c6；
  运行实例 HMR is disposed，需刷新页面或重启 DSH web 才能让已打开的页面加载插件（服务端 HTML 已含该 bundle）。
- R102-P0-03：原档（bad5fe5d…f8179c 副本）修复后 5 分钟内 canEternity=true，手动永恒 bigE 2→3、et 13→14、EP 62.2→2729.2，冷启动保持；
  官方 3.21 同档 100 秒：maxAM 冻结 e34124、maxIP 1.011e205→2.37e205、bc 32→532、未达 canEternity（真实速度下正常）。
- R102-P0-02：MOD 新档连续运行 314 秒：infinities 110、bc 99、IP e4373、maxIP e4373、maxAM e90388、brake=true、bigE=0；
  官方新档对照尚未完成（NOT RUN）。
- R102-P0-04：未开始（GUI/自动购买器/挑战/性能对照，NOT RUN）。
- P1：Web ACTIVE；原生 Playwright 已落地并实测 PASS（Web AGENTS a5823f4、FACTS 7b69ac2；Playwright 1.65.0 + Chromium 158.0.8127.18 临时装于 /tmp/pwtest，未入仓依赖；
  Pixel 7 移动上下文 412x839/touch，真实点击「买到 10 个」触发大坍缩，Console/pageerror/截图/Trace 均可用）；oreki.net 未部署；180 分钟通关未开始（NOT RUN）。
- 四仓 HEAD（13:42）：Android 93500d28、Web 7b69ac2、frame-observer e68e7a7、Pages 7b45c8f；均与 origin/main 同步（Web 有未跟踪 build/ 与 FACTS.diverged.bak，保留）。
- Goal 状态：按用户 R102 补充规则，已于 13:42 通过 Harness update_goal 设为 complete（表示本次执行周期安全收口，不代表 R102 全部完成、未伪造任何任务状态）。
- 工作区说明：本文件为统一工作区恢复入口；Android/Web/插件各自细节以各仓库文档为准。
- 恢复点：18:00 CST 后读取本文件与 FACTS；先验证插件页面刷新/重启后的显示，再继续 P0-02（官方新档对照）、P0-04、Web Playwright 真实浏览器验收/oreki.net 部署与 180 分钟通关；Web 与 Android 继续并行。
- [13:50–14:00 紧急窗口] 2026-11-12 13:52–13:53：以原生 Playwright 打开本机 DSH Web GUI 完成 R102-P0-01 本地验收——徽章「梁文谷」（13:52 低谷，正确），点击详情：低谷时段 / 北京时间 13:52:49 / 距切换 00:07:11（准确指向 14:00）/ 假期日历已收录 2027；pageerror 0。此前插件不可见确认为旧页面缓存（HMR disposed），非代码 Bug，未改代码；smoke 19/19 PASS；上游 PR #4 OPEN/MERGEABLE head e8e8bde 未变。14:00 实时切换观测因硬截止未执行（NOT RUN）。证据：Web 仓 reports/R102-p0-01/ 与 docs/FACTS.md（commit 296c617）。

## R105 第一执行周期收口（2026-11-13 13:45 +08:00，DeepSeek 峰前）

- Goal：R105 round 1，14:00 前 complete/disarmed（峰谷门禁）。
- Android main：`d65de195`（IP 兑换尺度修复：第二永恒真实达成 1307.2 s，bigE 1→2），Source CI 43369803260 success。
- EP 尺度候选：分支 `r105-ep-scale`（PR #15，OPEN/MERGEABLE，源码检查 SUCCESS）；组合候选首次现实跑次未达现实。
- Web main：`1d1f7ae`（R105-02 证据/FACTS），Web CI 43369990316 success；首次现实前 interval 振荡已记录。
- 稳定版：Android 保持 R103 `3d924271…97de6`（GitHub Latest 未变）；本轮无新稳定版发布。
- 复跑现场：`reports/R105/R105-FINAL-REPORT.md`、`NEXT-ROUND.md`、`timing-records.json`；
  证据目录 `reports/R105/android-second-eternity/`、`android-first-reality/`、`web-run1/`。
- 恢复点：18:00 后执行 `git pull --ff-only` 两仓，按 NEXT-ROUND 第 3 节继续（Android 现实链/终局自动化、Web 首现实前振荡修复）。
  BLOCKED（人工）：OneDrive rclone 401、Pages `web-production`+token、rulesets。

## R106-01 阶段三执行记录（2026-11-13 20:50 +08，周五谷时）

- 目标：R106-01 AGP 9.5.1 阶段三，AGP 接管正式 Android APK 构建（Issue #25，PR #30）。
- 结论：**BLOCKED（证据齐全，未伪造）**。Manifest/资源（资源 ID 与官方 3.21 同名不同 ID=0）/assets/4 ABI native/原证书签名已由 AGP 真实接管，`:app:assembleRelease` BUILD SUCCESSFUL；但 APK 缺游戏 DEX（AGP 无 DEX 输入/追加 API，`.dex` 依赖被静默忽略；MOD 依赖 22 个原版 smali 补丁 + 33 个 MOD smali 包装类，游戏 DEX 只能 smali 汇编生成），AVD 冷启动 `ClassNotFoundException: kajfosz.antimatterdimensions.App`。
- 产物：APK SHA-256 `87f5454e9234563ff92f1e05af35194be78a9d2a48c1077ec56a363f9055831b`、66,093,389 B、原证书 `95960bce…3197`；未二次重包、未生成 provenance、未发布 Candidate，R103 `android-update-3.21.0-3d924271` Latest 未变。
- 分支/PR：android `r106/agp-phase3-fullgame`，PR #30（OPEN/MERGEABLE，head `251a41af`）；CI run `43428789895`（代码提交）与 `43429142588`（证据提交）均 **success**（Source checks + AGP Kotlin DEX parity）。
- 证据：`android/AD_Oreki_Edition_Android/reports/R106/R106-01-AGP-PHASE3.md`、`docs/agp-acceptance/phase3-evidence.json`、`reports/R106-01/`。
- AVD：emulator-5554 已恢复 R105-04 候选 `380dfbfb…`，0 FATAL。
- 恢复点：本轮收口，不启动 R106-02；后续需用户授权评估「22 个 smali 补丁点等价迁为 AGP 可编译形态」。
## R107-01 阶段交接（2026-11-14 00:20 +08，周六凌晨）

- 轮次：R107-01（进行中，未收口；不启动 R107-02）。Android 分支 r107-01/agp-runtime（HEAD 65563a2a，技术 PR #31 Draft/BLOCKED）；
  规则 PR #32（3fde018f）与 Web 规则 PR #13（0eed710c）已合并。
- **AGP 原生游戏代码路线经混合转换器跑通**：fresh 存档 Tick/存档/门禁 PASS；进度档读档+离线结算 PASS；batch1 3 个 Smali 钩子已 Kotlin 化集成。
  证据 reports/R107-01/lead-evidence/{native-mixed,native-mixed-b1}、reports/R107-01/R107-01-REPORT.md。
- 候选（本地、未发布）：混合打包 c25c68dc…（AGP 打包+过渡游戏 DEX）；AGP 原生混合转换器 native-mixed-b1 6da6ade3…（过渡转换，33.6% JVMS 不可校验）。
- **发布 BLOCKED**：CI 仍为旧链、无 AGP 原生链路；R103 android-update-3.21.0-3d924271 Latest 未变；本轮未发布任何 APK。
- 未完成：混合转换器扩大验证、CI 原生链路/provenance schema2、A1 自动购买器 GUI 回归、180 分钟通关、剩余 7 个钩子候选。
- 恢复：读 handoff/R107-01-交接-2026-11-14.md、AGENTS.md §9/§11、docs/DELIVERY_RULES.md §6、docs/FACTS.md R107-01 节。
- AVD：emulator-5554 已 force-stop 游戏与应用；实验前 /data/data 备份在 /home/oreki/private-staging/r107-avd-backup/。

- 规则一致性跟修：Android PR #34（merge c4742e0b）、Web PR #15（merge ca63d915）已合并；残留「不自动追新/7 条条件」表述已清理。
- 注意：工作区根 AGENTS.md/README.md 非 Git 仓库仅落盘；Web 本地 main 有一枚内容已并入远端的重复提交 c6461fa（未强推，历史未改写）。

- R107-01 进展（2026-11-14 03:45）：规则 PR 全部合并（Android #32/#34、Web #13/#15/#16/#17）；
  永恒层自动化 P1 修复 AVD 对照 PASS（TT 0→11500、研究 0→9）；接管自动永恒模式 P0 修复已提交（e9706038，验证中）；
  修复后 30min 跑次 26 次永恒（未达现实）；AGP 原生 J8 冒烟 PASS（dd7ba1d5），r2/r4/r5/J8+fix 因协程 ABI 启动崩溃不可用；
  发布仍 BLOCKED（30min 未到现实、180min 未验证、CI 无原生链路）。详见 handoff/R107-01-交接-2026-11-14.md §6。
- R107-01（2026-11-14 04:15）：Web P0 修复已合并（PR #18 / 2527004a：EP e4000 墙，r20@731s、r50@1055s、49/49）；
  Android P1 永恒层解耦 AVD PASS（1d814e8c）+ 自动永恒模式修复（e9706038）；30min 跑次 26–36 次永恒、未达现实（cannot-eternity/maxIP 重建慢）；
  AGP 原生 J8 冒烟 PASS，r2/r4/r5/J8+fix 协程 ABI 崩溃不可用；发布仍 BLOCKED（180min/游戏结束未达、CI 原生链缺私有输入）。
- R107-01（2026-11-14 05:40）：膨胀研究自动购买已实现（含 kotlin.Pair ABI 修复）；EC4+ 诊断显示 123 的 A=false 矛盾（待根因），
  现实链最后缺口=EC11/12；候选 APK 687d48bb（旧链）/dd5935b7（混合，早于最新改动）；发布仍 BLOCKED。详见 handoff §6 后续更新。
- R107-01（2026-11-14 06:25）：EC1-12 全满 + 膨胀研究 1-5 自动购买 AVD 验证 PASS（b91bbfe1/APK 81700317）；
  DS6 现实成就豁免已实现（d7fcac3e/APK e0962c48），AVD 显示豁免生效但 DS6 仍 false，正在分段诊断；首次 reality/180min/发布仍 BLOCKED。

## R107-01 暂停点（2026-11-14 08:20 +08，用户要求暂停）
- Android r107-01/agp-runtime HEAD 091010c0（已推送，工作区干净）；Web main ce0ec9d（PR #20 已合并）。
- 已达成：首次 reality（默认 9.7–16.3min / interval=1 14.6min）、EC1-12 全满、膨胀研究自动购买、DS6 豁免、双端 stagecap；
  主线 B：默认包命名 197/9,712、kajfosz 194 类；收口清单与 CI 原生两方案。
- 未达成：默认设置 180min gameEnd（reality 后链缺失，审计 P0-1..P0-4 已定位）；P0-1/P0-2 已实现静态 PASS 但 AVD NOT RUN（暂停保存）；
  发布 BLOCKED（R103 Latest 未变）。恢复步骤见 handoff/R107-01-交接-2026-11-14.md §7。

### 交接文档（终版）
- handoff/R107-01-交接-2026-11-14-终版.md（权威交接；Android 仓库副本 reports/R107-01/HANDOFF-R107-01-2026-11-14.md，已提交推送）。
- 恢复后按该文档 §8 命令级步骤继续（构建 P0-1+P0-2 → AVD 验证 reality 后链 → 天神链/Pelle → 180min → 混合候选重建/发布门禁）。

## R108-01 执行中（2026-11-14 08:23 起，周六低谷时段）

- 轮次身份：R108-01（用户新授权轮次），承接 R107-01 暂停现场；R107-01 历史不改写。
- Android 技术分支 `r107-01/agp-runtime` 已推送 HEAD `e5b7dc8e`（含 P0 修复批 `81d607d5` + sem/chain 报告提交）；Web main `ce0ec9db` 未变。
- 本轮已修复（代码+构建 PASS，AVD 验收 NO/TODO）：RU 类名（默认包 yw3）、Teresa 浇注开关（vp）、IM 上限 ×300、IU25 成本 5e9、莱特拉熵分母 2e7、AGP Kotlin 编译错误（expression-body return）。
- 新增：`OrekiImCapScale.kt`、`OrekiLaitela.kt`（tier 驱动 + IU25 购买）、`scripts/tests/r108/m1_reality_loop.py`（真机采样）。
- AVD 真实数据：默认设置新档首次 reality 约 565–580 s（9.5 min，两次跑次一致，0 FATAL）；build3 跑次 post-reality RM=5 + 8 次 RU 购买；build4 跑次 RM=0（**不一致，待根因**）。post-reality 连续成长/RU 全满/Teresa/IM/IU15/莱特拉：NOT RUN。
- 报告：`reports/R108-01/R108-01-REPORT.md`（工作区 + Android 仓副本）；证据 `android/AD_Oreki_Edition_Android/reports/R108-01/avd-evidence/`；原始 logcat 在 `~/private-staging/r108-evidence/`。
- 正式发布：NOT RUN（R103 `android-update-3.21.0-3d924271` 仍为 Latest）；CI 仍 BLOCKED（AGP Kotlin DEX / naming delta 基准）。
- 恢复点：安装 `build/gradle-stage/反物质维度.apk`（build6，SHA 3d1efee5…）+ `python3 scripts/tests/r108/m1_reality_loop.py --fresh` 跑 ≥30min；先定位 post-reality RM 不一致，再验 RU 全满 → Teresa 浇注 → IM/IU15 → 莱特拉 tier8 → IU25 → 写 OrekiPelle 驱动。
- R108-01 追加（09:16）：build7 APK SHA 前缀 f87d9590（IM 上限倍率双端统一 3000 + RU 节奏对齐 Web）；安装后启动 40min 默认设置新档跑次，证据目录 android/AD_Oreki_Edition_Android/reports/R108-01/avd-evidence/m2-build7-cap3000/（首现实约 09:25 预期）。Android HEAD b67736fc 已推送。Web 修复后回归（IM cap 3000）在 web 分支 feat/r108-01-web-reality-chain（HEAD b8b35753，已 push）。
- R108-01 追加（09:50）：M1 核心闭环已 AVD 实证（build7 跑次：realities 0→2、RM 触顶 1e1000、可重复 RU 各 170+ 次真实购买、一次性 RU 位图 852947、Teresa pouredAmount=1e24、Effarig 解锁位已置）。发现并修复 P0 死锁：IU15 冲刺因 imaginaryRequirementBits 从不刷新 + 买到条件却静默 return ⇒ ID 购买永久封锁、realities 停在 2；build8（SHA 6cec5720…）已修（imaginaryTryUnlock 周期调原版 R()V + 15s/60s 诊断释放），AVD 验证跑次进行中。Android HEAD ab28e016 已推送。
- R108-01 追加（10:40）：IU15 冲刺经四层修复（imaginaryTryUnlock 刷新需求位 / 买到不动的诊断释放 / 购买期预封锁 / 预封锁同时拦 EC7）；莱特拉 tier 窗口 30s→300s（同 Web 标定）与 tier8 DS6 帧竞态处理已落地。build13（fb6cbfe0）跑次 10:39 启动，报告 reports/R108-01/R108-01-REPORT.md（工作区+Android 仓）。Android HEAD dd94e430 已推送；Web 修复后 run-fixed4 回归中（Web 已 PASS 莱特拉 tier 0→8，IU25/Pelle 验证中）。

## R109-01 执行中（2026-11-14 12:10 起，周六低谷；用户新授权轮次）

- 轮次：R109-01（进行中，未收口；不启动 R109-02）。上轮 R108-01 历史不改写。
- Android 主工作树：`r107-01/agp-runtime` HEAD **a7066b86**（已 push；含 R109-01 终局链修复合并 + 现实调度饥饿修复）。
  - 8da61b67：合并 endgame-code 分支（Pelle 末日驱动全量 + Lai tier8 防护 + IU25 exitRun）。
  - a7066b86：现实自动化提到本拍动作最前（消除 EC/infinityUpgrades 抢占节拍导致的现实饥饿；真机证据 12:16–12:26 realities 10 分钟不涨）。
  - fb5d8b8f：EDP 心跳补 canReal/realResets/hold 诊断。
  - 构建：`./gradlew assembleRelease --offline` 实测 1.5–2.7 分钟；当前 AVD 安装 APK sha256 前缀 2da62b15（安装 12:40）。
- Web：main 8914ea5b 已由受控 Pages 工作流正式部署到 oreki.net（Pages run 43555968675），线上 deployment.json/源码 SHA/移动端 Playwright 验证 PASS；Web deploy.yml 的 PAGES_DEPLOY_TOKEN 路线 BLOCKED（外部凭据）。Web PR #26（仅报告/证据）Draft。
- CI：Android 整合分支 r109-01/ci-integration（head 0102fad9）+ Draft PR #43 MERGEABLE，CI run 43557379104 success；决定暂不合并 main（等 AGP 原生验收）。
- R8：mixed-r3 JAR R8 首错根因=转换 JAR 含 22 个 android.jar 重名平台类；R8-OFF 基线 PASS；过滤+keep 设施就绪，A/B 构建进行中；R8 ON 完整游戏 NOT RUN。
- AVD 跑次（Lead 独占）：m1-iu15-autotrue（12:16–12:26，证明 EC1-11→DS1-6→Lai tier0→1 真实推进 + 发现现实饥饿）；m2-merged-chain（12:40 起 60 min，验证合并构建的 reality 循环 → Lai tier 提升 → IU25 → Pelle → gameEnd）。
- 环境：12:23–12:29 宿主全局 OOM 致 AVD 死亡；已加 /swapfile3 16GB（swap 25GB）、重启 AVD、全队单构建串行约束。
- 未完成：Lai tier8 / IU25 / Pelle / isGameEnd / 默认新档 ≤180min / AGP 原生完整游戏 / R8 ON 运行 / 正式发布（R103 Latest 未变）。
- 证据：`reports/R109-01/`（工作区报告与子 Agent 证据）、`android/AD_Oreki_Edition_Android/reports/R109-01/`。


## R109-01 交接检查点（2026-11-14 15:10 +08）

- 轮次：R109-01 进行中（未收口、未标记完成）。权威状态见 reports/R109-01/R109-01-REPORT.md §8 与 handoff/R109-01-交接-2026-11-14.md。
- Android 分支 r107-01/agp-runtime HEAD **aa3a2efb**（已 push）；AVD 安装 APK `245bcae5…`（含全部 P0-A 修复）。
- 真机终局链已到：Lai tier8 PASS、IU25 真实购买 PASS、Pelle Doom PASS、Doom 生产链 PASS（db=65/gal=5/keep 已买/armageddon×15）、原版 break=true；**反物质 e592→e1000 采样中**（m4-gameend），isGameEnd 尚未成立。
- 本轮修复 6 个真实 P0：Teresa hold 比较反向、现实调度饥饿、IM private 字段恒 0、IU25 压现实窗口、ds6Bought 改名表错类、OrekiPelle.staticCall 致命 ABI。
- 交付：Web Pages 部署 PASS（oreki.net=8914ea5b）；Android CI 修复+PR #43 CI 全绿（Draft/未合并）；R8 ON 完整游戏构建 PASS + A/B 数据；AGP 原生完整游戏运行验收 NOT RUN；180 min 新档 NOT RUN；正式发布 NOT RUN（R103 Latest 未变）。
- AVD：emulator-5554 在线，游戏运行中；采样器 m4-gameend 在跑（/tmp/r109_avd_run.lock）。不要 pm clear 该存档。
- 恢复：watch m4-gameend 等 totAM 指数≥1000 且 end=true → 保存证据；随后按 AVD-ACCEPTANCE.md 做 J8 R8 OFF/ON 验收，再起 fresh 180 min 跑次。

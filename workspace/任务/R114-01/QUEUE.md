# R114-01 任务队列（Lead 维护）

状态：READY / ASSIGNED / RUNNING / WAITING / BLOCKED / REVIEW / DONE / FAILED / CANCELLED

| ID | 优先级 | 类型 | 责任 Agent | 状态 | 输入/依据 | 预期产物 | 文件范围 | 资源 | 依赖 | 验收 | 结果路径 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Q1 | P0 | 180 分钟真新档长跑 | Lead | RUNNING | run 22:04:55 开始，APK f7f900ae | verdict + 里程碑 + C1–C10 | 只读日志 | AVD 独占 | 无 | 同一次新档连续墙钟证据 | reports/R114-01/avd-evidence/fresh-180min-final/ |
| Q2 | P0 | 组合 APK AVD 单变量验证（膨胀+EC ds1-window） | Lead | WAITING | combo3 APK 08dbe416（待终局后安装） | 30 分钟运行 + 日志判定 | AVD 独占 | Q1 结束 | 无 | OREKI_DILATION/OREKI_REALITY_HOLD/EC 完成数/无崩溃 | reports/R114-01/avd-evidence/combo-verify/ |
| Q3 | P1 | candidate run 二次跑（bundle legacy 修正） | ci-r8 | RUNNING | run 43730492485 FAIL 缺 base_decoded smali；新 bundle 8131dfb2 | run 结果 + 下一缺口定位 | release asset/env vars/workflow dispatch | 无 AVD | 无 | candidate run 通过或精确阻塞 | reports/R114-01/agents/ci-r8-candidate-run2.md |
| Q4 | P1 | ds1-window 多 hold 逻辑审查 | android-logic-hunter | RUNNING | PR #107 未验证 | 风险清单 + 证据行号 | 只读分析 | 无 | 无 | 永压/hold 泄漏结论 | reports/R114-01/agents/android-logic-hunter-ds1-review.md |
| Q5 | P2 | 原版 Wiki 翻译 batch16 | wiki-translation | RUNNING | 四级验收口径 | 新批文章 + PR | content/original/** | 无 | 无 | 结构核对 + 真实验证 | reports/R114-01/agents/wiki-translation-batch16.md |
| Q6 | P2 | 发布链路事实入库 | facts-split | RUNNING | bundle 托管/审批/v3/命名策略 | facts 条目 + PR | docs/facts/** | 无 | 无 | 治理检查 PASS | reports/R114-01/agents/facts-split-release-chain.md |
| Q7 | P1 | 合并 #103（膨胀）/ #107（EC ds1-window） | Lead | BLOCKED | AVD 验证未通过 | merge commits | Android 源码 | AVD | Q2 | 真实验证 PASS | PR #103/#107 |
| Q8 | P1 | versionCode bump + 候选构建 + 8 项 acceptance | Lead | BLOCKED | 需 Q7 + 候选 APK | 新 versionCode + acceptance.json | policy/构建/AVD | AVD + 签名环境 | Q7 | 8 项检查 PASS + pin | reports/R114-01/ACCEPTANCE-RUNBOOK.md |
| Q9 | P1 | candidate → verify → release-gate → release（四渠道同 SHA） | Lead | BLOCKED | 需 Q8 | 四渠道发布记录 | 发布资源 | 签名/发布 | Q8 | 同 SHA + 门禁全过 | reports/R114-01/ |
| Q10 | P2 | PR #112（审批脚本修正）合并 | Lead | REVIEW | environment_ids 修正 | merge commit | scripts/ci | 无 | CI | 检查通过 | PR #112 |
## 23:41 队列更新
- Q5 wiki 翻译 batch16：**DONE**（报告已读、PR #37 CI PASS 合并 `ab786f48`，coverage 39/68）。
- 新增 Q11 翻译 batch17：**RUNNING**（wiki-translation 复用第 3 项任务，任务文件 T-wiki-translation-batch17.md）。
- Q3 candidate 二次跑：ci-r8 RUNNING（bundle 8131dfb2 上传中/待重 dispatch）。
- Q4 ds1-window 审查、Q6 facts 入库：RUNNING。
## 23:52 队列更新
- PR #115（candidate 重签 v2+v3 + aapt2 定位修复）已合并 db64a94e（main 新 SHA）。
- Q3 candidate：ci-r8 继续（重 dispatch run，source_sha=db64a94e；审批用 environment_ids[]）。
- Q4 ds1 审查 DONE；Q12（F7-F9 follow-up）待 AVD 验证后决定。
- Q5/Q11 wiki DONE（#37/#38 合并）；Q6 facts DONE（#113 合并）。
## 00:13 队列更新
- PR #116（versionCode 30210001 / modVersion 1.0.1 / ready-for-release + pull_stable_release 从 policy 派生）已合并 e3f881e7。
- Q3b：ci-r8 重 dispatch candidate（source_sha=e3f881e7），目标 versionCode=30210001 + v2/v3（--min-sdk-version 24 口径）+ provenance + 新 verify run。
- Q13：Lead 在 01:04:55 长跑结束后用新 candidate 跑 8 项 AVD acceptance 并入库 pin commit。
- Q14：用同一新 candidate 启动下一轮 180 分钟真新档跑次（发布级证据需同一 APK）。

## 00:23 队列更新
- PR #117（verify_release/verify_patch_contract 的候选期望改从 release-gate-policy 派生，baseline 身份保留审计）已合并 d3ff9197（无未解决评审线程）。
- Q3b 继续：ci-r8 重新 dispatch candidate（source_sha=d3ff9197），目标 versionCode=30210001 + v2/v3 + provenance + verify run。
- 当前 180 分钟跑次已达标（114.4 分钟 credits），继续至 01:04:55 采集稳定性。

## 00:34 新 candidate（versionCode 30210001）端到端 PASS
- candidate_run_id=43735315296 SUCCESS；verification_run_id=43735739171 SUCCESS。
- APK SHA-256 = a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87（81,587,691 B），版本 30210001/3.21.0，v2+v3（--min-sdk-version 24 口径），证书 95960bce…3197。
- 已下载至 reports/R114-01/candidate-43735315296/ad-oreki-candidate/antimatter-dimensions.apk。
- 待 01:04:55 长跑结束后执行 reports/R114-01/post_run_acceptance.sh（avd_gate+v2/v3+截图+存档+崩溃）。

## 00:40 队列更新
- Q15 四渠道 preflight：DONE（读 PASS，写 NOT RUN；第四渠道开发机 checkout 已修正到 policy 30210001）。
- Q16 acceptance 执行：WAITING（等 01:04:55 长跑结束）。
- Q12/Q11 翻译/事实并行中（batch18 / release-facts-2）。

## 00:41 队列更新
- Q11 wiki batch18/#39、batch19/#40：已合并（coverage 50/68 = 73.5%）。
- Q12 facts（release 事实）：#118 已合并（签名口径/versionCode 单一来源/candidate 30210001 现状）。
- Q15 四渠道 preflight：DONE（读 PASS；第四渠道 checkout 已修正）。
- Q16 acceptance：WAITING（等 01:04:55 长跑结束；工具 T-ci-r8-acceptance-json-tool 并行开发中）。

## R114-02 目标调整（2026-11-16 00:43，用户正式指令）
- 长期最高目标改为：Android/Web 双端玩法一致、操作顺畅、自动化智能、保留手动乐趣，并长期保持真实墙钟 ≤180 分钟合法通关；优先级：双端一致性 > 用户体验 > 正确性稳定性（不可牺牲）> 180 分钟回归门槛 > 合格交付。
- 已写入 AGENTS.md §1（唯一权威条目）。
- 三方向并行（复用现有 Agent，未新建）：
  - Q17 正式交付：ci-r8（T-ci-r8-release-chain-2.md，含 completion 自引用修复 + Web 证据规范）。
  - Q18 双端一致性 + Web 发布级跑次：web-parity（T-web-parity-consistency-and-web-run.md）。
  - Q19 用户体验审计：android-ui-hunter（T-android-ui-hunter-ux-audit.md）。
- 发布链不变：30210001 candidate（a12b5cd6）→ 8 项 AVD acceptance → 同一 APK 发布级 180 分钟 → release-gate → 四渠道。

## 00:53 R114-02 决策与队列
- Web parity 预警：candidate 旧 web_ref=1bf34c37 会导致 Web 180 分钟 game_end=false，不能用于发布门禁。决策 A：升 web_ref → Web main fffd66fb4569068c52dc2f9ac60624c83c6cc1d1（OREKI_WEB_REF 已改），重 dispatch candidate run 43737843028。
- Q19 UX 审计：DONE（报告 android-ui-hunter-ux-audit.md；P0=0/P1=6/P2=12，含 Issue #104 可落地 smali 补丁建议）→ 记入 Q20 UX 修复 backlog，发布链优先。
- Q21 Web 发布级 180 分钟跑次：等新 candidate web_ref 确认后由 web-parity 执行（fffd66f）。

## R114-02 三条架构专职工作流（已派发，文件交接）
- agp-native ← tasks/R114-02/R114-02-AGP.md（AGP 原生完整游戏/Source Sets，Issue #25/#61）
- r8-on ← tasks/R114-02/R114-02-R8.md（R8 ON 类型语义/Keep/运行验收）
- buildmod-retirement ← tasks/R114-02/R114-02-BUILDMOD.md（build_mod.py 彻底退役，Issue #52）
- 文件所有权与依赖见 docs/AGENT-DISPATCH.md §13；三者不占正式 AVD、不抢发布、不并发改 Gradle 主构建文件。
- 团队现 12 个 teammate（软上限 12），不再新建；后续新需求优先复用。

## 01:15 验收与发布级跑次
- AVD acceptance 证据已打包并提交分支 r114-02/acceptance-evidence（commit d0cb3789，PR 待合并）：8 项 required_checks 全 PASS（avd_gate 6 项 + Lead 手工 save-import/stage-gate±/autobuyer-core）。
- 发布级 180 分钟跑次已在 **candidate a12b5cd6**（30210001）上启动：ad-r114-run-candidate.service，01:10:42 开始，预计 04:10:42 结束；监听作业已挂。
- Web 发布级 180 分钟跑次：web-parity 执行中（web_ref=fffd66fb）。
- acceptance.json 需等两个跑次完成（完成跑步次证据 + 两提交模型）。

## 01:14 架构专线进展
- agp-native C1：PR #122（生成绑定 Gradle 原生化，42 条/1963B 与旧 Python 逐字节一致，bridge/fullGame A/B APK 相同，CI 4/4）待最终 checks；已派 C2。
- buildmod-retirement C1：PR #121 已合并 95c61c83（教程资产生成迁出 build_mod.py，build_mod 7694->7448 行）；已派 C5（死代码删除）。
- r8-on：首闭包进行中。
- 发布级 Android candidate 跑次：01:10:42 开始（至 04:10:42）；Web 跑次由 web-parity 执行中。

## 01:25 架构专线进展
- agp-native C1 已合并 153f273d；C2 进行中。
- buildmod C5 PR #124 已合并 959661ff（build_mod 7394 行，死代码 2 个删除，patch_autobuyer_unlock 保留待 C5b）；C4 进行中。
- r8-on 首闭包：CCE 根因 = R8 9.5.29 水平 lambda 类合并（482 类，nomerge 后 0，体积 75.6MB，比 R8 OFF 小 7.25%）；PR #125 待合并；下一闭包：AVD 验收 harness + AGP 接线方案（不改 build.gradle.kts）。
- 发布级 Android candidate 跑次进行中（01:10:42 起，04:10:42 止）；Web 跑次 web-parity 进行中。

## 01:47 发布窗口冻结策略
- 发布候选 a12b5cd6 已构建完成（30210001）；发布窗口内**冻结修改 candidate 构建链/构建输入**的 PR：
  - #126 agp-native C2（fullGame verify 任务，会加 preBuild 依赖）→ 发布后合并；
  - #129 buildmod C4b（candidate 新增树级校验 step）→ 发布后合并；
  - #125 r8-on 实验脚本（不碰生产链）修评审后可合并。
- 各 Agent 继续在不影响候选链的分支推进（C4c、r8 AVD harness 已交付、agp-native 下一闭包）。
- 发布级 Android 跑次 01:10:42 起（t≈1500s realities=2 autoEt=true）；Web 跑次 web-parity 进行中。

## 01:56 Web 发布级 180 分钟 PASS（Q18 B 完成）
- web-parity 真实跑次：source_sha=fffd66fb4569068c52dc2f9ac60624c83c6cc1d1，viewport 412x915，fresh_save=true；
  player.isGameEnd 首次 1931.2s（32.2 分钟），elapsed_seconds=2111.2，确认窗口 180s 未回退；212 采样/45 截图，pageerrors=[]，fps 58-60。
- 证据 commit 48c81dd0（仅 reports/R104/web/ 4 文件）已以 **merge commit** 合入 Web main（PR #43 → 79dbeb58），已核验 48c81dd0 是 Web main 祖先（满足 check_pinned_evidence）。
- 里程碑：无限 11.2s → Break 21.2s → 永恒 91.2s → 现实 441.1s → 特蕾莎/A147/全 RU 1161.3s → 佩勒 1891.2s → 通关 1931.2s。
- 双端一致性矩阵（10 项）：8 EQUIVALENT、1 预期 DIFF（Android AU2~AU7 放宽自动器解锁）、1 UNKNOWN（IU25/EC 除数/V 阈值常量 Android 侧同值待 AVD 复测）。
- 发布窗口冻结：#126/#129/#130 待发布后合并；#125 待 r8-on 修最后 2 条评审。

## 02:00 buildmod C4c（待发布后合并）
- PR #131：verify_payload 693 行迁 scripts/verify_build_contracts.py::check_payload（--mod-tree/--decoded-tree/--legacy-base）；build_mod 6532→5644 行（-888），函数 85→81；真实树 77 文件 touched 重建、41/41 别名 0 差异、10/10 PASS、新旧等价 PASS、公开 CI 树级 SKIP。
- 合并顺序（发布后）：#129（C4b）→ #131（C4c）；#131 diff 含 C4b 提交，若合并后仍含则按 origin/main 重建、内容等价。
- PR #130（agp-native C3 docs）同为发布后合并。

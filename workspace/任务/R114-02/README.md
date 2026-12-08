# R114-02 任务台账（2026-11-16 起）

## 本轮定位
把已实测 114.4 分钟真实通关的 Android 版本，经正式候选 → 8 项 AVD → 发布级 180 分钟 → release-gate → 四渠道，交付为合格稳定版；Android/Web 行为等价与 Wiki/FACTS/架构迁移不抢资源并行。

## 已完成（真实证据）
| 项 | 状态 | 证据 |
|---|---|---|
| 30210001 candidate（正式链路） | **PASS** | run 43735315296 + 43737843028（同 APK），verify 43738245605；APK a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87；v2+v3（--min-sdk-version 24）；证书 95960bce…3197 |
| 8 项 AVD acceptance | **PASS** | PR #123 已合并 2fabcc46；docs/avd-acceptance/2026-11-16-a12b5cd6/（avd-gate-report、acceptance-input、截图、marker 摘录） |
| Web 发布级 180 分钟 | **PASS（32.2 分钟）** | source fffd66f；evidence commit 48c81dd0 已是 Web main 祖先（PR #43 → 79dbeb58） |
| R114-02 三条架构专线（AGP/R8/build_mod） | 持续 | 已合并 #122/#125/#127/#124；待发布后 #126/#129/#130/#131/#132 |

## 进行中（关键路径）
- **Android candidate a12b5cd6 发布级 180 分钟真新档**：ad-r114-run-candidate.service，01:10:42 起，预计 04:10:42 结束；监听作业 bash-d420249c89984291。

## 待办（04:10 后）
1. 抽取 Android completion 证据（reports/R114-01/build_completion_evidence.py）并提交为 evidence commit B（须为 main 祖先）。
2. `build_acceptance_json.py --evidence-commit B` 生成 acceptance.json（commit A，含 Android+Web 两个 completion_runs）。
3. dispatch release-gate-unified（candidate 43737843028 / verify 43738245605 / sha a12b5cd6… / acceptance commit A / delivery_tool_sha db64a94e / confirm=VERIFY-ONLY）→ 程序化审批 android-release-review。
4. 通过后 release-unified 同输入 confirm=PUBLISH-STABLE → 审批 stable-release（gate/publish）。
5. 四渠道 SHA-256 一致性核验并记录 URL/路径。
6. 发布后合并 #126/#129/#130/#131/#132，再评估 D1。

## 余额与时段
- 2026-11-16 02:0x 北京时间：低谷（周一 09:00–12:00、14:00–18:00 为高峰）。
- DeepSeek 余额：本机 shell 无 API key，`GET /user/balance` 无法查询 → **BALANCE_UNKNOWN**（不伪造；如用户收到低余额短信立即安全暂停）。
## 02:15 常量对账（P1）完成
- android-logic-hunter 静态对账 14 项：IU25=5e9、EC 门槛除数=100、EC 最大完成数 5/1000、IU15=1e8、IM_CAP=3000、现实前 EP 30、首次永恒前 IP 30、膨胀 TT 1000、Laitela 熵 2e7、GameEnd 1001 等 **EQUIVALENT**。
- **唯一真实 DIFF：V 阈值** Web 60/1e30/1e20000 vs Android 10000/1e320/1e320000（build_mod.py:7094-7112 shape 不匹配、build.log:165 暂缓；APK 级实测见 R114-01 报告）。
- UNKNOWN 2 项：EC12 限时口径（变速累计 vs 倍率反推）、RU 一次性成本 /1000（Android 未见实现但 base 成本未逐字段取证）。
- 文档陈旧（非行为差异）：OrekiImCapScale.kt:15 与 build.log:168 仍写 ×300（实际 3000）；build_mod.py:7113-7160/7180-7250 的 V 目标 realities=200 落后 Web 60。
- consistency-matrix 已更新：§1 第 4 行 UNKNOWN → DIFF（仅 V 阈值）；§2 风险项改为 P1。
## 02:20 oreki.net Pages 部署与线上验收（PASS）
- 线上 deployment.json = {web_sha: 79dbeb58…, web_ci_run_id: 43743202373}；git diff fffd66f..79dbeb58 -- src modules public index.html 为空 ⇒ 运行时源码即 fffd66f。
- 采用官方 deploy-approved-web.yml：run 43745059979 SUCCESS（gate 复核 SHA 在 main + CI run 精确匹配 + Node/Mobile Chromium success + Pixel 7 线上冒烟 + deployment.json 校验）。
- 线上验收（Chromium 412x915 / Pixel 7）：HTTP 200、UI 可见、新档 realities=0 且反物质持续增长、realEternityAllowed / _bindSaveIdentity 存在（PR #42 已上线）；pageErrors=[]、consoleErrors=[]（仅既有 gtag CSP 1 条）；5 个关键文件 live sha256 与 79dbeb58 全部 MATCH。
- 关键页面：维度/统计/成就/选项/自动化/挑战/无限 经游戏自身 Tab.show() 渲染正常；永恒/现实/天神/商店按阶段锁定正常。
- 既有 deploy.yml「一键」链 BLOCKED（真实缺口）：PAGES_DEPLOY_TOKEN 为空（Web 仓 repo/env secret 均空），需所有者一次性设置才能恢复；官方 deploy-approved 链已可用，不阻塞发布。
## 02:25 发布门禁脚本预演（PREFLIGHT，非证据）
- 用真实提交 + 草稿时间戳执行门禁脚本，验证两提交模型端到端：
  - `verify_completion_evidence.check_completion` → **[]（无问题）**；
  - `check_pinned_evidence.py --android-commit 2fabcc46 --web-ref fffd66f`（真实 gh API）→ **PASS: pinned Android/Web source ancestry, evidence git blobs, and screenshot files exist**。
- 草稿中的 Android 时长（10800s）与 Web 时长（3911s）为占位，**不是真实证据**；真实 acceptance.json 将在 04:10 Android 跑次结束后用真实时间戳/证据生成（Web 用 web-parity 真实 run 数据）。
- 结论：两提交模型的证据路径/blob/祖先/可达性校验链路已验证可用，降低正式 release-gate 的脚本风险。
## 02:26 帧泵性能 P1 复核（只读，PASS 结论）
- android-crash-hunter 独立重算：11,236 条 UI_FRAME_PUMP 采样，targets median 45/max 120，fps median 53.0；`OrekiUiFramePump.kt:92-112` 每帧无条件逐个 invalidate（约 2,540 次/s，最坏 7,200），无文本变化判断（:161-188）。
- 因果仅 **INFERRED/弱**：targets↔fps 非单调（90–120 桶 55.2fps > 45–59 桶 52.7fps），不能断言 invalidate 线性决定 53fps；收益上限 0~+7fps，直接调用 µs 级。
- 建议 **先插桩（Stage-1）** 再决定是否 dirty-check：新增 inv/changed/same/capHit/pumpUs 指标，预注册判据（changed≪targets 或 pumpUs<0.3ms）；P-B 条件执行 + 每 4 帧保底全量；P-C 缓存 GameApi:429-431 的 WeakReference.get Method、不可见时跳过。
- 两个确定缺陷：targets 触顶 120 的 458s（4.1%）样本中超出部分可见 TextView 不被刷新；`mainActivityRef()` 每帧未缓存 getMethod。
- 已记录为 **P2/P1 后续项（发布后处理）**，不阻塞本轮发布；验证需 AVD A/B/C/D 矩阵（NOT RUN）。
## 02:32 四渠道发布配置只读复核（--check，无写入）
- `publish_four_channels.py --check` 结果：**全部通过** —— rclone v1.60.1-DEV；OneDrive remote `onedrive`、Google Drive remote `gdrive` 与目录均可用；GitHub CLI 登录 `OrekiDawson/AD-Oreki-Edition-Android`；SSH 服务 active；本地发布目录 `/home/oreki/Releases/AD-Oreki-Edition` 就绪。
- 未执行任何写入/上传；正式写入仍只由 release-unified 的受保护 job 在门禁通过后执行。
- release-unified 输入已核实：`candidate_run_id / confirmation`（PUBLISH-STABLE）等，与 release-gate 共用同一候选输入。
## 04:45 发布链路真实失败与修复记录（R114-02，未完成）
- **candidate/verify/AVD/180-min/release-gate 均 PASS**：gate run 43757225993 SUCCESS（acceptance commit fdcb3013，evidence commit 296619ad）。
- **release run 43757461732 FAIL**（step 4 rclone setup）：`set -o pipefail` 下 `rclone help backend onedrive | grep -q` 因 grep 提前退出触发 SIGPIPE(141)，误报缺 `--onedrive-upload-cutoff`（本机实测 1.76.0 确有该 flag）。修复 PR #136 已合并（先捕获输出再匹配）。
- **release run 43758227220 FAIL**（step 8 manifest identity）：`delivery_tool_sha=db64a94e` 早于 #116 versionCode bump，其 policy 期望 30210000，与候选 30210001 不符；改用**当前 main 09baf74a**（compare=identical、push ci.yml success，1 次成功 run），并记录原因。
- **release run 43758650223 FAIL**（step 9 preflight）：
  - github：`gh api repos/$repo --jq .permissions.push` 对 CI 的 GITHUB_TOKEN 常返回 false（即使 contents:write）⇒ 误判无 push 权限；
  - gdrive：`rclone copyto` 探针 403 RATE_LIMIT_EXCEEDED（rclone 共享 client_id project 202264815644 的每分钟配额）；**本机同 remote 唯一名探针实测 rc=0 并可清理** ⇒ 属瞬时共享配额，非配置错误。
  - 已派 ci-r8 P0 修复：GitHub 改真实临时 ref 创建/删除探针；gdrive 探针与上传加有限退避重试。保持 fail-closed。
- 当前发布状态：**BLOCKED（外部配额/CI 探针缺陷修复中）**，未向任何渠道发布；候选/验收/门禁证据不受影响。
## 04:55 release-gate 与发布状态（真实）
- release-gate run **43757225993 SUCCESS**（VERIFY-ONLY）：acceptance commit fdcb3013、evidence commit 296619ad、8 项 AVD、Android 6844.4s credits、Web 2111.2s；程序化审批 android-release-review。
- 发布链路连续失败与修复：①rclone setup SIGPIPE 误报（PR #136 合并）；②delivery_tool_sha=db64a94e 过期（改用当前 main，并记录原因）；③preflight github `.permissions.push` 误判 + gdrive 共享 client_id 限流（PR #137 合并，github 探针已 PASS）；④gdrive 瞬时限流仍使 preflight FAIL（正在按任务补充：限流与认证错误分离 + 更长退避）。
- 当前：**未向任何渠道发布**；四渠道同 SHA 发布保持 BLOCKED（外部配额/CI 探针缺陷修复中），不绕过门禁。
## 05:05 四渠道稳定版发布成功（真实证据）
- **release run 43761268754 SUCCESS**（gate job + publish job 均 success；两次 stable-release 审批由 owner 程序化完成）。
- GitHub Releases：tag `android-update-3.21.0-a12b5cd6` → 指向 commit `e200ec02`（= candidate source_sha）；asset `AD-Oreki-Edition-3.21.0.apk` 81,587,691 B；`.sha256` 内容 = `a12b5cd6…2da87` ✓。
- OneDrive：`Apps/AD-Oreki-Edition/反物质维度.apk` size 81,587,691，ModTime 2026-11-15T21:04:02Z ✓（rclone 不暴露 sha256；上传源即已验证 APK，工作流回读 size 校验）。
- Google Drive：`AD-Oreki-Edition/反物质维度.apk` size 81,587,691，ModTime 同期 ✓。
- 本地第四渠道：`scripts/pull_stable_release.py` 原子更新 `/home/oreki/Releases/AD-Oreki-Edition/latest/反物质维度.apk`，实测 sha256 = `a12b5cd6…2da87` ✓，回执 `local-channel-receipt.json`。
- 说明：一/四渠道均以同一 APK SHA 核验；云盘仅回读 size（rclone gdrive/onedrive 不返回 sha256），上传源为已验证 APK 且工作流内置 size 回读。
- 发布前修复记录：rclone SIGPIPE 误报（#136）、delivery_tool_sha 过期（改用当前 main 并记录原因）、preflight github 权限误判 + gdrive 共享 client_id 瞬时限流（#137/#138，限流与认证错误分离 + 退避）。
## 05:26 收口完成
- 发布后冻结 PR 已全部合并：#126（AGP C2+CRLF）、#129（buildmod C4b）、#130（AGP C3 docs）、#131（buildmod C4c）、#132（buildmod roadmap）。#128 保持 draft（nomerge 实验，待 AVD）。
- main 最终 SHA：`425e2bb2`（本轮合并后）；main 健康检查：`verify_build_contracts.py --selftest` 15/15 PASS；`check_facts_governance.py` PASS（根索引 127 行、31 事实文件、676 行最大主题）。
- 发布产物不变：四渠道同一 APK `a12b5cd6…`（tag android-update-3.21.0-a12b5cd6 → e200ec02）；本地 pull 回执一致。
- 本轮 R114-02 四项主要目标全部达成：30210001 候选/验签、8 项 AVD、同一候选 114.07 分钟真新档发布级跑次、release-gate + 四渠道稳定版发布。
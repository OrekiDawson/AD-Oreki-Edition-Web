# R114-02 双端一致性矩阵（A 段，只读）

- 时间：2026-11-16 00:47（Asia/Singapore）· 执行：web-parity（复用）
- Web 源码基准：`web/AD-Oreki-Edition` **origin/main `fffd66f`**（含 #40/#41/#42）；冻结上游 `5409e320` 不变
- 发布级跑次基准：**candidate #43735315296 的 `web_ref = 1bf34c37`（2026-11-12）**，见 `android/.../candidate-43735315296/ad-oreki-candidate/candidate-metadata.json`
- 判定口径：`EQUIVALENT`（代码语义等价）/ `DIFF`（两端行为不同，标注预期与否）/ `UNKNOWN`（缺证据，禁止当成一致）
- 证据级别：**C**=本轮真实运行（Node/Playwright 实测）· **S**=读码/静态断言 · **R**=已有真实运行日志/报告

> ⚠️ 关键前提：候选 pinned `web_ref=1bf34c37`（11-12）**不含** #40/#41/#42（自动永恒归属/门禁修复）。矩阵按当前 main 评估；发布级跑次必须在该 pinned SHA 上跑（门禁要求 `source_sha == web_ref`），两者差异见 §11 风险。

## 1. 矩阵总表（R114-02 十项）

| # | 维度 | Web 锚点（file:line） | Android 锚点 | 判定 | 证据级 | 差异/说明 |
|---|---|---|---|---|---|---|
| 1 | 新档初始值与自动购买器解锁 | `src/core/player.js:62-141`（`auto.autobuyersOn:true`；`auto.eternity.isActive:false`；原版默认）；`src/core/autobuyers/eternity-autobuyer.js:12-14`（自动永恒解锁=本现实 100 次永恒） | `OrekiStageAuto.kt:269 onAutoBuyerTick`；`WEB_ANDROID_DIFFERENCES.md` §2「维度自动购买」：Android `[Oreki AU2~AU7]` 把解锁放宽到「首次无限后」 | **DIFF（预期）** | S | Android 原版解锁更晚，故放宽；Web 无此放宽。属设计允许差异，但**默认值语义需一致**（`isActive=false` 两端一致） |
| 2 | 阶段（首次无限 / Break / 永恒 / 现实） | `src/core/player-progress.js:35/47/55`（infinity/eternity/realityUnlocked）；`src/core/reality.js:119-121`（`isRealityAvailable` = maxEP 指数≥4000 && `TimeStudy.reality`）；`src/core/oreki-break-infinity-gate.js:32-64` | `OrekiStageAuto.kt`（阶段机）；`OrekiRealityUnlock.kt`；`OrekiBreakShop.kt`；FACTS §C（bm4.g/h、ll2.g、MainActivity.W8 原版汇聚点） | **EQUIVALENT（语义）** | S+R | 判据来源同为原版真实字段（`player.break` / `PlayerProgress.*`）；Android 侧有 180 分钟跑次的阶段证据（本轮未复核该跑次） |
| 3 | 挑战（进入即完成 / EC 自动进入） | `src/core/oreki-instant-challenges.js:218 tryInstantCompleteChallenges`；`src/core/oreki-eternity-automation.js:695-700`（EC 进入门禁，现统一 `realEternityAllowed()`） | `OrekiEcAutomation.kt:175/183`（`runOnce()` 首行 `challengeAutoStartAllowed()`，PR #97）；`OrekiAutoEternityGate.kt:180`；Android `OrekiInstantChallenge.smali`（挂在 `Challenges.update`） | **EQUIVALENT（门禁已对齐）** | C+S | 本轮 Web Node 103 项含 EC/膨胀门禁用例（PASS）；Android PR #97 已合并 `33e15f78` |
| 4 | 资源价格 / 成本常量 | `src/core/secret-formula/**`（原版配置）；已知 MOD 覆盖：IU25 `5e9`（`secret-formula/reality/imaginary-upgrades.js`）、EC 门槛除数 100（`time-studies/ec-time-study.js`）、V 阈值（`secret-formula/celestials/v.js`） | Android 由构建期 patch：`patch_v_unlock_thresholds()`、`OrekiEcRequirementScale.kt`、`OrekiIu15Sprint.kt`、`OrekiEternityEconomy.kt`；IU25 成本是否同步**未确认**（DIFFERENCES §1 标「未验证」） | **DIFF（仅 V 阈值）** | S | 已逐常量对账（reports/R114-02/agents/android-logic-hunter-parity-constants.md）：IU25=5e9 EQUIVALENT、EC 门槛除数=100 EQUIVALENT；**V 阈值 DIFF**：Web 60/1e30/1e20000 vs Android 10000/1e320/1e320000（patch shape 不匹配，build.log:165 暂缓） |
| 5 | 时间研究 / 时间维度 / TT 自动购买 | `src/core/oreki-eternity-automation.js:222 buyTimeDimensions / :268 buyTimeTheorems / buyTimeStudies / buyDilationStudies` | `OrekiEternityRules.kt` / `OrekiEternityEconomy.kt`（成本与 EP 预留）；原版购买的 Kotlin/Smali 入口 | **EQUIVALENT（语义）** | S | 均走原版真实购买路径（`purchase` / `buyMax`）；TT ×500 奖励两端同源（Web `TT_REWARD_MULTIPLIER=500`，Node 用例覆盖） |
| 6 | 自动购买器开关与间隔 | `src/core/oreki-managed-autobuyer-state.js:32-35 MANAGED_KEYS` + `applyAll()`（两总开关门禁）；`src/core/autobuyers/autobuyers.js:130-131`（总开关 tick） | `OrekiStageAuto.kt:1755 applyManagedAutobuyerStates()`；`OrekiAutobuyerBeat.kt`（节拍）；`OrekiPlayerIntent.kt` | **EQUIVALENT** | C+S | Web 本轮 `check_managed_autobuyer_state` 14/14 PASS；等待登记/恢复语义与 Android 逐条同构（R97） |
| 7 | 自动重置 / 永恒 / 现实 | `oreki-eternity-automation.js`（`tickEternity` / 门禁 / 归属）；`oreki-reality-automation.js:96 shouldReality`；`oreki-crunch-policy.js` | `OrekiStageAuto.kt:2121 tickEternityGated`；`OrekiRealityPacing.kt`；`OrekiCrunchPolicy.kt`；`OrekiAutoEternityAdoption.kt`（PR #92） | **EQUIVALENT** | C+S | 自动永恒归属/门禁已在 R114-01 对齐（PR #40/#41/#42 + Android #92/#97）；本矩阵复核通过 |
| 8 | 存档（新档 / 读档 / 跨端） | `src/core/player.js`（默认结构）；`src/core/storage/migrations.js`（版本迁移）；Web 存档=localStorage JSON | 原版存档 JSON（玩家文件）；`docs/FACTS.md` R101 P0 记录（导入原版存档异常永恒次数已修，跨版本验收 PASS） | **EQUIVALENT（已验收）** | R | 存档互通有 R101 真实验收；新增字段（R114 adoption 用 `records.gameCreatedTime`）两端都存在 |
| 9 | 门禁（自动永恒 / EC / 膨胀 / 终局） | `oreki-eternity-automation.js:1045 realEternityAllowed()` + 5 处接入（dilation :462、celestial :422/:426/:453/:459，PR #42）；`oreki-break-infinity-gate.js` | `OrekiAutoEternityGate.kt:150 reason / :180 challengeAutoStartAllowed`；`OrekiEcAutomation.kt:183`（PR #97） | **EQUIVALENT（本轮新对齐）** | C | 本轮 Web 103 项 Node + 412×915 Playwright PASS；Android PR #97 已合并 |
| 10 | GUI（移动端布局 / 交互） | `src/components/**`（Vue）；本轮 Playwright 412×915 实测 boot 2.4s、无新增 console error | Android Smali/View 布局；`OrekiGuiStage.kt`、`OrekiNavRefresh.kt`、`OrekiUiDefaults.kt` | **EQUIVALENT（可用性）** | C+S | 只做冒烟级；逐屏 UI 对照未做（见 §3） |

## 2. 差异清单（DIFF / UNKNOWN，按风险排序）

| 级别 | 项 | 说明 | 建议（不改代码） |
|---|---|---|---|
| P1 | 发布候选 `web_ref` 过期 | candidate #43735315296 的 `web_ref=1bf34c37`（11-12）不含 #40/#41/#42；当前 origin/main=`fffd66f` | `completion_runs[web].source_sha` 必须等于候选 `web_ref`，因此**满足门禁的 Web 证据只能在 1bf34c37 上跑**；若希望证据覆盖当前修复，需重建候选并重跑（Lead 决策） |
| P2 | Android 自动购买器解锁放宽（AU2~AU7） | Web 保持原版解锁时点，Android 放宽到首次无限后 | 视为预期平台差异；建议在 `WEB_ANDROID_DIFFERENCES.md` 保持登记 |
| P1 | V 阈值未同步 | Web 60/1e30/1e20000；Android 10000/1e320/1e320000（APK 级实测，R114-01 报告；build_mod patch shape 不匹配） | 已 file:line 取证与修复评估；改阈值改变节奏，需单独验证，不阻塞本轮发布 |
| P2 | 逐屏 GUI 对照 | 只有移动视口冒烟，没有逐屏像素/文案对照 | 建议后续专项（P2），不影响本轮发布门禁 |

## 3. 本轮未覆盖（NOT RUN）

- Android 侧运行期证据本轮未重跑（Web 跑次占用 CPU；Android AVD 由 Lead 独占）⇒ 矩阵中 Android 列均标 `S`/`R`。
- 逐常量/逐屏对照：NOT RUN。
- 180 分钟 Web 跑次结果见 `reports/R114-01/agents/web-parity-consistency-web-run.md`（B 段）。
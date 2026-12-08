# R114-01 / Agent A：只读经济链分析（TT -> DS6 -> canReality）

角色：协作 Agent A（只读）。**未修改任何生产源码**；本文件是唯一写入产物。
分析对象：android/AD_Oreki_Edition_Android（分支 r113-01/celestial-leaves）。
Web 对照：web/AD-Oreki-Edition（冻结上游，只读）。
证据：reports/R113-01/avd-evidence/r113-180min/（180 min 真机 AVD 跑次，final-player.json + 31MB logcat）。

> **HEAD 说明**：分析开始于 5fe702e5 + 未提交 WIP；分析期间 Lead 把 WIP 与补丁提交为 70a8329a、aadebba7（当前 HEAD）。
> 本报告行号一律按**当前 HEAD（aadebba7）**标注；凡涉及 WIP 与 HEAD 差异处会显式说明。
> work/base_decoded_321/ = 冻结基线 APK 反编译 smali（只读参照）；scripts/payload/smali/ = MOD 自有 smali（构建输入）。

---

## 0. 结论摘要（按阻塞顺序）

1. **第一阻塞点（已验证，已被 HEAD 修复）**：Reality 结算后原版 `auto.eternity.isActive` 变 false（原版 Autobuyers.reset / 里程碑退回），
   旧代码 `OrekiAutoEternityGate.reason()` 因此恒 `auto-eternity-off`；旧 `economyEligible` 又把该 reason 排除，
   => `eternityEconomyTick()` 不再被调用 => TT 永远买不到（最后一次 TT 购买 13:02:46.775，之后 164 分钟为 0）=> 时间研究/DS1..DS6 全部停摆 => `canReality` 恒 false。
   HEAD 70a8329a 已改为 `economyEligible = reason != automation-off && reason != doomed`（OrekiStageAuto.kt:2134），并新增落盘托管层 `OrekiAutoEternityAdoption`。
2. **第二阻塞点（当前 HEAD 的残余风险，需 AVD 复验）**：HEAD 的托管层只在 `adopted` 落盘标记存在时才会补回原版开关；
   因此 **(a)** 直接加载一个「无 oreki_prefs 标记的外来被困存档」（例如 R113 的 final-player.json）时不会自动恢复；
   **(b)** gate 的 `adoptionDriveActive()` 只在自动器**未解锁**时生效（OrekiAutoEternityGate.kt:123,120-125），
   而失败存档 13:03:15 起 `etUnlock=true`（已解锁）=> 门禁完全依赖托管层把开关写回 true；写回时机与原版 reset 的先后**未验证**。
3. **不是阻塞点但会误导定位的缺陷（已验证）**：
   - `GameApi.kt:2175` 注释把 `canReality` 写成「本现实 maxRM 达阈值」，真实判据是 **maxEP >= 1e4000**（RM 无关）。
   - 第一次 Reality 重置（12:52:54）真实抛 `IndexOutOfBoundsException: Index -1 out of bounds for length 5`，被 OrekiReality 的 catch 吞掉，
     `onRealityReset` 未执行（pacing/sCount 记账缺失）。
   - `OrekiStrategyLeaves.kt:148-149` 的天神解锁位用错 bit（`shl 15` / `shl 25`；真实 smali id 为 **4 / 14**）=> `celestial.laitelaUnlocked`/`pelleUnlocked` 实际恒 false。
   - `OrekiLaitela` 日志字段名叫 `realities=`，实际是「进程内现实重置计数」（resetCount），不是 `Player.realities`。
4. **`天神·鹿颈长 goal=unlock-enslaved` 是正常日志，不是门禁错误**：它对应 stage=`celestialsEffarig`（Android 阶段表 index 6），
   中文「鹿颈长」就是 Effarig（build/verify_apk/res/values-zh-rCN/strings.xml: `name="effarig">鹿颈长`），goal=unlock-enslaved 与 Web 阶段表一致。

---

## 0.1 分析期间仓库前移（重要）

| 提交 | 内容 | 对本报告的影响 |
|---|---|---|
| 5fe702e5（起点） | R113-01 基线 + 未提交 WIP（OrekiAutoEternityGate.kt / OrekiStageAuto.kt） | 本报告的大部分代码证据在 5fe702e5 上核实 |
| 70a8329a | 「R114-01 P0：修复 Reality 后原版自动永恒复位导致 realities 卡在 2」：economyEligible 解耦 + 新增 OrekiAutoEternityAdoption.kt（212 行，落盘托管）+ Gate.reason 加 adoptionDriveActive + GameApi 辅助方法 | 第一阻塞点的代码修复已在 HEAD；WIP 的两个缺口（同进程/跨进程）由托管层覆盖（见 4.3） |
| aadebba7 | 「托管层就绪后让出新档引导层」：managed() + 引导层提前 return | 避免引导层每帧把玩家手动关闭的开关重新打开 |

**结论不变的部分**：日志/存档证据、DS6 依赖、canReality 判据、celestial 门禁核实、第一阻塞点的因果链。
**结论需要降级的部分**：WIP 的「缺口 A/B」（原为第二阻塞点）已被 HEAD 托管层覆盖，降级为「残余风险（外来存档/写回时序）」。

---

## 1. Q1：TT（Time Theorem）的真实获取入口

### 1.1 结论
**TT 不是「永恒获得」，而是用 3 种货币买**：AM / IP / EP，走原版唯一入口 `TimeTheorems.buyMax(auto)`。永恒（Eternity）本身不给 TT，只给 EP；
EP 反过来是 TT 的三种支付货币之一（另外两种是 AM 与 IP）。**MOD 额外把每次真实购买奖励 x500**（Kotlin 侧对账发奖，不改原版）。

### 1.2 调用链（Android，逐层）
1. `OrekiStageAuto.tickEternityGated()` 每帧调用经济入口：`OrekiStageAuto.kt:2121-2144`（`reason=="allow"` -> `GameApi.eternityTick()`；否则 `economyEligible` -> `GameApi.eternityEconomyTick()`）。
2. `GameApi.eternityEconomyTick()` `GameApi.kt:2815-2842`：反射调用 MOD smali OrekiEternity 的三个私有静态方法 `buyTimeTheorems / buyTimeDimensions / buyNormalStudies`（`GameApi.kt:2820-2821`）。
3. `OrekiEternity.buyTimeTheorems()`：`scripts/payload/smali/kajfosz/antimatterdimensions/oreki/OrekiEternity.smali:93-109` -> `GameApi.timeTheoremBuyMax(true)`。（`OrekiEternity.tick()` 同样是先买 TT/TD/TS 再试结算：同文件 `:72-84`。）
4. `GameApi.timeTheoremBuyMax(auto)` `GameApi.kt:2929-2941`：按「方法真的存在」解析 3.21 `zu4.a(Z)J`（3.20 `ix4.a(Z)J`），即原版 `TimeTheorems.buyMax`；返回本次真实购买次数 x500 供展示，真正发奖走对账。
5. 原版入口实现（冻结基线反编译）：`work/base_decoded_321/smali_classes2/zu4.smali:89-172`
   - `a(Z)J` = `TimeTheorems.buyMax`：对 **3 个购买类型**各调一次 `vu4.e(ZZ)J` 再求和；
   - 三个购买类型的货币/成本在 `zu4.smali:15-87` 的 clinit 构造（`Liq0;->d`=AM、`Liq0;->w`=IP、`Liq0;->S`=EP）；
   - `zu4.a` 首段 `Lvi3;->P:Lii3;` + `k()Z`（`zu4.smali:97-113`）= `checkForBuying` 语义。
6. 购买本体：`work/base_decoded_321/smali_classes2/vu4.smali:276+`（`e(ZZ)J`，含 canAfford/bulkCost/真实扣费）。
7. TT 余额 = `Currency.timeTheorems`：`work/base_decoded_321/smali_classes2/hq0.smali:7-75`（`L()` -> `Player$Timestudy.i()` = 当前 TT；`K()` = `L()` + cache = max 口径）。
8. MOD x500 发奖（**不是获取入口，只是补偿**）：`GameApi.settleTimeTheoremReward()` `GameApi.kt:3017-3073`，由 `OrekiStageAuto.kt:317` **每帧无条件**调用（在门禁块之前），通过「三源购买次数之和」增量对账发 499*n TT。证据：`GameApi.kt:2886` `TIME_THEOREM_REWARD_MULTIPLIER = 500`；logcat 里 `OREKI_TT_REWARD` 共 25703 行。

### 1.3 Web 冻结上游对照（语义同源）
- 三种购买类型与成本曲线：`web/AD-Oreki-Edition/src/core/time-theorems.js:79-109`（AM: base 1e20000 / 增量 1e20000；IP: base 1 / 增量 1e100；EP: base 1 / 增量 2）。
- `cost` 公式：`time-theorems.js:24`；`purchase(bulk)` 与 `canAfford`：`:49-72`（`canAfford` 还要求 `!player.eternities.eq(0)`）。
- `checkForBuying`：`time-theorems.js:111-116` = `PlayerProgress.realityUnlocked() || TimeDimension(1).bought`；`buyMax`：`:133-139`。
- MOD 侧 TT 数量级说明（EP 2 倍递增 => TT 约等于 log2(EP)）：`web/.../src/core/time-studies/dilation-time-study.js:44-58`。

### 1.4 等级判定
- 「TT 用 AM/IP/EP 买」：**已验证**（smali 三分支 + Web 源码 + 卡在 TT=0 时的日志 `tt=0.0e0`）。
- 「Eternity 后 TT=0 是因为买不到」：**已验证**（最后一条 `OREKI_TT_REWARD ... reset last=50547 now=0` 在 13:02:46.775，此后 164 分钟无任何 TT 购买日志）。
- `canAfford` 是否要求 `realities != 0`（`vu4.smali:276-330` 读的是 `Player.P()`=`realities`）：**未验证**，但实测新档 reality 前 TT 已能买到（12:49 日志 tt=1.1e4），说明该分支不是 P0 的拦路者，不建议本轮改动。

---

## 2. Q2：DS6 的准确含义与全部依赖；当前状态第一道不可满足的门槛

### 2.1 DS6 是什么
DS6 = 6 个**膨胀研究（Dilation Time Study）**的第 6 项，Web 名 `TimeStudy.reality`，描述「解锁现实」，**价格 1 TT**。
- 数据表：`web/.../src/core/secret-formula/eternity/time-studies/dilation-time-studies.js:44-55`（id 6）。
- Android 注册表：`work/base_decoded_321/smali_classes2/c01.smali`（clinit 构造 6 个研究数组；`a(I)` 先 `p0-4` 再取表 => 参数 4..9 <-> 第 1..6 项，`a(9)`=index 5=第 6 项=DS6）。MOD 侧绑定：`GameApi.kt:3435-3456`（`ds6Bought()` = `c01.a[5].B()`）、`GameApi.kt:3177-3200`、`OrekiLaitela.kt:357-360`。

### 2.2 DS6 的全部依赖（原版 requirement，逐项）
`dilation-time-studies.js:50-54`：
1. `TimeStudy.timeDimension(8).isBought`（**第八时间维度已买** TD8）；
2. `player.records.thisReality.maxEP.exponent >= 4000`（**本现实 maxEP >= 1e4000**）；
3. `Perk.firstPerk.isBought || Achievements.preReality.every(...) || orekiAchievementsWaivedForReality()`（MOD 放宽点：**只有 EC11 与 EC12 都 5/5 打满**才豁免成就项）；
4. `!Pelle.isDoomed`。
Android 侧等价实现在 DS 的 requirement lambda 内（MOD 诊断逐项打印，见 `OrekiRealityUnlock.kt:6-40` 文档 + `:264-289` 日志实现；`OrekiDilationStudies.kt:30-33` 同样列出 DS1..DS6 需求）。

### 2.3 前置链（DS6 之前的 5 道门）
`dilation-time-studies.js:1-43`：
- **DS1**（解锁膨胀，cost 5000 TT）：`(任一 231/232/233/234 普通时间研究已买) && EC11&EC12 满 && Currency.timeTheorems.max >= 12900`（12900 见 `dilation-time-study.js:60-62`；MOD 把 DS 的 TT 成本按 bootstrap 窗口 /1000 缩放，见 `dilation-time-study.js:44-58` 与 Android `OrekiDilationCostScale.kt`，日志里 `cost=1.0e0`）。
- **DS2**：`PlayerProgress.dilationUnlocked()`（=DS1 已买）+ cost 1e6（/1000 后 1000）；
- **DS3/DS4/DS5**：分别要求 TD5 / TD6 / TD7 已买（即 DS2/DS3/DS4 的产物链）；
- **DS6**：TD8 + maxEP>=1e4000 + 成就/豁免 + !Doomed。

### 2.4 「realities=2、TT=0、studies=[]、dilation.studies=[]」状态下第一道不可满足的门槛
**是 TT=0 导致的 DS1 不可买（affordable/requirement 双失败），而不是 DS6 本身**。逐条：
- 存档实测：`final-player.json` -> `timestudy.theorem=0`、`timestudy.studies=[]`、`dilation.studies=[]`、`dilation.dilatedTime=0`、`records.thisReality.maxEP=0`、`records.thisEternity.maxIP 约 9.3e123`、`realities=2`。
- 日志实测（DS 自动购买器）：`180min-logcat.txt:66300`（13:03:13）`WAIT id=1 req=false afford=false cost=1.0e0 tt=0.0e0` => 连 DS1 都「买不起 + 需求不满足」。
- 即使把 TT 补上，DS1 的 requirement 仍需要「231/232/233/234 任一已买」；而 reality 重置会清空 `player.timestudy.studies`，需要 `OrekiEternity.buyNormalStudies()`（`OrekiEternity.smali:189-334`）重新长树——实测这段恢复要约 10 分钟（见 4.2）。
- DS6 的 `maxEP >= 1e4000` 在当前现实是 **0**，只有发生一次真实永恒结算（EP 增长）才可能满足——这把 DS6 直接绑在「永恒能不能结算」上，因此第 0 节的 gate 才是根因。

等级：DS 表/需求/成本=已验证（Web 行号 + Android smali + MOD 需求实现）；「第一道门槛=TT/DS1」=已验证（日志 afford=false / req=false）。

---

## 3. Q3：canReality 的真实判据、阈值来源、RM 重建

### 3.1 真实判据（不是 maxRM！）
- Web：`src/core/reality.js:119-121` `isRealityAvailable() = player.records.thisReality.maxEP.exponent >= 4000 && TimeStudy.reality.isBought` => **本现实 maxEP >= 1e4000 且 DS6 已买**。
- Android：`work/base_decoded_321/smali_classes2/kajfosz/antimatterdimensions/prestige/f.smali:1245-1327`（`prestige/f.f()Z`）：
  1) `c01.a[5].B()`（DS6 已买，`f.smali:1249-1268`）；
  2) `Player.R().l().j()` 与 `prestige/f.b` 比较（`f.smali:1272-1319`）。
  - `Player$ThisReality.j()` = `maxEP` 字段（`.../player/Player$ThisReality.smali:345-355`，`iget-object maxEP`）；
  - `prestige/f.b = fw.K3`（`f.smali:34-35` clinit），`fw.K3` 用 `const/16 v5, 0xfa0`(=4000) 构造的 BigDouble（`fw.smali:5461-5474`）=> **阈值 = 1e4000，常量，不随 realities 次数变化**。
- MOD 桥：`GameApi.canReality()` `GameApi.kt:2181-2188` 直接反射 `prestige/f.f()`。
  **注释错误**：`GameApi.kt:2175` 写「DS6 已买 && 本现实 maxRM 达阈值」——真实是 **maxEP**，RM 不参与。建议只改注释（零风险）。

### 3.2 realities=2 时的阈值来源
阈值固定 1e4000（见上），与 `realities` 无关；每个 reality 内 `thisReality.maxEP` 从 0 重新累积（Web `reality.js:639-673` 重置块同源语义）。
因此 **每次 reality 都必须重新赚到 e4000 的 EP**，这只能通过「真实永恒结算」实现（EP 只能由 Eternity 产生）。

### 3.3 当前 MOD 是否在 reality 后正确重建 RM
**RM 本身是正确的**（不是阻塞项）：
- 存档实测：`reality.realityMachines = 9.99999897136943e999`、`reality.maxRM = 1e1000`；
- pacing 日志 `180min-logcat.txt:65868`：`allow=gain gain=1.0e1000 have=0.0e0 allRU=false realities=1.0e0` => 第 2 次现实按原版公式（含 hardcap 1e1000）真实结算了 RM。
- 真正被「重建」的是 `thisReality.maxEP=0`、`timestudy.studies=[]`、`dilation.studies=[]`、`TT=0`——这些都由原版重置正确清零（`180min-logcat.txt:32710`、`:65881` 的 `tt-reward reset`），问题不是「没重建」，而是「重建后没有自动化再推进」。

等级：判据/阈值=已验证（Web+smali+常量）；RM 正确=已验证（存档+pacing 日志）；「每次 reality 需重新 e4000」=有证据的推断（高置信，由公式与 maxEP=0 存档共同支持）。

---

## 4. Q4：dilation / DS 购买顺序 / 现实节奏 是否存在独立死锁

### 4.1 购买顺序与优先级（现状）
- 每帧经济顺序：`buyTimeTheorems -> buyTimeDimensions -> buyNormalStudies`（`OrekiEternity.smali:72-84`；`GameApi.kt:2820-2821`），之后 `OrekiDilationStudies.tick()`（`OrekiStageAuto.kt:2143-2144`，仅在 `economyEligible`）。
- DS 购买：`OrekiDilationStudies.kt:209-249`——按 id **1..6 顺序**，每 tick 最多买 1 个，requirements/afford 都交给原版 `A(true)/z()`，买不到当前 id 就停。日志证据：`180min-logcat.txt:32527-32547` 在 12:52:52.763 到 .893 内连续 BUY id=1..6；`65722-65735`（13:02:44）同样连续 6 次 BUY => 「逐层顺序 + 每帧 1 个」在需求满足时能迅速推进，不是速率瓶颈。
- 现实节奏门控 `OrekiRealityPacing.shouldReset()` `OrekiRealityPacing.kt:275-346`：DS1 10s 窗口（`:297-306`，最多延 10s 后放行）、8s/15s 间隔（`:313-318`）、RM 2% 收益门（`:326-341`，兜底 `interval*3`）=> **没有硬死锁**（每道门都有上界/兜底），只会拖慢。
- 现实解锁豁免 `OrekiRealityUnlock.waiveAchievements()` `OrekiRealityUnlock.kt:297-315`：只在 EC11&EC12 各满时豁免成就项；日志证据 `180min-logcat.txt:32544`：`td8=true maxEPexp=831308 preRealityEvery=false waiverEffective=true pelleDoomed=false result=true` => 本跑次豁免链是**正常工作**的（DS6 在 12:52:52 被买上，2s 后 canReality=true）。

### 4.2 是否存在「即使 auto-eternity 恢复也走不下去」的第二道硬死锁
**未发现硬死锁**，但有一个「恢复太慢」的软约束（会吃掉 180 分钟预算）：
- 第 1 次现实后（12:52:54 到 13:02:44）实测恢复耗时 **约 9 分 50 秒**：`32527`(TT 2.6e6) -> DS1..6 全买（12:52:52）-> reality #1 -> 之后 DS1 一直 `req=false`（`24227`...`64648`，13:02:24）-> 13:02:44 才 6 连买 -> 13:02:46 reality #2。中间 req=false 的原因（Web `dilation-time-studies.js:14-17`）= 231/232/233/234 尚未买到。
- 因此修复后，「每个 reality 前约 10 分钟重建树」是合法但昂贵的节拍；180 分钟内可完成的 reality 数约 18 次量级，需按目标 reality 数评估是否够（未验证）。

### 4.3 WIP 缺口与 HEAD 的现状（分析期间已变化）
- **WIP 时**的缺口 A/B：`ensureEternityAutobuyerBootstrap()` 与 `bootstrapActive()` 都依赖进程内 `eternityAutobuyerAdopted`/`adoptedInSession`，进程重启即失效。
- **HEAD（70a8329a）已补**：新增 `OrekiAutoEternityAdoption.kt`（212 行）——`adopted`/`userClosed`/`enabledRealities` 全部落盘到 oreki_prefs；
  `ensure()`（`OrekiAutoEternityAdoption.kt:163+`）在「本现实 token 与上次启用 token 不同」时把原版开关补回 true（节流 1s），玩家手动关闭则 `userClosed` 粘滞尊重；
  `driveWhileLocked()`（`:120`）= MOD 开 && adopted && !userClosed && **自动器未解锁**；`managed()`（`:141`）；
  `OrekiStageAuto.kt:2067-2089`（ensure 在 2071、managed 早退在 2075）、`OrekiAutoEternityGate.kt:123,134-142`（reason 加 adoptionDriveActive）。
- **残余风险（本报告的第二阻塞点）**：
  (a) 外来存档（无 oreki_prefs 标记，`adopted=false`）不会被自动接管 => 载入 R113 的 final-player.json 这类存档时仍 `auto-eternity-off`，除非玩家手动打开开关；
  (b) 失败存档 13:03:15 起 `etUnlock=true`，而 `driveWhileLocked()` 在已解锁时**恒 false** => 能否恢复完全取决于 `ensure()` 的写回是否在每帧原版 reset 之后成功落地（时序未验证）；
  (c) `enabledRealities == token` 会把「同现实内开关为 false」一律判成玩家手动关闭（粘滞），若开关是被其它仍未定位的原版路径关掉的，就会被误判。

---

## 5. Q5：Celestial / Lai'tela / Pelle 门禁是否错误卡阶段

### 5.1 `天神·鹿颈长 goal=unlock-enslaved` 是正常的
- Android 阶段表（19 段，倒序）：`scripts/payload/smali/.../OrekiStrategyData.smali:60-260`（sIds/sTitles/sGoals 三数组，index 0..18）；index 6 = sIds `celestialsEffarig`、title `天神·鹿颈长`、goal `unlock-enslaved`（goals 段 index 44）。
- Web 同源阶段表：`web/.../src/core/oreki-smart-strategy.gen.js` 的 `stages[12] = celestialsEffarig`，`goal = unlock-enslaved`（detect 用 `celestial.effarigUnlocked && !celestial.enslavedUnlocked`）。
- 中文名核对：`build/verify_apk/res/values-zh-rCN/strings.xml` -> `name="effarig">鹿颈长`（**Effarig=鹿颈长**；「无名氏」=Enslaved）。=> 该日志含义 = 「Effarig 阶段，下一目标是解锁 Enslaved」，**与 Web 完全一致，不是门禁错误**。
- 合法状态验证：`reports/R113-01/avd-evidence/r113-leaffix4-30min/player-30min.json` = `realities=2`、`celestials.teresa.unlockBits=63`（bit3=Effarig 页签已开）、`celestials.effarig.unlockBits=0` => `effarigUnlocked()=true`、`enslavedUnlocked()=false` => **stage 6 判定正确**。

### 5.2 Lai'tela / Pelle 在 180 min 跑次里没有制造门禁
- 失败跑次（pid 3807）无 Pelle log（`OREKI_PELLE` 仅出现在上一段 endgame 跑次 pid 2008）；Pelle `doomed=false`。
- Lai'tela：`180min-logcat.txt:66300-66339` 在 13:03:13 `enterRun ok tier=0`，13:03:15 `wait entropy<0 tier=1`；该分支 `OrekiLaitela.kt:464-468` **只 `setHold(false)`**，不会压现实 => 不构成现实死锁。**诊断字段误导**：日志 `realities=1.0` 是 `OrekiRealityPacing.resetCount()`（进程内计数），不是 `Player.realities`（当时实际 2）（`OrekiLaitela.kt:40-41,310-315`）。
- Teresa 门：`OREKI_TERESA_GATE release: RU not all bought bits=0/20`（12:52:54）、`bits=1/20`（13:02:46）=> 每次现实都正常 release（`OrekiTeresaGate.check`，被 `OrekiReality.smali:102-125` 调用）。

### 5.3 但发现一个真实的天神链位图 bug（与 P0 无关，属「阶段门禁」缺陷）
- `OrekiStrategyLeaves.kt:145-149`：`laitelaUnlocked() = imaginaryUpgradeBits and (1L shl 15)`、`pelleUnlocked() = ... (1L shl 25)`。
- 真实 smali：IU 注册表 `work/base_decoded_321/smali_classes2/kajfosz/antimatterdimensions/reality/imaginary_upgrades/b.smali` 中 `k`（IU15=莱特拉解锁）用 `const/16 v58, 0x4` 构造 => **内部 id=4**（`b.smali:1489,1532-1537`）；`s`（IU25=佩勒解锁）用 `const/16 v68, 0xe` => **内部 id=14**（`b.smali:3012,3060`）。
- 交叉验证：final-player.json `reality.imaginaryUpgradeBits=16`(=bit4) 且 `celestials.laitela` 已解锁（tier=1、darkEnergy=1969，跑次里 enterRun 成功）=> **IU15 的位就是 bit4，不是 bit15**。
- 影响（有证据的推断）：`celestial.laitelaUnlocked`/`pelleUnlocked` 恒 false => stage 3（太阳神）的 detect `raUnlocked && !laitelaUnlocked` 永远命中，阶段表从此停在「太阳神」，stage 2/1/0（莱特拉/佩勒/Doomed）永不进入。实际影响程度**未验证**：`OrekiLaitela.tick()/OrekiPelle.tick()` 是直接调用（`OrekiStageAuto.kt:314,424`），不依赖阶段策略，所以可能只影响按阶段驱动的购买/策略，不影响主链。

---

## 6. 阻塞点排序（最终，按 HEAD aadebba7）

| 序 | 阻塞 | 证据等级 | 关键证据 |
|---|---|---|---|
| 1 | Reality 后 `auto.eternity.isActive=false` + 旧代码 `economyEligible` 排除 `auto-eternity-off` => TT/TD/TS/DS 全停（**HEAD 已修复**） | **已验证（日志+存档+代码）** | `180min-logcat.txt:66337`（13:03:15 起）到 `:241738`（15:47:20 止，1965 条 `auto-eternity-off`，中间 0 次 TT 购买）；旧 HEAD `OrekiStageAuto.kt` economyEligible 含 auto-eternity-off；现 HEAD `:2134` |
| 2 | 托管层恢复的残余风险：(a) 外来存档无标记不接管；(b) 已解锁时 gate 不兜底，依赖 ensure() 写回落地；(c) token 判据误判 | **有证据的推断，需 AVD 复验** | `OrekiAutoEternityAdoption.kt:120-125,163-220`；`OrekiAutoEternityGate.kt:123,134-142`；`final-player.json` `auto.eternity.isActive=false` + `eternities=1.0e90` |
| 2b | DS6 的 `maxEP>=1e4000` 必须靠真实永恒重新赚（每 reality 一次） | **有证据的推断（高置信）** | `reality.js:119-121`；`f.smali:1245-1327` + `fw.smali:5461-5474`；`final-player.json` `thisReality.maxEP=0` |
| 3 | 每 reality 重建树约 10 min（软约束，非死锁） | 已验证 | `180min-logcat.txt:32527` 到 `65735`（12:52:52 到 13:02:44） |
| 4 | 现实后首次 DS1..DS6 之前还要求 231/232/233/234 普通研究 | 已验证 | `dilation-time-studies.js:14-17`；`64648`（13:02:24 仍 req=false） |
| 5 | 第一次 Reality 重置抛 `IndexOutOfBoundsException`（记账缺失，原因未验证） | 已验证「抛异常」，原因**未验证** | `180min-logcat.txt:32699` |

---

## 7. 最小修复建议（只建议，不实施；已考虑 HEAD 70a8329a/aadebba7）

1. **[已实现，建议保留] `economyEligible` 解耦**（HEAD `OrekiStageAuto.kt:2134`）：`auto-eternity-off` 只停「主动按永恒」，不停 TT/TD/TS/DS。风险：低。
2. **[已实现，建议保留] 落盘托管层**（`OrekiAutoEternityAdoption.kt`）：跨重启恢复开关 + 玩家手动关闭粘滞尊重。风险点在于 §4.3 的 (a)(b)(c)，建议下一轮 AVD 用**两种存档**分别验证：新档连跑（应 PASS）、载入 R113 被困存档（应暴露 (a)）。
3. **[建议新增] 给托管层写回失败/被复位加一次性证据日志**：`ensure()` 已有 `re-enable write did not stick`，但还需在「已解锁 + 开关 false + adopted=false」时打一条 `not-adopted skip`，否则外来存档场景只能靠 `OREKI_ET_GATE` 反推。风险：零（只读日志）。
4. **[建议] 给第一次 Reality 重置的 `IndexOutOfBoundsException` 加堆栈日志**：`OrekiReality.smali:195-205` 目前只打 `toString()`；改为打完整堆栈 + 当前阶段以便下一轮定位。风险：零。
5. **[建议] 修 `GameApi.kt:2175` 注释**（maxRM -> maxEP）。风险：零。
6. **[建议] 修 `OrekiStrategyLeaves.kt:148-149` 位图**（IU15 -> `1L shl 4`、IU25 -> `1L shl 14`），并加一条日志打印实际 mask 以便 AVD 对照。风险：低-中（会改变 stage 判定结果；需要一次 AVD 观察确认阶段推进正常）。
7. **[可选] 把 `OrekiLaitela` 的 `realities=` 改成 `resetCount=`**，避免误导定位。风险：零。
8. **不要**为了绕过门禁直接改 `canReality`/`prestige/f.f()`/`isRealityAvailable`，也不要改 `maxEP` 阈值或伪造 EP/DS——会破坏真实结算与存档兼容。

---

## 8. 未验证事项（明确标注）

1. 现实重置是否清零 `eternities`：**smali 层未确认**；实测推断「未清零」（`180min-logcat.txt:66337` `boot=false fresh=true etUnlock=true` => `neverEternitied()=false` => eternities>0；而 13:02:46 到 13:03:15 无任何永恒结算，不可能是重置后重赚）。若成立，则与 `GameApi.kt:863` 注释假设、以及 HEAD `OrekiAutoEternityAdoption.kt:11` 注释（「原版 Reality 结算清空本现实的 eternities（Web reality.js:643）」）冲突，属**门禁语义的前提分歧**，建议只读复核。
2. `IndexOutOfBoundsException: Index -1 out of bounds for length 5` 的抛出点（怀疑 `prestige/f.k -> f.m` 内的 glyph/autobuyer 后置步骤）：未定位。
3. `zu4/vu4` 的 `canAfford` 细节（`Player.P()=realities` 的比较语义）与 3.21 相对 Web 的版本差异：未验证。
4. `OrekiStageAuto` 阶段 `-1 unknownLeaf=10 degraded=1` 的成因（19 次，集中在 reality 重置瞬间）：未验证（疑为重置期字段读失败，非硬阻塞）。
5. HEAD 修复的真实效果（TT/EP 是否恢复、realities 是否继续增长）：**本轮未运行 AVD**，需下一轮实测。
6. 修复后 180 分钟能否通关：取决于「每 reality 约 10 min 重建 + reality 数量目标」，**NOT RUN**。

---

## 9. 证据索引（可复核）

- 存档：`reports/R113-01/avd-evidence/r113-180min/final-player.json`
  - `realities=2`、`timestudy.theorem=0`、`timestudy.studies=[]`、`dilation.studies=[]`、`dilation.dilatedTime=0`
  - `eternities=1.01591099032791e90`、`eternityPoints=0`、`antimatter=1.06e2026373883`、`infinityPoints=9.33e123`
  - `auto.eternity.isActive=false`、`options.autobuyersOn=true`、`records.thisReality.maxEP=0`、`records.thisEternity.maxIP=9.33e123`
  - `reality.realityMachines 约 1e1000`、`reality.maxRM=1e1000`、`reality.imaginaryMachines=4.758e10`、`reality.imaginaryUpgradeBits=16`
  - `creditsFinished=false`、`records.fullGameCompletions=0`、`celestials.teresa.unlockBits=63`、`celestials.effarig.unlockBits=0`
- 日志（`reports/R113-01/avd-evidence/r113-180min/180min-logcat.txt`，行号见正文）：
  - `32527-32547`（12:52:52 DS1..DS6 连买 + DS6 诊断 + 2s 后 reality #1）
  - `32699`（12:52:54.775 `IndexOutOfBoundsException: Index -1 out of bounds for length 5`）
  - `33273`（12:53:22 `bootstrap: adopted vanilla eternity autobuyer after unlock`）
  - `65864-65881`（13:02:46 canReality=true -> reality #2 -> tt-reward reset -> `OREKI_REALITY 1`）
  - `66300`（13:03:13 DS1 `req=false afford=false tt=0`）、`66337`（13:03:15 起恒 `auto-eternity-off`）
  - `241738`（15:47:20 最后一条 `auto-eternity-off`；1965 条，中间 TT 购买 0 次）
- Git：`5fe702e5`（起点）、`70a8329a`（P0 修复 + 托管层）、`aadebba7`（引导层让位）。
- 代码：见第 1-5 节行号。

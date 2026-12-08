# R114-01 · Agent B（web-parity）· Web 侧「Reality 结算 × 自动永恒开关」对照诊断

- 日期：2026-11-15（Asia/Singapore）
- 角色：协作 Agent B（Android/Web 跨端差异，只读优先）
- Web 仓库：`/home/oreki/AD-Oreki-Unified/web/AD-Oreki-Edition`（冻结上游基线 `5409e320`，独立 Git）
- 仓库状态：**未修改任何 Web/Android 源码**；本轮只新增本报告与一个只读诊断脚本（都在 `reports/` 下）。
- 诊断脚本：`reports/R114-01/agents/web-reality-eternity-switch-check.mjs`（真实生产模块 + Node 夹具，10/10 PASS）
- 既有回归：`node scripts/check_eternity_gate.mjs` → **87 项检查，失败 0 项**（`PASS`）

---

## 0. 判定摘要（先看这里）

| # | 对照项 | Web 判定 | 证据强度 |
|---|---|---|---|
| 1 | Reality 结算是否会把 `auto.eternity.isActive` 置 false | **同样会置 false**（与 Android 同源上游行为） | 已验证事实（真实模块动态执行 + 真实运行日志） |
| 2.1 | Reality 后自动永恒是否继续（**新档新会话**） | **继续（PASS）**：MOD 采纳逻辑把开关写回 true | 已验证事实（真实运行日志 R107 + 真实模块断言 2b） |
| 2.1b | Reality 后自动永恒是否继续（**载入已有进度存档**） | **不继续（FAIL，逻辑级）**：门禁被 `isActive=false` 永久挡住，且不再自动补回 | 真实模块断言（2c/2d），**无真实浏览器运行** → 推断 |
| 2.2 | 原版总开关关闭是否立即停止 | **立即停止（PASS）** | 已验证事实（代码 + 断言 2f） |
| 2.3 | 用户手动关闭是否被尊重 | **PASS（有边界风险）** | 已验证事实（代码 + 断言 2e）+ 一行风险说明 |
| 2.4 | 是否存在与 Android 相同的「单一开关阻断经济操作」 | **部分同类，但放大面更小**：只阻断「永恒结算 + EC 自动进入」，TT/TD/TS 购买不受阻 | 已验证事实（断言 2g + 代码路径） |
| 3 | 是否需要改 Web | **Android 本轮 P0 场景（新档→第 2 次 Reality）Web 不复现 → 不改**；载入存档场景建议作为独立项排期（见 §4） | — |

**结论一句话**：Reality 把自动永恒开关关掉是**上游原版行为，Web 一样有**；但 Web 的 MOD 在新档会话里会幂等把开关写回 true（Android 靠 R113-01 的 adopted 标记），所以用户报的 Android P0 在 Web **新档路径上不复现**；Web 仍存在「载入已有进度存档」路径的同类残余缺陷（本轮只给诊断，未改）。

---

## 1. 任务 1：Reality 结算对 autobuyer 状态的处理（文件:行号证据链）

### 1.1 完整链路（Web 冻结上游）

1. `src/core/reality.js:643` — `if (!PelleUpgrade.eternitiesNoReset.canBeApplied) Currency.eternities.reset();`
   （Reality 重置把 `player.eternities` 清零；`Currency.eternities` 就是 `player.eternities`，见 `src/core/currency.js:304-306`）
2. `src/core/reality.js:733` — `EventHub.dispatch(GAME_EVENT.REALITY_RESET_AFTER);`
3. `src/core/autobuyers/autobuyers.js:159` — `EventHub.logic.on(GAME_EVENT.REALITY_RESET_AFTER, () => Autobuyers.reset());`
4. `src/core/autobuyers/autobuyers.js:150-154` — `reset()` 遍历 `Autobuyers.all` 逐个 `autobuyer.reset()`
5. `src/core/autobuyers/eternity-autobuyer.js:105-109` —
   ```js
   reset() {
     if (!EternityMilestone.autobuyerEternity.isReached) {
       this.isActive = false;   // ← 这里就是 P0 的「开关被置 false」
     }
   }
   ```
6. `src/core/eternity.js:257-262` — `EternityMilestoneState.isReached` = `Currency.eternities.gte(this.config.eternities)`（**当前**永恒次数，不是记录值）
7. `src/core/secret-formula/eternity/eternity-milestones.js:141-144` — `autobuyerEternity: { eternities: 100 }`

⇒ Reality 结算后 `eternities = 0 < 100` ⇒ 里程碑 `isReached = false` ⇒ `auto.eternity.isActive = false`。
**同一段代码在 Android 3.21 原版里同样存在**，这是上游行为，不是 Web 独有，也不是 MOD 引入。

### 1.2 动态验证（不是只读代码）

诊断脚本直接 import **真实** `src/core/autobuyers/eternity-autobuyer.js` 并执行：

```
PASS  1a 初始读真实存档字段 isActive=true
PASS  1b 里程碑未达成 → reset() 把 isActive 置 false（Reality 后即此路径）
PASS  1c 里程碑已达成 → reset() 不动 isActive（尊重玩家设置）
```

### 1.3 真实运行侧证据（Web 既有跑次里开关确实被翻掉）

`reports/R107-01/run-180min/samples.jsonl`（探针 `reports/R107-01/runner/run-180min.mjs:361` 读的就是真实字段 `player.auto.eternity.isActive`），按 realities 桶统计 `eAutoActive`：

| realities | off | on |
|---|---|---|
| 0 | 152 | 50 |
| 5 | 7 | 88 |
| 10 | 7 | 92 |
| 15 | 7 | 677 |

每次 reality 切换的那几个采样点 `eAutoActive=false`、随后恢复 `true` —— **先被原版关掉、再被 MOD 写回**，与 §1.1 链路一致。

### 1.4 附带事实（决定「玩家能否手动救回来」）

- `src/components/tabs/autobuyers/AutobuyerBox.js:138` — `v-if="isUnlocked || isBought"`：自动器**未解锁前整行开关不渲染**。
- `src/core/autobuyers/eternity-autobuyer.js:12-14` — `isUnlocked = EternityMilestone.autobuyerEternity.isReached`（需 100 次永恒）。
⇒ Reality 后 eternities=0 的那段时间，**界面上根本没有这个开关**，玩家无法手动重开（与 Android P0 的处境一致）。

---

## 2. 任务 2：Web 的 MOD 自动永恒 / 自动购买器总开关实现

### 2.1 总开关（原版）

- `src/core/player.js:63` — 存档字段 `autobuyersOn: true`
- `src/core/autobuyers/autobuyers.js:130-141` — `tick()` 开头 `if (!player.auto.autobuyersOn) return;`（关掉后原版自动器**当帧**全停）
- `src/core/autobuyers/autobuyers.js:122-128` — UI 总开关 `toggle()`，关闭时额外释放 IU15 冲刺接管
- `src/core/autobuyers/autobuyer.js:21-24` — `canTick` 同时要求 `player.auto.autobuyersOn` 与 `this.isActive`
- `src/core/autobuyers/eternity-autobuyer.js:60-66` — `autoEternitiesAvailable()` 也要求 `player.auto.autobuyersOn && this.data.isActive`

### 2.2 MOD 侧「自动永恒」门禁与接管（核心）

全部在 `src/core/oreki-eternity-automation.js`：

| 位置 | 作用 |
|---|---|
| `:948-951` | `tickEternity()`：`if (!this.active) return false;` 之后**先**调 `_adoptEternityAutobuyerIfNeeded()` |
| `:960-964` | R101 P0 门禁：`if (player.auto.eternity.isActive !== true && !this._eternityBootstrapActive()) return false;` |
| `:894-898` | `_eternityBootstrapActive()`：只有「本会话是新档会话」且（从未永恒过 或 自动器未解锁）才放行 |
| `:900-946` | `_adoptEternityAutobuyerIfNeeded()`：幂等把 `player.auto.eternity.isActive = true` 写回；条件 = (新档会话 **或** 已采纳) + 总开关未关 + 当前为 false + 自动器已解锁；首次采纳还会把结算模式改成 `X_HIGHEST ×10`（R107 P0） |
| `:695-700` | EC 自动进入同源门禁：`isActive !== true && !bootstrap && Player.canEternity` → 不自动进 EC |
| `:141-186` | `active`：受 `player.auto.autobuyersOn`、挑战中、Pelle 约束 |
| `:1195-1236` | 永恒层经济 `tick()`（买永恒升级 / 时间维度 / TT / 时间研究 / EC）**只受 `active` 约束，不读 `isActive`** |

调度入口：`src/game.js:1132-1137`（`eternityStageAllowed()` 包裹）与 `src/game.js:1147-1148`（`runCycle` 注册 `eternity` / `eternityReset`）。

受托管自动购买器总账：`src/core/oreki-managed-autobuyer-state.js:32-35` `MANAGED_KEYS` **不含 eternity**（只管 dim1-8 / tickspeed / dimboost / galaxy / sacrifice / crunch / ipmult），`:220-239` 两道闸门（MOD 总开关、`autobuyersOn === true`）。⇒ `auto.eternity.isActive` 在 Web 上**只由** `oreki-eternity-automation.js` 与玩家 UI 写。

### 2.3 四个子问题的回答

**(a) Reality 后自动永恒是否继续？**
- 新档新会话：**继续（PASS）**。真实运行证据：R107 跑次 `eFreshSession=true`、`eAdopted=true`，每次 reality 后 7 个采样点 off → 随后 on（见 §1.3 表）。机制 = `_adoptEternityAutobuyerIfNeeded()`（`:900-946`）把开关写回；eternities<100 期间由 `_eternityBootstrapActive()`（`:894-898`）兜底放行。
- 载入已有进度存档：**不继续（逻辑级 FAIL）**。`_sampleFreshSession()`（`:878-883`）在会话首帧采样 `eternities<1`，载入存档时为 false 并**永久缓存**；`_eternityAutobuyerAdopted` 是**会话内**标记，刷新页面即丢失 ⇒ reality 把开关翻 false 后，`:906` 直接 return，`:960` 门禁 return false。诊断断言：
  ```
  PASS  2c 载入存档 + reality 后 isActive=false → MOD 永恒门禁 return false  <= tickEternity=false calls=0
  PASS  2d 载入存档：isActive 不会被 MOD 自动补回  <= isActive=false
  ```

**(b) 总开关关闭是否立即停止？**
**是（PASS）**。`autobuyers.js:131` 当帧 return；MOD 侧 `oreki-eternity-automation.js:178` / `oreki-managed-autobuyer-state.js:229-239` / 各模块均 fail-closed。断言：`PASS 2f 原版总开关 autobuyersOn=false → 永恒门禁立即 return false <= calls=0`。

**(c) 用户手动关闭是否被尊重？**
**基本是（PASS），但有一处边界**：
- 载入存档 + 玩家手动关 → 门禁立即拦（`:960`），且不会自动补回（`:906` 挡住）—— 断言 `2d` 与 R101 P0 语义一致（`docs/FACTS.md:9981` 的反向回归）。
- 玩家手动打开 → 立刻放行（断言 `PASS 2e`）。
- **边界**：一旦 `_eternityAutobuyerAdopted === true`（MOD 本会话采纳过），`:906` 就允许非新档会话也走接管，`:912-943` 会在「已解锁 + 开关为 false」时**再次写回 true**。若玩家在采纳之后手动关闭，下一次 reality 后 MOD 会把它重新打开 —— 这是与 Android R113-01 相同的有意取舍（否则 realities 冻结），但严格说不是「完全尊重手动关闭」。

**(d) 是否存在与 Android 相同的「单一开关状态阻断经济操作」？**
**存在同类，但放大面明显更小**：
- 被阻断：① MOD 主动永恒（`:960`）；② 自动进入 EC（`:695-700`，仅在 `canEternity === true` 的时刻）。
- **不被阻断**：永恒层经济 `tick()`（买永恒升级 / 时间维度 1~8 / TT / 时间研究 / 膨胀研究），只受 `active` 控制（`:1202`），不读 `isActive`。断言：`PASS 2g 载入存档 + isActive=false → 永恒层经济 tick() 仍运行 <= tick()=object:dims,tt,upgrades,studies,dilation,ec`。
⇒ Android P0 里「TT/TD/TS 全停」的放大效应在 Web 不存在；Web 的失效面是「永恒结算停 + EC 自动进入在 canEternity 真时停」。

### 2.4 跨端（与 Android）语义差异（值得登记）

| 语义 | Android | Web |
|---|---|---|
| 门禁放行中的「已采纳」条款 | `OrekiAutoEternityGate.kt:110-117` `bootstrapActive()` **第一句就是** `if (adoptedInSession) return true;` | `oreki-eternity-automation.js:894-898` `_eternityBootstrapActive()` **没有** adopted 条款 |
| reality 后重开开关 | `OrekiStageAuto.kt:2063-2075`（adopted 分支无条件重开） | `:900-946`（要求 新档会话 或 adopted；解锁后才写） |
| 采纳标记持久性 | 会话内 `@Volatile`（同样不落盘） | 会话内字段 `_eternityAutobuyerAdopted`（同样不落盘） |

⇒ Web 少了 Android R113-01 的「adopted ⇒ bootstrap 恒放行」这一条；在新档会话里被「采纳写回」掩盖，所以没暴露；**载入存档路径上两端都缺恢复链**，但 Android 有 adopted 兜底，Web 连这一步都没有。

---

## 3. 任务 3：Web 是否存在同类真实缺陷？是否需要改？

### 3.1 判定

- **Android 本轮 P0 的具体场景（新档 → 第 2 次 Reality → 卡 2）在 Web 新档路径上不复现**：Web 的采纳逻辑会把开关写回 true（真实运行日志 + 模块断言双重证据）。因此**不建议本轮为「复现 Android P0」去改 Web**。
- **但 Web 存在一个同族残余缺陷**（载入已有进度存档 → 下一次 Reality → 门禁永久挡住、无恢复链）：代码 + 真实模块逻辑已验证，**无真实浏览器运行验证**。它不是用户本轮报的现象，属于独立隐患。

### 3.2 最小修改方案（本轮**不实施**，供 Lead 决定；改前需另行授权）

目标：让「原版 Reality/永恒重置把开关翻掉」与「玩家手动关掉」可区分，从而在不破坏 R101 P0 语义的前提下补回恢复链。

**改动点（唯一文件）**：`web/AD-Oreki-Edition/src/core/oreki-eternity-automation.js`

1. `:894-898` `_eternityBootstrapActive()` 首行补上 Android R113-01 同款条款（3 行）：
   ```js
   _eternityBootstrapActive() {
     if (this._eternityAutobuyerAdopted === true) return true;   // ← 新增（对齐 OrekiAutoEternityGate.kt:110-117）
     if (!this._sampleFreshSession()) return false;
     ...
   ```
2. 在 `_adoptEternityAutobuyerIfNeeded()` 内新增「重置边界检测」（不引新 import、不写任何存档字段，约 8 行）：
   - 每帧记录 `player.records.thisReality.realTime`；当它**变小**（Reality 重置把 thisReality 计时清零，`reality.js:666-668`）且此前观察到 `isActive === true`，置会话标记 `_vanillaResetFlippedEternityOnce = true`；
   - 该标记为 true 且 `autobuyersOn !== false` 且自动器已解锁且 `isActive !== true` → 写回 `true` 一次并清标记（等价 Android `eternityAutobuyerAdopted` 分支）；
   - 同时 `_eternityBootstrapActive()` 在标记未消费时返回 true，避免「翻掉 → 解锁前」这段空窗被门禁挡死。
3. 回归：现有 `node scripts/check_eternity_gate.mjs`（87 项）必须保持全过；补充两个新用例（载入存档 + reality 翻开关 → 放行一次；玩家手动关 → 不放行）。

**不建议的改法**：把 adopted 标记写进存档（`player.oreki.*`）——会动存档格式，需走 `ad-save-integrity` 流程，收益不匹配。

### 3.3 本轮结论

- 未改任何 Web 源码；Web 仓库 `git status` 仍为干净。
- 建议：Android 侧 P0 由 Android Agent 修；Web 侧「载入存档恢复链」登记为待办（P2），或在 Lead 明确要求时按 §3.2 实施并跑 87 项回归。

---

## 4. 证据分级（明确区分）

### 4.1 已验证事实（PASS）

1. Web 冻结上游在 Reality 结算时把 `auto.eternity.isActive` 置 false —— 代码链路（`reality.js:643/733` → `autobuyers.js:158-159/150-154` → `eternity-autobuyer.js:105-109` → `eternity.js:257-262` → `eternity-milestones.js:141-144`）+ **真实模块动态执行**（断言 1b）+ **真实运行日志先 off 后 on**（R107 samples）。
2. 新档会话在 Web 上 Reality 后自动永恒会继续 —— R107 真实运行 `eAdopted=true` 且每次 reality 后恢复 `eAutoActive=true`，且断言 2a/2b 复现同一路径。
3. 原版总开关关闭 → 当帧停止（`autobuyers.js:131`、各 MOD 模块 fail-closed），断言 2f。
4. 玩家手动打开 → 门禁放行（断言 2e）；载入存档 + 手动关 → 门禁拦且不自动补回（断言 2c/2d，与 `docs/FACTS.md:9981` 一致）。
5. Web 永恒层经济 `tick()` 不读 `isActive`（断言 2g + `:1195-1236` 代码）。
6. 既有回归 `scripts/check_eternity_gate.mjs` 87 项全过（本轮实跑）。

### 4.2 推断（有代码 + 真实模块逻辑证据，但无真实运行）

1. 「载入已有进度存档 → 下一次 Reality → MOD 永恒门禁永久挡住、无恢复链」在真实浏览器里会造成 EP/realities 停滞（同 Android 症状），但 **Web 既有跑次里没有 `eFreshSession=false` 的样本**（grep 全部 `reports/*.jsonl` 为 0 条），未做真实运行验证。
2. `_eternityAutobuyerAdopted` 采纳后若玩家手动关闭，下一次 reality 会被 MOD 重开（`:906/912-943` 推导），本轮未构造真实用例验证。

### 4.3 未验证（NOT RUN）

1. 真实浏览器（Chrome/Playwright）跑「载入存档 → Reality → 观察 realities 冻结」：**NOT RUN**（本轮限制：不启动长时间 Playwright）。
2. Web 与 Android 在「reality 后 EC 自动进入门禁」上的端到端等价：**NOT RUN**（需双端真实跑次同步采样）。
3. 修改方案的回归验证：**NOT RUN**（本轮不改代码）。

---

## 5. 附：诊断脚本与复跑方式

```bash
cd /home/oreki/AD-Oreki-Unified
node reports/R114-01/agents/web-reality-eternity-switch-check.mjs   # 期望 10/10 PASS，exit 0
cd web/AD-Oreki-Edition && node scripts/check_eternity_gate.mjs     # 期望 87 项 0 失败
```

脚本只 import 真实生产模块并注入最小 `player`/`Currency`/`EternityMilestone` 夹具，不改仓库文件、不写存档、不启动浏览器。
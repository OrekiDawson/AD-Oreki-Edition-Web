# R112-01-W2　Web 端第二个独立 P1 验证与最小修复

| 项 | 内容 |
| --- | --- |
| 任务 | task-3 · R112-01-W2（Web 端第二个独立 P1；Playwright 真实证据 + 最小修复） |
| 执行者 | r112-web2（Web 端独立开发者） |
| 时间 | 2026-11-15 05:59–06:5x（北京时间，周日全天低谷时段） |
| 仓库/基线 | `OrekiDawson/AD-Oreki-Edition-Web` · `origin/main` = `6f45370`（PR #37 合并后）；冻结上游 `5409e320` 未动 |
| 工作树/分支 | `/home/oreki/AD-Oreki-Unified/worktrees/web/r112-web2` · `r112-01/web-p1-2`（`git worktree add` 自 origin/main） |
| 交付 | 提交 `4aa14a3`；**PR #38**（目标 main，单一目标）<https://github.com/OrekiDawson/AD-Oreki-Edition-Web/pull/38> |
| CI | **Web 持续集成 success**（run `43649312672`：classify / Node checks / Mobile Chromium smoke 全 pass，移动 Chromium 实测 `3 passed (13.6s)`）；PR 规模提示 run `43649313324` success |
| 结论 | **P1 FOUND → 已修复 → PR #38（checks 全 PASS）；本轮未部署 oreki.net、未改 Pages、未动 Android/AVD** |

## 1. 一句话结论

现代 UI 侧栏货币的默认档（选项→视觉效果里明确写作「侧栏（现代 UI）: 最新资源」）**只在页面加载那一刻解析一次**：
新档从反物质起步后，真实解锁无限点数/永恒点数/现实机器都不会让侧栏切换，**只有刷新页面才会变成最新资源**。
根因是 `player` 不是 Vue 响应式对象、且组件在 `created` 阶段提前求值过一次 computed，导致 `resource` computed 永久命中首次缓存。
已用 8 行有效代码的最小修复解决（把「最新可用资源 id」同步进响应式字段，只在真实解锁新资源时触发重算），
并新增 Playwright 回归用例：**修复前 1 failed / 修复后 3 passed（CI 复现同样结果）**。

## 2. 前置核对（真实输出）

- `git fetch origin --prune`；`origin/main` = `6f45370fbcbf111e7fae9e69fdb69ddca4a0eb44`，与任务给定一致。
- 主检出 `web/AD-Oreki-Edition` 在 `feat/r108-01-web-reality-chain`（未触碰其未提交内容）；本轮在 `worktrees/web/r112-web2` 新建独立 worktree。
- `gh run list --limit 10`：最近 10 条全部 `completed/success`，最新 main push Run `43629514366`。
- 环境：Node v26.13.0 / npm 11.20.0 / Playwright **1.65.0** / Chromium **158.0.8127.18**；
  本地静态服务器（动态端口，真实 ES 模块）＋ Pixel 7 手机视口 **412×915**、DPR 2.625、`isMobile`+`hasTouch`、Android Chrome UA；
  全新 browser context（无存档），默认 10000×、统一自动节拍 10 s。
- 约束遵守：只真实点击/输入；不写任何 player 进度字段；不改游戏时间源；不部署；不碰 AVD/Pages。

## 3. P1：侧栏「最新资源」不随真实解锁刷新（GUI 实时更新缺陷）

### 3.1 症状（真实运行证据）

确定性三阶段探针（同一上下文顺序采集，`probe2.mjs`）：

| 时刻 | 真实状态 | 侧栏应有 | 修复前实际 |
| --- | --- | --- | --- |
| T0 新档（未首次无限） | `availableIds=[2]`（反物质） | 反物质 | 反物质（正确） |
| T1 首次无限真实结算后（inf=1、IP=9，**未刷新**） | `availableIds=[2,3]`、latest=3 | 无限点数 | **仍是反物质（resolvedId=2）** |
| T2 手动 `$recompute('resource')`（根因验证） | 同上 | 无限点数 | 仍是反物质 —— 连强制重算兜底都没接上 |

补充 90 s 连续采样（10000× 新档自然推进到 et=5，900 个样本）：侧栏名称**只有 1 个取值（反物质）**，
而同期 `PlayerProgress.eternityUnlocked()` 已为 true、可用资源已含 3/4/5；即整局会话侧栏都停在开局资源。
反向对照：**刷新页面后立刻正确显示最新资源**（组件重新挂载）——「刷新前/后不一致」即缺陷现场。

### 3.2 根因（读码 + 运行时内省）

`src/components/ui-modes/modern/ModernSidebarCurrency.js` 旧实现把「最新解锁资源」解析放在 computed 里直接读
`e.isAvailable()`（即 `player` 解锁状态）。而：

1. `player` 是普通对象（`src/core/player.js` 直接给 `window.player` 赋值；`src/core/ui.js` 的
   `ReactivityComplainer` 明确要求它**不能**变成 Vue 响应式）⇒ computed 读它不会建立响应式依赖；
2. `sidebarID` 默认恒为 0，赋同值不会让 computed 失效；
3. `src/core/ui.js` 全局 mixin 在 `created` 里**先调用一次 `update()`**（`ui.js:22`），该次求值发生在
   `makeRecomputable()`（`ui.js:33/79-85`）包装 computed getter 之前，所以 `$recompute('resource')` 也无法失效它
   （运行时内省：`_computedWatchers.resource.getter` 已被包装，但该 watcher 从未在包装后求值）。

⇒ computed 永久命中第一次缓存。上游对照：冻结基线 `5409e320` 的 `ModernSidebarCurrency.vue` 与旧实现逐字相同
（上游继承缺陷，非 MOD 回归）；本次按「只做 MOD 自身 P1」修复，不改基线、不整包移植。

### 3.3 最小修复（`src/components/ui-modes/modern/ModernSidebarCurrency.js`，+27/-4，含注释）

- `data()` 增加响应式字段 `defaultResourceID: 2`（默认档实际解析到的资源 id）；
- `resource` computed 只读响应式字段：`sidebarID === 0 ? defaultResourceID : sidebarID`；
- `update()` 每帧把「当前真实可用资源里的最大 id」写入 `defaultResourceID`（只有真的解锁新资源才赋值 → 才触发重算）；
- 不改存档字段/资源定义/显示格式/样式，不新增定时器；显式选择档（`sidebarID !== 0`）语义完全不变。

### 3.4 修复前后 A/B（同口径真实运行）

| 项 | 修复前 | 修复后 |
| --- | --- | --- |
| T1 首次无限后 `resolvedId` / 显示名 | 2 / 反物质 | **3 / 无限点数** |
| 90 s 采样侧栏名称取值数 | 1（恒反物质） | 随解锁变化 |
| 新增回归用例 `.github/tests/sidebar-resource-live.spec.mjs` | **1 failed**（10 s 内 resolvedId 恒 2，而 latestAvailableId=3） | **PASS** |
| `npx playwright test --config=.github/playwright.config.mjs` | — | **3 passed（本地 6.8 s；CI 13.6 s）** |

## 4. 定向验收（真实移动 Chromium，任务指定四区）

脚本 `reports/R112-01/web2/accept-r112-web2.mjs`（真实新档 + 真实 UI 点击/输入 + 状态断言，未写任何 player 字段）：
**42/42 PASS，pageerror 0**（`accept-final.log` / `evidence/accept-result-final.json`）。

| 区域 | 关键覆盖 | 结果 |
| --- | --- | --- |
| S1 自动购买器（17/17） | 面板 7 行实时数据；MOD 总开关「启用↔关闭」即时生效并写 localStorage；关闭后 8 s `actionCount/attemptCount/lastBeatAt` 全冻结、原版 `player.auto.autobuyersOn` 不变；1 秒间隔 UI/存储即时一致；开启后 8 s 内真实进度（无限次数 5→7、IP→3.9e10）；面板阶段/目标行来自真实 `debugState`；1 秒间隔下真实点击购买 → `manualClickCount+2`、让路 `remainSec=60`、让路窗口内 actionCount 冻结；阶段感知 `eternityStageAllowed === (infinityUnlocked && break)`；et=0 时无永恒层任务/页签；导出存档文本自校验 | **17/17 PASS** |
| S2 GUI 实时更新（6/6） | 6 s × 26 次 DOM/状态采样：顶栏反物质 26/26 互不相同、IP 文本刷新、侧栏数值 4 种取值、存档计时 5.61→11.54 s 递增；侧栏「最新资源」修复后断言 resolvedId=3 / 名称=无限点数 | **6/6 PASS** |
| S3 存档（13/13） | 自动化设置 UI 修改 → 刷新后 `enabled=true/interval=1` 保持；真实 UI 导出存档并自校验；写入后重载：阶段/无限次数/累计反物质不回退、页签门禁一致；全新上下文真实 UI 导入（弹窗解析出真实存档信息并确认）；导入后再重载与导出基线的阶段/资源不回退 | **13/13 PASS** |
| S4 阶段门禁（6/6） | 新档 220 s 窗口每 200 ms 采样：infinity/eternity/reality 页签可见性全程严格等于真实永久解锁标志；**首次永恒 74.9 s 真实结算（et=5）时永恒页签才出现**；realities=0 期间现实页签全程不可用；150 个 pre-eternity 转换样本无「未结算先出页签」违规 | **6/6 PASS** |

修复前后门禁/自动购买器行为未变化（本次改动只涉及侧栏货币显示层）。

## 5. 交付物与改动

1. `src/components/ui-modes/modern/ModernSidebarCurrency.js`：+27/-4（含根因注释），修复「最新资源」档实时解析。
2. `.github/tests/sidebar-resource-live.spec.mjs`：新增 69 行 Playwright 移动端回归用例（真实首次无限 + DOM/状态断言，不写存档）。
3. `reports/R112-01/web2/REPORT.md`：仓库内证据报告。
4. 提交 `4aa14a3` → 分支 `r112-01/web-p1-2` → **PR #38**（`base=main`，单目标，3 文件 +215/-4）。

**CI（本 PR）**
- `Web 持续集成` run **43649312672**：classify pass（7 s）/ Node checks pass（16 s）/ **Mobile Chromium smoke pass（49 s，3 passed 13.6 s）**；
- `PR 规模与高风险范围自动提示（非阻断）` run **43649313324** pass。
- PR 状态：OPEN；Required Checks 全 PASS（未合并，等待 Lead 决策）。

## 6. 边界与未做（如实）

- **未部署 oreki.net、未改 Pages 仓库、未动 Android/AVD**（任务边界）；冻结上游 `5409e320` 未动。
- 真机 Android Chrome / AVD 复验：**NOT RUN**（本轮用 Playwright 手机视口 + 触控替代）。
- 侧栏资源「选择下拉」在探针中实测会随解锁刷新（未复现同类缺陷），故未扩范围修改；其余设置项未逐项做刷新实时性矩阵，记 **NOT RUN**。
- 未发现需要新增/调整的 Android-Web 行为差异。
- PR 未合并、未部署：合并与发布由 Lead 按门禁决定。

## 7. 证据路径（本机）

仓库内：`worktrees/web/r112-web2/reports/R112-01/web2/REPORT.md`

原始证据（7 MB，按证据分层规则不入库）：
- 验收：`reports/R112-01/web2/accept-final.log`、`accept-result.json`、`evidence/accept-result-final.json`、`accept-r112-web2.mjs`
- P1 A/B：`evidence/probe2-PREFIX-sidebar.json`（修复前 T1 resolvedId=2）、`evidence/probe2-sidebar.json`（修复后 T1 resolvedId=3）、`evidence/probe1-samples.json`（90 s 采样）
- 回归用例 A/B：`evidence/spec-prefix-fail.log`（1 failed）、`evidence/spec-postfix-pass.log`（3 passed）
- 截图：`evidence/probe2-T1-stale-sidebar.png`、`evidence/probe2-T2-after-recompute.png`、`evidence/s2-01-gui-live.png`、`evidence/s4-01-first-eternity.png`、`evidence/s1-01-switch-off.png`、`evidence/s1-02-manual-hold.png`、`evidence/s3-02-import.png`

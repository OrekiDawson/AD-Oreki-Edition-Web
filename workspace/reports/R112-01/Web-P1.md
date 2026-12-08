# R112-01-W　Web 端独立 P1 验证与最小修复

| 项 | 内容 |
| --- | --- |
| 任务 | task-2 · R112-01-W（Web 端独立 P1 验证与最小修复） |
| 执行者 | r112-web（Web 端独立开发者） |
| 时间 | 2026-11-15 02:26–03:0x（北京时间，周日低谷时段） |
| 仓库/基线 | `OrekiDawson/AD-Oreki-Edition-Web` · `origin/main` = `09d513f`（冻结上游 `5409e320` 未动） |
| 工作树 | `/home/oreki/AD-Oreki-Unified/worktrees/web/r112-web`（`git worktree add`，分支 `r112-01/web-p1`） |
| 结论 | **P1 FOUND → 已修复 → PR #37（目标 main），全部 Required Checks PASS，MERGEABLE/CLEAN，未合并、未部署** |

## 1. 一句话结论

Web 手机视口下，右上角通知条会盖住 HowToPlay 的「?（玩法说明）」「i（信息）」悬浮按钮，点击被通知吃掉（默认 10000× 新档实测遮挡率 40%）——已用**仅窄屏 CSS** 的最小修复解决，并新增 Playwright 回归用例（修复前 FAIL / 修复后 PASS），PR #37 的 Node checks 与 Mobile Chromium smoke 全部 PASS。

## 2. 前置核对（真实输出）

- `origin/main` 与任务给定一致：`09d513f07fe720b1d28e7f241fea084e19798638`（R111-01 合并后）；未动上游冻结基线 `5409e320`。
- 原仓库主工作树干净（在 `feat/r108-01-web-reality-chain`），未覆盖其未提交内容；本轮新建独立 worktree。
- `gh run list --limit 10`：最近 10 条 web/PR Run 全 `success`，最新 main Run `43605224696`。
- `gh issue list` / `gh pr list`：0 个 open issue、0 个 open PR（无既有 PR 冲突）。
- 环境：Node v26.13.0 / npm 11.20.0 / Playwright 1.65.0 / Chromium **158.0.8127.18**；本地 `node serve.mjs 8123` 真实 ES 模块加载。

## 3. 冒烟验收（真实浏览器，默认设置，全新 browser context）

| 场景 | 结果 |
| --- | --- |
| 加载 + 开始新局 | **PASS**（loading 消失、#ui 渲染、pageerror 0；t0+3.3 s 首次无限） |
| GUI 数值随 tick 更新 | **PASS**（120 ms×8 次采样，顶栏反物质 8/8 互不相同） |
| 自动购买器开关 | **PASS**（暂停 → autobuyersOn true→false、4 s 内 infinities/IP 冻结 1→1/10→10；恢复 → 1→2） |
| 关键按钮可点 | **PASS**（真触控 tap：`买到 10 个`、`购买最大数量（M）` 均产生真实维度/AM 变化；412/360/320 三档可见控件中心命中自身、无横向溢出） |
| 阶段显示 | **PASS**（首次无限前仅 维度/选项/统计数据/成就/自动化 可用；t0+3.3 s 后出现 挑战/无限；永恒页签仅在 et=5 真实结算后出现；240 s 内 realities=0 → 现实页签始终不可用） |
| 240 s 连续跑次（234 采样） | **PASS**（pageerror 0；UI 文本无 NaN/undefined/[object；scrollWidth==innerWidth） |
| 窄屏右上角「?」「i」可点性 | **FAIL → 已修复**（见 §4） |

## 4. P1：通知条盖住右上角「?」「i」悬浮按钮（按钮可见不可点）

**症状（修复前，真实运行）**
- `#notification-container` = `absolute; top:0; right:0; z-index:1000`，通知逐条从 y≈0 往下堆；
  HowToPlay 的「?」（y 45~93）与「i」（y 96~144）为 `right:2rem` 的 48×48 悬浮按钮，同处右侧竖带。
- 通知条 `pointer-events:auto` ⇒ 点按钮实际命中的是通知（=关闭一条通知），按钮收不到点击。
- 量化：10 s（20×500 ms）采样平均 **2.55 条通知在屏**；「?」「i」被遮挡各 **8/20 = 40%**。

**确定性 A/B（同一会话内 addStyleTag 还原修复前规则；冻结主循环避免消息弹窗干扰；真实 notify + 真实触控）**

| 判据 | 修复前 | 修复后 |
| --- | --- | --- |
| 2 条通知时「?」中心命中元素 | `DIV.o-notification.o-notification--success`（不是按钮） | `DIV.o-tab-btn.l-help-me`（按钮本身） |
| 通知容器几何（412 视口） | right=0px / max-width≈354px（通知 x 303~406 盖住按钮 344~392） | right=80px / max-width=322px（通知右缘 332 < 按钮左缘 344） |
| 触控 tap「?」 | 未打开玩法说明，通知 2→1（点击被通知吃掉） | 打开玩法说明（`Modal.h2p.isOpen=true`），通知 2→2 |

**根因**：上游继承的通知条位置 + MOD 窄屏适配遗漏。MOD 在 R36/R51 已修过「通知容器遮挡大坍缩按钮」（pointer-events:none）与「教程/工具弹窗被通知遮挡」（z-index 1001），但这两个悬浮按钮没做同类处理。

**修复（最小、单文件、仅窄屏）**：`public/stylesheets/oreki.css` +31 行
- 仅 `@media (max-width: 900px)`：`.l-notification-container` 右边界 0 → `right:8rem`（本页 1rem=10px，按钮竖带占右侧 68px → 留 12px 净空）；`max-width` 86vw → `calc(100vw - 9rem)`（左缘仍留 10px）；子项 `max-width` 同步同一算式（防 320px 档 76vw 反向溢出）。
- 不改通知内容/条数（MAX_VISIBLE=4）/时长/点击关闭行为/z-index；**桌面（>900px）布局零改动**（实测 1280 档容器仍 right:0）。

**修复后验证（全部真实运行）**
- 新增回归用例 `.github/tests/notification-icon-hit.spec.mjs`：真实 notify 造 4 条长寿命通知 + `elementFromPoint` + 真触控 tap「?」→ 本地 `npx playwright test` **2 passed**（含既有 web-smoke）。
- **反向验证用例有效性**：临时还原修复前 CSS 跑同一用例 → **FAIL**（断言「?」被 `DIV.o-notification` 遮挡），随后恢复修复。
- 320/360/412/768 四档：「?」「i」中心命中均为按钮自身、`scrollWidth == innerWidth`、通知左缘 ≥10px；通知仍可点击关闭（子项数 -1）；4 条通知下不遮挡任何可见按钮中心。桌面 1280 档未变。

## 5. CI / PR

| 项 | 值 |
| --- | --- |
| PR | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/pull/37 （base `main`，1 commit `c77126f`） |
| Web 持续集成 Run | https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43628557130 |
| Node checks | **pass** 19s |
| Mobile Chromium smoke | **pass** 55s（含新增 notification-icon-hit 用例） |
| Decide whether PR changes require browser smoke | **pass** 8s |
| PR 规模/风险提示（非阻断） | **pass** 6s（Run https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/43628556981 ） |
| 合并状态 | `MERGEABLE` / `CLEAN`；**未合并、未部署**（等 Lead 决定） |

PR 改动：`public/stylesheets/oreki.css`(+31) · `.github/tests/notification-icon-hit.spec.mjs`(+100，新) · `reports/R112-01/web/REPORT.md`(+80，新)。无二进制、无大日志、无存档/Token。

## 6. 边界与未覆盖项（如实记录）

- 桌面（>900px）同样存在通知条与右上角图标的几何重叠（图标 20×20、容器 right:0）；本轮按「窄屏移动端 P1」范围**只修 ≤900px，桌面 NOT FIXED（有意）**，留作后续评估。
- 真机 Android Chrome / AVD：**NOT RUN**（按任务边界不使用 AVD；用 Playwright 手机视口 + 触控替代）。
- 部署 oreki.net / Pages 仓库 / Android 仓库：**NOT RUN**（任务明文禁止，本轮零触碰）。
- 永恒/现实/天神/佩勒层、存档导入导出、离线结算：**NOT RUN**（非本次修复范围）。
- 未提交任何大日志、Trace 或截图原图；原始证据留在本地（见 §7）。

## 7. 证据索引（本地，未入库）

| 证据 | 路径 |
| --- | --- |
| Web 仓库报告（随 PR 提交） | `worktrees/web/r112-web/reports/R112-01/web/REPORT.md` |
| 回归用例 | `worktrees/web/r112-web/.github/tests/notification-icon-hit.spec.mjs` |
| A/B 几何与点击判据（JSON） | `.tmp/r112-web/probe13.json`（before/after 两场景命中元素、容器几何、tap 结果） |
| 五档宽度回归（JSON） | `.tmp/r112-web/probe14.json` |
| 真实游玩遮挡采样（JSON） | `.tmp/r112-web/probe10.json`（20 采样：平均 2.55 条、遮挡 8/20） |
| 240 s 真实跑次采样（JSON） | `.tmp/r112-web/run1.json`（234 采样、里程碑、pageerror） |
| 修复前/后截图 | `.tmp/r112-web/evidence/r112-{before,after}-{2,4}toasts.png` |
| CI 失败→通过 Trace/截图 | `worktrees/web/r112-web/test-results/`（本地临时，未入库） |

复现命令（本地）：
```bash
cd /home/oreki/AD-Oreki-Unified/worktrees/web/r112-web
npm ci
npx playwright test --config=.github/playwright.config.mjs   # 2 passed
# 反向验证：临时把 oreki.css 的窄屏通知规则还原为 right:0/max-width:86vw 再跑本用例 → FAIL
```

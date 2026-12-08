# R113-01 · Web 独立 P1：桌面/平板通知条遮挡「?」「i」悬浮按钮（R112 未修桌面补全）

| 项 | 值 |
| --- | --- |
| 执行者 | web-p1（R113-01 Web P1 teammate） |
| 时间 | 2026-11-15 09:20–09:4x（UTC+8，周日全低谷） |
| 仓库 | `OrekiDawson/AD-Oreki-Edition-Web`（冻结上游 `5409e320` 未动） |
| 开发起点 | `origin/main` = `1d64e2f` |
| 工作树/分支 | `worktrees/web/r113-web-p1` / `r113-01/web-p1` |
| 最终提交 | `6ab8125`（主改动 `0426e77`） |
| PR | **#39** <https://github.com/OrekiDawson/AD-Oreki-Edition-Web/pull/39>（base `main`，**未合并**，等 Lead 决策） |
| CI | `Web 持续集成` run **43663646544** = success（classify pass / Node checks pass 17s / **Mobile Chromium smoke pass 48s**）；PR 规模提示 run **43663646758** = pass |
| PR 状态 | `MERGEABLE` / `CLEAN`，Required Checks 全 PASS |
| 结论 | **P1 FOUND → 已修复 → 回归 PASS**；未部署、未碰 Android/AVD/签名 |

## 一句话结论

R112-01 只修了手机（≤900px）的通知条遮挡并把桌面记为「未修（有意）」；本轮实测确认 **1280×800 / 1024×768 下 4 条通知在屏时，HowToPlay 的「?」「i」按钮中心命中的是通知条**，真实点击只会关掉通知、玩法说明打不开（按钮可见不可点）。已用仅 >900px 生效的 3 行 CSS（`right: 4.4rem`）修复，新增 2 条桌面/平板 Playwright 回归用例；`npx playwright test` **5 passed**，还原修复前该用例 **2 failed**；360×800 / 392×676 手机视口回归 **26/26 PASS**（pageerror 0）。

## 复现 → 修复 → 回归（真实 Chromium）

| 判据 | 修复前 | 修复后 |
| --- | --- | --- |
| 1280 通知容器 `right` / rect | `0px` / 1144..1270 | `44px` / 1100..1226 |
| 1280「?」中心命中 | `o-notification` | `DIV.o-tab-btn.l-help-me [?]`（按钮自身） |
| 1280 真实点击「?」 | 通知 4→3，H2P 未打开 | 通知保持 4，`Modal.h2p.isOpen=true`，16 页签 |
| 1024 同上 | 通知 4→3，H2P 未打开 | 通知保持 4，H2P 打开，16 页签 |
| 412 手机 | `right:80px`、命中按钮、H2P 打开 | 完全一致（无变化） |
| Playwright 套件 | 桌面用例（新）2 failed | **5 passed（14.0s）** |
| 反向验证 | — | 还原修复前 CSS → 新用例 2 failed（用例有效） |

手机视口回归（360×800、392×676；Android Chrome UA + `isMobile`/`hasTouch` + 真实触控）：启动、GUI 实时数值、启动弹窗关闭、「?」「i」命中、通知容器 `right=80px`（R112 窄屏规则未变）、玩法说明开关、抽屉导航、无横向溢出、pageerror 0 → **合计 26/26 PASS**。

## 改动（最小必要）

- `public/stylesheets/oreki.css` **+18 行**（含 11 行注释）：`@media screen and (min-width: 901px) { .l-notification-container { right: 4.4rem } }`。
- `.github/tests/notification-icon-hit-desktop.spec.mjs`（新，114 行）：1280×800 / 1024×768 真实点击「?」必须打开 H2P 且不消耗通知。
- `reports/R113-01/web/REPORT.md` + `evidence/`（关键 JSON 与修复前后截图；未提交 Trace/录屏）。

## 未完成 / 边界（如实）

- 真机 Android Chrome / AVD：**NOT RUN**（按任务边界不碰 AVD）；使用 Playwright 手机视口 + 触控替代。
- oreki.net / Pages 部署：**NOT RUN**（由 Lead 统一决定）。
- Android 仓库、AVD、签名、密钥：零触碰。
- 桌面通知条仍会临时盖住页面右侧内容（上游 z-index 设计），本轮只修「按钮可见不可点」的功能性遮挡。

## 证据路径

- 仓库内：`worktrees/web/r113-web-p1/reports/R113-01/web/REPORT.md` 与 `evidence/`（含 A/B 截图、探针 JSON、手机回归 JSON）。
- 本机脚本：`/home/oreki/AD-Oreki-Unified/.tmp/r113-web/scripts/{probe-toast,regress-mobile,toast-shot}.mjs`（复制到工作树内可复跑）。
- 本机原始证据：`/home/oreki/AD-Oreki-Unified/.tmp/r113-web/{toast,toast-after2,regress,scan1,h2p}/`。

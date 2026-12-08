# R117-01-01b / R117-01-03：Web Playwright 首轮 Bug 检查与自动购买器托管核对

- 所属 Goal：R117-01
- 负责人：web-test（Web Agent）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/web/r117-01`（分支 `r117-01/web-parity`，基于 origin/main 56e6cf2 = PR #57 合并后）
- 优先级：P0（首轮检查）/ P1（托管对齐）
- 独占资源：本地 Web 服务端口（自选 4000–4999 中空闲端口）+ Playwright 浏览器上下文；**不得占用 AVD**

## 0. 环境事实（2026-11-17 18:20 已核实，务必以此为准）

- 真实项目根：`/home/oreki/AD-Oreki-Edition`。旧文档里的 `/home/oreki/AD-Oreki-Unified/...` **已不存在**；本机目录已迁移为中文名：
  - Android 主仓：`/home/oreki/AD-Oreki-Edition/Android`（origin=AD-Oreki-Edition-Android，main=e64e7944d）
  - Web 主仓：`/home/oreki/AD-Oreki-Edition/Web`（origin=AD-Oreki-Edition-Web，main=56e6cf2）
  - 工作树：`/home/oreki/AD-Oreki-Edition/工作树/{android,web}`
  - 管理仓（任务/报告）：`/home/oreki/AD-Oreki-Edition`（origin=AD-Oreki-Unified）
- Lead 已于 18:20 手工修复全部 51 个 Android、19 个 Web 工作树的 git 链接；**禁止再执行 `git worktree prune` 或删除任何 `工作树/` 子目录**。
- AVD：`emulator-5554` 已运行（android-37.0，x86_64，API 37）。**本机只有这一个 AVD，任何时刻只允许一个 Agent 占用**；不归属你的 AVD 任务不得安装/启动/清数据。
- 现有可用 APK：`工作树/android/r115-p0-gate/build/r116-03-v9/r8off/app-release.apk`（SHA-256 `b5981c9d29f62e965d8ab31a32ddb0b2d99f956b5fc363db0442d4d495ee2d22`，81,587,971 字节，由 PR #169 HEAD 43cc589dd 构建）。
- Android AGP 构建入口（在 Android 工作树内）：
  `bash scripts/agp/r109_build_ab.sh --jar /home/oreki/private-staging/r113-leaffix4-tools/out/agpdex2/game-hybrid-sig.jar --variant off --outdir build/<名字>`
  产物在 `build/<名字>/r8off/app-release.apk`，同目录有 `metrics.json`、`build.log`。
- 包名 `com.oreki.antimatterdimensions`，versionCode 30210002，versionName 3.21.0。
- PR #169（分支 `r116-01/eternity-hold`，HEAD 43cc589dd）：checks 全绿、mergeable，但仍有 **3 条未解决 Kody review thread**，因此 mergeStateStatus=BLOCKED。**未经 Lead 允许不得合并、不得强推**。
- 严禁：`git reset --hard`、强推、删除他人分支/工作树、修改其他 Agent 独占文件、在未验证时写 PASS。
- 提交信息用简体中文；改动只在分配给你的工作树与你负责的文件。



## 1. 环境准备

1. Web 仓库无独立 playwright 配置，历史上用 `node scripts/*.mjs` 定向测试。先执行 `npm ci`（若 `node_modules` 缺失）并确认 `@playwright/test` 与 Chromium 可用（`npx playwright install chromium` 仅在缺失时）。
2. 启动服务：`node serve.mjs`（或仓库既有方式），记录端口；只用本工作树，不碰 `/home/oreki/AD-Oreki-Edition/web/_deploy`（线上部署副本，禁止直接修改）。
3. 移动视口：Playwright Chromium，`viewport 412x915`、`deviceScaleFactor 2.625`、`isMobile true`、`hasTouch true`，UA 用 Android Chrome。

## 2. 首轮检查（R117-01-01b）

- 冷启动：页面 load 是否成功、有无 console error / pageerror / 未捕获异常；截图首屏。
- 首次无限 → 打破无限 → 首次永恒 → 首次现实各阶段：入口是否按真实条件出现（**重点：打破无限后是否提前出现永恒入口**）。
- 自动购买器：新档是否真实购买（资源/价格变化），关闭 MOD 总开关后是否立即停止；调度器 Tick（1s/5s）下 GUI 是否同步；手动改受托管配置后下一 Tick 是否恢复、不闪烁。
- 存档写入 → 刷新页面 → 读档一致性。
- 页面切换、滚动、按钮点击是否正常（手机视口）。
- 与 Android 相同进度下的行为差异：Android 侧结论由 Lead 转交，先记录 Web 侧独立事实。

## 3. 自动购买器托管核对（R117-01-03）

以 PR #57 实际合并内容为起点，核对：
1. 调度器是否是策略/启停/间隔/目标/恢复时机的唯一权威；
2. 有效 Tick 与调度器节奏一致（1–60 秒），无第二套独立调度链；
3. 玩家手动关闭/修改受托管配置后，下一有效 Tick 按真实阶段目标恢复，不抢操作、不闪烁；
4. 关闭 MOD 总自动化后立即停止托管与购买，不消费新 Tick；
5. 只执行真实合法的原版购买/结算，不伪造日志/货币/挑战完成；
6. 保留原版冷却、一次性释放、重置窗口与玩家操作优先级；
7. 大坍缩/永恒模式、阈值、次数、间隔与 GUI 与 Android 定稿一致；
8. 区分“玩家可选配置”与“MOD 托管目标配置”。
产出：双端差异清单 + 当前可安全修复项（可改代码则在本分支最小修复并补 node 定向测试；不能确定 Android 侧语义的先记录差异，不猜测）。

## 4. 交付

- `/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/web-test.md`：问题表（编号 R117-01-01b-NN）、证据（截图/日志路径）、修复项与测试结果、双端差异清单、状态 PASS/FAIL/BLOCKED/NOT RUN。
- 证据目录 `/home/oreki/AD-Oreki-Edition/reports/R117-01/evidence/web/`。
- 若改代码：commit（简体中文）+ push 到 `r117-01/web-parity`，并告知 Lead 是否要开 PR。

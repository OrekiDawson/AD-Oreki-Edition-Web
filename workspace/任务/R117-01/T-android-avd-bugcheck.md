# R117-01-01a：Android AVD 新档首轮 Bug 检查

- 所属 Goal：R117-01
- 负责人：android-avd（Android 测试 Agent）
- 工作树：只读 `/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate`（不要修改源码）
- 独占资源：**AVD emulator-5554（你独占）**
- 优先级：P0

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



## 1. 目标

用现有 APK `build/r116-03-v9/r8off/app-release.apk` 在 AVD 上建立一个**真实新档**基线，产出可复核的问题表与证据（截图/logcat/存档 JSON）。不做代码修改，不建 PR。

## 2. 步骤

1. 记录环境：`adb shell getprop ro.product.cpu.abi`、`ro.build.version.sdk`、设备型号；记录 APK SHA-256。
2. 安装并清档：`adb install -r <apk>`、`adb shell pm clear com.oreki.antimatterdimensions`。
3. 冷启动：`adb shell monkey -p com.oreki.antimatterdimensions -c android.intent.category.LAUNCHER 1` 或 `am start`；记录启动耗时、首屏截图、logcat 是否有 FATAL/ANR。**必须验证没有启动崩溃**。
4. 新档推进检查（真实游戏内操作，不用内部变量代替界面）：
   - 首次无限时间与入口状态；
   - **打破无限后是否提前解锁永恒层入口/时间维度等未满足条件的页面**（重点，要求截图 + 页面可见性证据）；
   - 自动购买器：新档是否真的购买（观察维度/价格/资源变化），关闭 MOD 总自动化后是否**立即停止**；
   - 调度器 Tick：1 秒/5 秒节奏下 GUI 资源是否同步刷新；
   - 手动改一项受托管配置后，下一次 Tick 是否恢复且不闪烁；
   - 存档写入 → 强制停止 → 重进，状态是否一致（记录 save 的 JSON 关键字段）。
5. 每 60–90 秒采一次状态（截图 + `adb shell dumpsys window` 当前焦点 + 存档 JSON 中关键字段），保存到
   `/home/oreki/AD-Oreki-Edition/reports/R117-01/evidence/android-avd/`。
6. 允许使用 uiautomator dump 做控件树；不要在 AVD 上并发跑其他任务。

## 3. 判定与交付

- 问题表每项：编号（R117-01-01a-NN）、复现环境（AVD/APK SHA/存档来源/源码 SHA）、步骤、预期、实际、日志或截图路径、影响等级（P0 崩溃/无法启动/错误解锁/存档损坏/核心机制失效；P1 自动化失效/GUI 延迟/跨端差异；P2 体验/技术债）。
- 发现 P0 立即在报告中标注并尽快告知 Lead（报告文件先落盘，再在消息里给路径）。
- 状态只能写 PASS / FAIL / BLOCKED / NOT RUN。
- 交付：`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/android-avd.md`（含结论、证据路径、遗留问题）。
- 时间盒：≤ 45 分钟完成首轮，然后**释放 AVD** 并在报告写明“AVD 已释放”。

## 4. 禁止

- 不修改 Android 源码、不建分支、不提交 PR。
- 不安装/启动第二个 AVD；不删除 AVD 数据目录。
- 不伪造时间与结论；未执行写 NOT RUN。

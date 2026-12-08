# R117-01-04：路径迁移后的 AGP 构建可用性与 R8 ON 现状核实

- 所属 Goal：R117-01
- 负责人：agp-r8（独立构建 Agent）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r117-agp`（分支 `r117-01/agp-r8`，基于 origin/main e64e7944d）
- 优先级：高（与游戏 P0 并行，不抢 AVD/签名/他人文件）
- 独占资源：本工作树的 `agp/build` 与 Gradle 缓存写入；**不占用 AVD**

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



## 1. 背景与已核实事实

- 今天 15:21–17:56 之间，本机项目目录被迁移为中文路径（Android 主仓 → `Android`，Web 主仓 → `Web`，worktrees → `工作树`），**旧路径 `/home/oreki/AD-Oreki-Unified` 已不存在**。
- 13:39 构建的 `build/r116-03-v9` 日志里仍是旧路径。迁移后是否还能构建，尚未验证。
- 正式门禁要求：正式生产构建使用 **AGP 9.5.1**；R8 ON 允许作为可切换实验，未完成全链验收前不得默认用于正式 Release。

## 2. 任务

1. **可用性核实（P0）**：在本工作树执行
   `bash scripts/agp/r109_build_ab.sh --jar /home/oreki/private-staging/r113-leaffix4-tools/out/agpdex2/game-hybrid-sig.jar --variant off --outdir build/r117-01-agp`
   记录是否 BUILD SUCCESSFUL、耗时、APK 大小/SHA、DEX 数量、`metrics.json`；若失败，定位**第一个真实根因**（路径、SDK、JDK、Gradle、R8 keep、资源、DEX 合并），最小修复并复现验证。
2. **R8 ON 对照**：`--variant on` 构建，记录大小/成功率；对比 R8 off。若 R8 ON 失败，给出精确 keep/反射/序列化/ABI 根因证据（不得用 `-dontwarn` 或无差别 keep 掩盖）。
3. **迁移现状核对**：读 `docs/AGP_MIGRATION.md` 与 `scripts/build_mod.py` 现状，确认 AGP 链与旧 apktool 链的边界；列出“距离正式 Release 只差什么”，每项给证据。
4. **不动 Android 业务 Kotlin 代码**；如需改构建/脚本，只改本工作树并说明理由。

## 3. 交付

- `/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/agp-r8.md`：命令、日志路径、APK 路径/SHA、耗时、失败根因、修复 diff、R8 对照结论、距离正式发布的门禁差距、状态 PASS/FAIL/BLOCKED/NOT RUN。
- 若产生代码/脚本改动：commit（简体中文）+ push 到 `r117-01/agp-r8`；是否开 PR 由 Lead 决定。
- 构建产物只留在本工作树 `build/`，不要写到 `/tmp` 或他人工作树。

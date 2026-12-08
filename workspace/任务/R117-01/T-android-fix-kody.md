# R117-01-02a：PR #169 三条未解决 Kody 线程修复

- 所属 Goal：R117-01
- 负责人：android-fix（Android Kotlin Agent）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate`（分支 `r116-01/eternity-hold`，HEAD 43cc589dd）
- 优先级：P0（阻塞 PR #169 合并）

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



## 1. 必读

- Android 仓库 `AGENTS.md`（Kotlin 强制、语义化命名、禁止新增 Java/Smali 业务）
- `docs/FACTS.md` 中 REA/反射绑定相关条目（只读）
- PR #169 的 3 条未解决线程（用 `gh api graphql` 读 reviewThreads，isResolved=false）

## 2. 三条真实缺陷（已由 Lead 核实内容）

1. **GameApi.kt:2131** `readGameField` 的回退分支重复执行刚刚失败的 `getDeclaredField/setAccessible`：该路径只在 `gameField()` 返回 null（同一次查找抛异常）时可达，必然再次失败，导致每帧每次失败付两次反射 + 两次异常。修复：`gameField()` 返回 null 时直接 `miss(...)` 并返回 null，删除重复尾部查找。
2. **OrekiStageAuto.kt:1941** 永恒层门禁仍把“比较失败”当“不在永恒层”：`realitiesCmpGate` 经 `GameApi.compareToDouble(...)` 解析到 `mBigDoubleCompareDouble()` 重载，而该重载未获得重试修复，首次解析失败即永久 null → 整局门禁退化为 `!eternitiesZero()`，重现“读取失败被误判错误阶段而停顿”。修复：给 `mBigDoubleCompareDouble()` 及其余重载套用同样的可重试解析（不缓存失败），或让门禁不依赖可空锁存。
3. **OrekiStageAuto.kt:1941（同一 tick 结论不一致）** 门禁把 realities 读失败判为“不在永恒层”拒绝接管，而 `realitiesCmp == null || realitiesCmp > 0` 却判为“已在永恒层”跳过 fast path 并写入 600–1800 秒成长窗口 interval —— 未接管却改写玩家坍缩节奏。修复：抽出**唯一**永恒层判据（例如 `isInEternityLayer()`）并让三处共用，保证同一 tick 对读取失败结论一致（建议 fail-safe 方向与现有代码注释一致，并在提交说明里给出理由）。

要求：先读当前实现与调用点，再最小修复；不要为迎合审查做无关重构；不新增 Java/Smali 业务；注释用简体中文说明原因。

## 3. 验证

1. 静态：`bash scripts/verify_build_contracts.py` 等仓库既有检查（按 AGENTS.md 指定）。
2. 构建：`bash scripts/agp/r109_build_ab.sh --jar /home/oreki/private-staging/r113-leaffix4-tools/out/agpdex2/game-hybrid-sig.jar --variant off --outdir build/r117-01-kody`；确认 BUILD SUCCESSFUL 与 APK SHA。
3. AVD 功能验证：**先向 Lead 申请 AVD**（android-avd 首轮检查结束后释放）。安装新 APK → 真实新档 → 确认首次无限/永恒流程没有回归（至少：无限后能否正常进入永恒、无 FATAL/ANR、自动化仍在跑）。未拿到 AVD 前不得在报告写功能 PASS。
4. 推送：只在该 worktree 分支上 commit + `git push`（快进，不强推）。PR #169 会自动更新。
5. 逐条回复 3 条 thread（说明修复点 + 提交 SHA + 验证证据），然后 **resolve 该 3 条线程**（附证据，不允许批量关闭无关线程）。
6. **不得合并 PR**，合并由 Lead 在 Kody 对新 HEAD 完成审查后执行。

## 4. 交付

- `/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/android-fix.md`：改动文件、根因、修复、构建记录（APK 路径/SHA）、AVD 证据、线程处理状态、遗留风险。
- 状态用 PASS / FAIL / BLOCKED / NOT RUN。

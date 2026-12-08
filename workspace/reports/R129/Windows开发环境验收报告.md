# R129 Windows 开发环境验收报告

- 任务编号：R129（ChatGPT 分配，未自行递增）
- 执行 Agent：豆包工作（主力开发 Agent，Windows 原生）
- 主机：OREKI-DESKTOP（Windows，AMD Ryzen 5 5600G，16 GiB RAM）
- 报告时间：2026-11-25（UTC+8）
- 相关任务书：[R129-Windows双端业务开发与真实通关验收-任务书.md](../../任务/R129/R129-Windows双端业务开发与真实通关验收-任务书.md)
- 工具清单：[项目管理/Windows工具链清单.md](../../项目管理/Windows工具链清单.md)

结论先行：**Windows 工具链与 Android/Web/逆向三线验收已完成，标准 Gradle 完整游戏构建已恢复（Debug/Release 双 PASS），完整游戏 APK 已在 API 37 AVD 完成安装、启动、Tick、存档与重启恢复实测。** 唯一遗留的硬门禁类是 "项目 80 GiB 硬配额尚未落地"（`DISK_QUOTA_BLOCKED`，实际用量 46.0 GiB 未越线），以及 P0 游戏业务主线尚未开始真实工作。

## 1. 阻断解除：`prepareGameJar` 缺少 `build/inputs/game-final.jar`

### 1.1 症状与复现

`.\gradlew.bat :app:assembleDebug` 在 `:app:prepareGameJar` 处失败，提示缺少 `build/inputs/game-final.jar`（证据 `reports/R129/evidence/gradle-assembleDebug-attempt2.log`）。该输入是 R113 J8 混合 JAR 的产物，原在 Linux 侧生成，Windows 迁移后未随仓库带入（属 `.gitignore` 的 `/build/` 范围，不入库）。

### 1.2 检索范围与结论

| 检索位置 | 结果 |
| --- | --- |
| `安卓端`、根仓六目录、`工作树\`、`AD-Oreki-Edition-Preserved`（R128 冻结） | 不存在任何 `game-final.jar` |
| R128 交接记录 | 混合 jar 仅存于已退役 Linux 路径 `/home/oreki/private-staging/r107-tools/out/agpdex2/game-final-r128-hybrid-remapped.jar`，本机无该文件 |
| 历史工作树 `工作树\android\r127-source-recovery-ledger\build\agp-store-policy\` | **存在三份真实中间产物**：`game-hybrid-sig-filtered.jar`、`game-hybrid-sig-prepared.jar`、`game-hybrid-sig-store-policy.jar`，另有 `filter-report.json` / `report.json` / `verify.json` |

### 1.3 复用判定依据（未重复生成）

| 候选 | 类数 | 体积 | SHA-256 |
| --- | --- | --- | --- |
| `game-hybrid-sig-filtered.jar` | 15,322 | 19,408,927 B | `49FBDFDFDF73CE2714C761DEA36DB2B9C26A353A9E162D1D12B08BF15CAE51B3` |
| **`game-hybrid-sig-prepared.jar`（采用）** | **15,344** | **19,662,256 B** | **`54F32AACF03DC99480E286C954E54367F3814B4B57B0944941124A9FEA70F7BB`** |
| `game-hybrid-sig-store-policy.jar` | 13,103 | 18,954,773 B | `691BE9B7A12D73F998AB94D569D5B38B15E7D9700BFC3F026C99E966BBEDF6D6` |

- R107 文档记载 `game-final.jar` 类数为 **15,344**，与 `prepared` 完全一致；`filtered` 少 22 个 `android` 平台类，说明 `prepared` 是"签名回填后、平台类剥离前"的等价来源；`store-policy` 已剥离平台类与签名，属流水线下游，不适合作为 `game-final.jar` 输入。
- 复制到 `安卓端\build\inputs\game-final.jar`，`git check-ignore` 确认命中 `.gitignore` 第 100 行 `/build/`，**不会进入版本库**。
- 该 jar 未修改，未重新跑 enjarify / 未重新全量反编译，符合"找到有效产物直接复用"。

### 1.4 构建等价性核查（如实记录差异）

- `android.jar` SHA-256 本次 `bf1b4387cc7ca94fc6ef684f040d9d16fbf16248e181819f020736ea2053f177` 与 Linux 历史一致 → 排除"平台文件不同"。
- 本次重跑 `OrekiStorePolicy` 流程得到 `filter classes_in=15344 → classes_out=15322, removed=22`，与历史同构；但 filtered/store-policy 的 SHA 变化为 `55EE42F8…` / `4D4D7059E44133D92C2010774425E8D1F2178D881E88627EB1FA8D99D808C5A8`（store 19,194,318 B）。差异定位为 **JAR 容器字节层面**（条目顺序/压缩参数/ASM 重序列化），非类集差异。
- 策略层自证：`non_target_entries_byte_identical=True`、`save_compatibility=True`、两条 `required_targets` 均已应用（`kajfosz/antimatterdimensions/challenge/antimatter/c.class#matter-pacing -> sqrt-speed-normalization`、`l5.class#d()Z -> isAdBonusEffectEnabled`）、`policy=STD/IAP disabled; historical fields preserved`、`targets=1677`、`source_takeover_manifest_sha256=d66edd54…`。

## 2. 标准 Gradle 构建恢复

### 2.1 输入契约与本机覆盖

- `OrekiBuildConfig.kt` 读取键 `oreki.officialTree`（默认 `work/base_decoded_321`）、`oreki.splitTree`（默认 `work/mdpi_decoded_321`）、`oreki.gameJar`（默认 `build/inputs/game-final.jar`），三者均有合理默认与缺失诊断。
- 新建 **`安卓端\local.properties`（已 gitignore，不入库）**：`sdk.dir`、`oreki.officialTree`、`oreki.splitTree` 三个本机绝对路径。其中 `base_decoded_321` 实测 17,413 文件 / 241.9 MB 存在，直接引用避免复制进 `build/inputs` 造成配额浪费。
- `安卓端\gradle.properties`：补 `android.overridePathCheck=true`（中文路径）与 `org.gradle.jvmargs=-Xmx4g`、`parallel=false`，并加 R129 Windows 说明。该文件为**未提交 M 状态**，按 `DIRTY_PRESERVED` 保留（构建链改动按规则须走分支 PR，而 Android 仓 Kody 为付费审查且本轮未获授权，不擅自推送触发收费）。

### 2.2 入口与结果（不允许带 `-P` / 环境变量 / 多段手工命令）

| 命令 | 结果 | 耗时 | 任务 | 产物 |
| --- | --- | --- | --- | --- |
| `.\gradlew.bat :app:assembleDebug` | **BUILD SUCCESSFUL** | 4m | 56 tasks（47 executed） | `app\build\outputs\apk\debug\app-debug.apk`，83,841,724 B，SHA-256 `5594EFD4A369ED87A1F07E68D86732D2D48B51BD034C5A5DFA50E494382C6B52` |
| `.\gradlew.bat :app:assembleRelease` | **BUILD SUCCESSFUL** | 2m 12s | 64 tasks | `app\build\outputs\apk\release\app-release.apk`，81,647,455 B，SHA-256 `ACBCB630AA30D7E98DAB19086B0DF1E8B972C23ECCE7A26AB1DFF83FC6A5DB83` |

- 执行条件：`--no-daemon`、`GRADLE_USER_HOME=C:\Users\Oreki\.gradle`、`JAVA_HOME=jdk-27.0.1.0.3`；未传任何 `-P`。
- `prepareFullGameInputs` / `verifyFullGameInputs` 真实通过：14,973 条资源、stable-ids 1,076,790 B、SHA-256 `4c654704f621c5ce80567a5107cb6245e82cadf60e68be8850b6c9db8cfe32f0`。
- 证据日志：`gradle-assembleDebug-attempt3.log`、`gradle-assembleRelease.log`、`gradle-tasks.log`。
- 全程未出现 `build_mod.py` / apktool / 手工 DEX 注入 / 二次手工签名；签名由 AGP 完成。

## 3. APK 结构核验

| 项 | Debug APK | Release APK |
| --- | --- | --- |
| 包名 | `net.oreki.antimatterdimensions.debug` | `net.oreki.antimatterdimensions` |
| versionCode / versionName | 30210002 / 3.21.0 | 30210002 / 3.21.0 |
| SDK | minSdk 32、targetSdk 37、compileSdk 37 | minSdk 32、targetSdk 37 |
| 应用名 | 反物质维度 | 反物质维度 |
| DEX | 8 个（9,716,684 / 947,336 / 22,824 / 81,276 / 2,396 / 466,256 / 49,396 / 9,094,004） | 2 个（6,183,504 / 12,302,248） |
| 资源 | `resources.arsc` 15,164,292 B | 同左量级 |
| 原生库 ABI | 仅 `arm64-v8a`、`x86_64`（无 32 位） | 仅 `arm64-v8a`、`x86_64` |
| 签名 | Android Debug 证书（SHA-256 `ebb1689b…`） | **V3.0** 签名，`CN=AD Oreki Edition, OU=Personal Mod, O=Oreki, L=Local, ST=Local, C=CN`，证书 SHA-256 `95960bce0d8806124d72755d827fcd9216919cac29147635767a967360ed3197` |

> Release 签名口令来自用户级环境变量 `OREKI_KS_PASS`（值不落盘、不回显），因此 `assembleRelease` 可直接单命令执行，无需额外传参。

## 4. 完整游戏实机验收（API 37 AVD）

- AVD：`oreki_api37`（pixel_6 / android-37.0 google_apis / x86_64 / 2 GiB RAM / 4 核 / 1080×2400），启动参数 `-no-snapshot -no-audio -no-boot-anim -no-window -gpu swiftshader_indirect -accel on`。
- 加速：日志确认 `WHPX on Windows 10.0.26300 detected`、`Windows Hypervisor Platform accelerator is operational`；`sys.boot_completed=1`、`ro.build.version.sdk=37`、`abilist=x86_64,arm64-v8a`、Android 17。
- **安装与启动 PASS**：`adb install -r -t` → `Success`；`monkey` 启动进入中文主界面（`反物质维度` / `开始游戏`），点入后主界面显示 `你拥有 2.38e73 反物质 / 每秒 5.71e71`、无限进度 23.80%。
- **真实 Tick 与资源增长 PASS**：同一游戏进程（appPid=2234）连续采样，反物质 `5.51e97 → 1.07e108`，`dimensionBoosts 17 → 26`，`galaxies=1`，`lastUpdate` 每 30 s 推进（`options.autosaveInterval=30000`）。
- **存档读写 PASS**：`player.json` 28,063 B、`playerBackup.json` 27,923 B、`speedrunBackup0.json` 27,860 B，`graphHistory/`、`datastore/` 均生成。
- **重启恢复 PASS**：`am force-stop` 后重启，`AM=1.682e104 / dimBoost=14 / galaxies=2 / achievements=18` 与重启前**完全一致**，`records.gameCreatedTime=1795614229386` 相同 → 存档不丢不重置。
- **logcat PASS**：游戏进程零 `FATAL` / `ANR` / `VerifyError` / `ClassNotFoundException` / 资源异常。扫到的 `IllegalStateException` 全部来自系统组件（`DeliQueue`、`FontLog`、`PhenotypeModule`、`Settings`），不计入游戏失败。
- **已知噪声**：直接 `cat` 正在被重写的 `player.json` 会读到半写内容（曾误得 `AM=3.15e26`），已用同 pid 多采样与备份文件交叉排除。
- AVD 已 `emu kill` 关闭，释放后可用内存约 6 GB。
- 证据：`avd-boot*.log(.err)`、`game-boot.png`、`game-screen1..3.png`、`game-after-restart.png`、`player-*.json`。

> 说明：本节仅证明"完整游戏 APK 可构建、可安装、可运行、存档可用"。**五项游戏门禁（GAMEPLAY LEGALITY / PACING / ENDGAME / POST-ENDGAME STABILITY / SAVE COMPATIBILITY）尚未按真实新档 180 分钟执行，全部为 `NOT RUN`**，工具链冒烟 APK 的 PASS 不替代任何一项。

## 5. Android 工具链端到端冒烟（独立 PASS，不等价于游戏验收）

`reports/R129/scripts/android-toolchain-smoke.ps1` 全链路：`kotlinc` 编 `Smoke.kt` → `d8 --min-api 32` → `aapt2 compile/link` → 注入 `classes.dex` → `keytool` 生成 `smoke.jks` → `apksigner sign`（V3.0，证书 SHA-256 `1d86553a…`）→ `zipalign -c -v 4`（`Verification successful`）→ `apksigner verify --print-certs` → `adb install -r` `Success` → `pm list packages` 见 `oreki.smoke`。

期间定位并修复一个真实问题：Manifest 缺 `uses-sdk` 导致 `INSTALL_FAILED_DEPRECATED_SDK_VERSION`，补 `minSdkVersion=32` / `targetSdkVersion=37` 后通过。

## 6. Web 端验收

- `npm ci` 按 `package-lock.json` 恢复成功（`@playwright/test` 1.65.0，3 packages，21 s）。
- `reports/R129/scripts/web-mobile-smoke.mjs`：以 Playwright Chromium 手机视口 **411×823 / DPR 2.625 / isMobile + hasTouch / Android 16 Pixel 6 UA** 加载 `index.html` → HTTP 200、title `AD: Oreki Edition — 反物质维度`、正文为真实游戏内容（「你拥有 8.21e16 反物质…第一反物质维度 ×148.39」）、11 个可见按钮、**0 pageerror / 0 console error**、截图 `web-mobile-smoke.png`（295,523 B）。
- `网页端` 无 `build` 脚本（`package.json` 仅 `@playwright/test` devDependency），"最小构建"以静态服务加载 + 真实渲染为准。

## 7. 逆向工具验收（未重复全量反编译）

- 从冻结原版 `Antimatter+Dimensions_3.21.0_APKPure.xapk` 用 .NET ZipFile 仅提取成员 `kajfosz.antimatterdimensions.apk`（77,633,785 B）到 `reports/R129/evidence/jadx-base`；其中 `classes.dex` 10,715,480 B、`classes2.dex` 5,296,656 B。
- JADX `--single-class a03 --no-res` 成功输出 `defpackage/a03.java`（5,284 B，含真实实现）→ **JADX PASS**。
- Ghidra `support\analyzeHeadless.bat` 正常输出 usage（exit 0）→ **运行时依赖 PASS**，未跑大型项目导入。
- 全量反编译产物**未重复生成**；历史档案（如 `reports/R129/evidence/jadx-verify/`）经核实不存在，不再假设其存在。

## 8. 资源与磁盘（80 GiB 硬上限）

| 归属 | 占用 | 文件数 |
| --- | --- | --- |
| 根仓（Workspace，含下列五仓与工作树） | 20,752.8 MB | 132,866 |
| ├ `安卓端` | 12,285.4 MB | 74,826 |
| ├ `网页端` | 411.9 MB | 3,797 |
| ├ `中文维基` | 1.7 MB | 244 |
| ├ `网站部署` | 122.4 MB | 2,217 |
| ├ `屏幕观测` | 40.7 MB | 1,131 |
| └ `工作树` | 1,186.4 MB | 20,550 |
| `AD-Oreki-Edition-Preserved`（R128 冻结） | 206.7 MB | 2,208 |
| `.gradle` 缓存 | 1,688.8 MB | 8,033 |
| AVD | 17,974.7 MB | 134 |
| `Tools`（本机工具链） | 6,518.4 MB | 28,329 |
| **去重后项目归属合计** | **≈ 46.0 GiB** | — |

- 83 GB? 否：合计 46.0 GiB < 64 GiB（80% 预警线），C: 已用 485.20 GB / 可用 467.60 GB，系统卷余量健康。
- **但 Windows 侧尚无文件系统级硬配额 + 事件触发自动回收的实测闭环**，因此容量门禁记 `DISK_QUOTA_BLOCKED`（不是"已达标"），仅"用量安全"成立。规则要求"不以计量冒充硬限额"，故不写 PASS。

## 9. 六仓 GitHub 权限（只读核查）

`gh api repos/<repo>` 全部 `private=true`、`push=true`、默认分支 `main`：Workspace、Android、Web、AD-Oreki-Wiki、OrekiDawson.github.io、frame-observer。

开放 PR（本轮只读记录，未触碰、未触发任何付费审查）：Workspace #96；Android #316、#314、#313、#312(draft)、#310、#300、#265、#263；Web #153；Wiki #116、#102、#101、#78(dependabot)；OrekiDawson.github.io #37、#34；frame-observer #10。

## 10. 逐项状态汇总

| 验收项 | 状态 | 依据 |
| --- | --- | --- |
| 系统基础工具（pwsh/Git/gh/curl/wget/coreutils/rg/fd/jq/yq/7z/Python/uv/MSVC/CMake/Ninja/Rust/浏览器） | PASS | 全部绝对路径回读版本（`fd` 原缺失，本轮补装 10.5.2） |
| Android SDK / build-tools / platform / emulator / 镜像 | PASS | 版本回读 + 真实构建与 AVD 启动 |
| JDK / Gradle Wrapper / AGP / Kotlin 版本链 | PASS | `compileDebugKotlin`、`assembleDebug`、`assembleRelease` 实跑 |
| AAPT2 / D8 / R8 / apksigner / zipalign 功能 | PASS | 冒烟链 + 正式构建 + 验签 |
| `prepareGameJar` 阻断 | **PASS（已解除，复用 `game-hybrid-sig-prepared.jar`）** | 类数 15,344 与 R107 记录一致 |
| `:app:assembleDebug` 单命令 | PASS | BUILD SUCCESSFUL 4m，无 `-P` |
| `:app:assembleRelease` 单命令 | PASS | BUILD SUCCESSFUL 2m12s，V3.0 签名 |
| API 37 AVD 启动 + ADB 连接 | PASS | WHPX + `sys.boot_completed=1` |
| 完整游戏 APK 安装/启动/Tick/存档/重启 | PASS | 见 §4 |
| logcat 崩溃/ANR/VerifyError/ClassNotFound | PASS | 游戏进程零命中 |
| Web 依赖恢复 + 手机视口 smoke | PASS | 见 §6 |
| JADX / Ghidra 最小功能 | PASS | 见 §7 |
| 六仓访问权限 | PASS | 见 §9 |
| 三份交付文档 | PASS | 本报告 + 工具链清单 + 任务书本地副本 |
| 项目 80 GiB 硬配额 + 自动回收闭环 | **BLOCKED** | 计量 46.0 GiB 安全，但无文件系统硬限制实测 |
| 三家云盘官方客户端真实上传 | NOT RUN | 本轮不发布，未做上传 |
| 本地 SSH/SFTP 渠道 | NOT RUN | 目标与授权未验证 |
| 五项游戏门禁（PACING/ENDGAME 等） | NOT RUN | 需真实新档约 180 分钟，未执行 |
| NDK | NOT RUN（判定非必需） | 项目无 `ndkVersion` |

## 11. 未完成 / 下一步

1. **P0 游戏业务主线（当前重点）**：智能自动购买器完整托管（Android #164 / Web #52）、进度死锁（#184 / #265 / #313）、阶段门禁与真实结算、双端行为一致、五阶段体验与约 180 分钟真实新档通关。Android 新增或修改业务**必须 Kotlin**。
2. `安卓端\gradle.properties` 的 `overridePathCheck` 改动待以分支 + PR 方式处理（需先确认 Kody 付费授权，未授权则保持 `DIRTY_PRESERVED`）。
3. `中文维基\.git` 为指向 Linux 绝对路径的 gitfile（`gitfile does not point to a valid repository`），需按证据 `git worktree repair` 或重建，禁止 `reset --hard` / `clean` / `prune`。
4. 磁盘硬配额：需落地可验证的容量硬限制与幂等回收（或在有界存储上等效实施），否则维持 `DISK_QUOTA_BLOCKED`。
5. 发布节奏：Android 稳定版/预发布每 4 小时至少一份，五渠道同一 APK + SHA-256；本轮**未发布任何 APK**（两 APK 仅本地产物）。

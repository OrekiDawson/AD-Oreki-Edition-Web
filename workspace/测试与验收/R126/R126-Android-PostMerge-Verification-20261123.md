# R126 Android #280 合并后本机验收

- 日期：2026-11-23（UTC+8）
- 远端合并：Android #280，Merge Commit `45f82c33fd93798f50b54776ba2c18db0240dd2d`
- 候选 HEAD：`34b38d55f2aa2c73753ceecc5131f5b76a350456`
- 候选 HEAD 与合并提交的完整源码 Diff：空
- 本机规则同步工作树：`工作树/rules-sync/android-45f82c33`，HEAD 为合并提交
- FullGame 构建工作树：`工作树/android/r126-root-agp`，HEAD 为候选提交，工作树干净

## 合并与本机同步

- `git fetch --prune origin` 后 Android `origin/main` 为 `45f82c33…`。
- 独立工作树回读 `origin/main:AGENTS.md`，并核对 `./gradlew projects` 只识别根工程 `:app` 与 included build `:build-logic`。
- 旧根工作树 `/home/oreki/AD-Oreki-Edition/安卓端` 的大量历史未提交现场未覆盖，未执行 reset、clean、stash 或强制检出；合并验证使用干净独立工作树。
- 结论：`LOCAL_SYNC_VERIFIED`。

## 构建输入

- 游戏 JAR：`/home/oreki/private-staging/r113-leaffix4-tools/out/agpdex2/game-hybrid-sig.jar`
- 游戏 JAR SHA-256：`5f0fcf39acaced6b6c29d48469f8510d89c20f25ad411eb14958ba8ae517faf8`
- 官方解码树：`安卓端/work/base_decoded_321`
  - public.xml SHA-256：`d6471a87848cf1f3842f9da92a559c1489f506ca60ee4dd9e224b81f2e53ad4f`
  - Manifest SHA-256：`b07e4343839b3deb197e4cf0a3cc03cad264d1c4109456204df96f56e64ff6b0`
  - 17,412 文件，全树 SHA-256：`39e1039dbb1719596da47ce3706de67f1925ed45e4b8fdf0fb9dc693c77e5e78`
- Split 解码树：`安卓端/work/mdpi_decoded_321`
  - public.xml SHA-256：`21d70290f19b4c09b59da3e9d9c0f38b47a341a506c63b9c29371057ee820f7e`
  - 50 文件，全树 SHA-256：`2b674c30ffc4ed7eb1c85e8df7b0d447716eb9b03bbd59c5ced086004a54aaa5`
- 历史探索输入：`安卓端/work/mod`
  - 19,080 文件，实测全树 SHA-256：`38b618db87590e89ee0864b14fa3be0fdf3c03a76d0e45a9ef223d7cad0ee308`
  - 生成来源与对应源码 Commit：`NOT RECORDED`
  - 这是旧 build_mod 产物，不是当前候选 HEAD 的受控构建输入；只用于诊断，不得作为候选门禁 PASS 归属。

## 门禁结果

| 项目 | 结果 | 证据 |
| --- | --- | --- |
| Gradle `projects` | PASS | 唯一 `:app`，`build-logic` 为 included build |
| `:app:testDebugUnitTest` | PASS | Gradle 任务成功 |
| `:app:verifyStorePolicyOutputSelfTest` | PASS | 正例与篡改 fail-closed |
| Python 单元测试 | PASS | 306/306 |
| 目录迁移守卫 | PASS | `phase=root; active sources registered` |
| 旧构建入口退役守卫 | PASS | `build_mod.py` 与旧根 Groovy 入口不存在 |
| 调度器契约 | PASS | Kotlin 版 188/188 |
| 构建契约（源码级） | PASS | 6 项执行 / 11 项登记 |
| 构建契约（树级历史输入探索） | `NOT RUN`（验收）/ 诊断 10/11 PASS | 使用上述哈希记录的 `work/mod` 与受控 `base_decoded_321`；eternity/pelle/descriptor/字段类型等 10 项诊断 PASS，`payload` 因校验器硬编码旧 Web 路径缺失而 FAIL。因 `work/mod` 来源未固定到候选 HEAD，本项不作为门禁 PASS |
| 构建契约变异自测 | PASS | 18/18 被拦截 |
| AGP DEX 业务类覆盖 | PASS | 期望 29 类、APK 602 类，缺失 0 |
| FullGame Debug 构建 | PASS | AGP 标准任务链；输入校验完成任务 |
| APK 安装与启动 | PASS | `adb install -r` Success，PID 6312，前台 Activity 正确 |
| FATAL / ANR / VerifyError | PASS（本次启动窗口） | 崩溃扫描 0 行 |

## APK 身份

- 路径：`app/build/outputs/apk/debug/app-debug.apk`
- SHA-256：`6dec3894449e8454970250f905744c3b9ec941300d00ebc6afdce6aa68d1709d`
- 大小：83,635,651 B
- applicationId：`net.oreki.antimatterdimensions.debug`
- versionCode / versionName：`30210002` / `3.21.0`
- minSdk / targetSdk：32 / 37

## 未运行与阻断

- 当前合并提交的新一次正式 Release 构建与正式签名安装：`NOT RUN`
- R8 ON 完整游戏运行：`NOT RUN`
- 原版↔MOD 双向完整存档矩阵：`NOT RUN`
- EC4 5/5、EC11/12、首次 Reality、Pelle、Credits：`NOT RUN`
- 真实新档 180 分钟 PACING / ENDGAME：`NOT RUN`

本报告只证明 Android #280 合并后源码同步、标准 AGP Debug 构建、安装启动与非设备门禁；不把 Debug APK 或单测 PASS 写成五项游戏门禁 PASS，也不宣称稳定版可发布。

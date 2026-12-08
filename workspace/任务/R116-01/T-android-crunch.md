# T-android-crunch — R116-01：Android Reality 后 IP 死锁修复（P0）

## 0. 任务编号与归属
- 轮次：R116-01
- 任务：T-android-crunch
- 负责 Subagent：android-crunch（新建）
- 优先级：P0（180 分钟通关阻塞的唯一已证根因）
- 工作树：`/home/oreki/AD-Oreki-Unified/worktrees/android/r116-crunch`（从 android 仓 main `0188ccba` 新建，分支 `r116-01/crunch-reality-deadlock`）

## 1. 你拥有的写权限（只有这些）
- 上述新工作树内：
  - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiCrunchPolicy.kt`
  - 若确有必要，`app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiIpGainScale.kt`（仅在证据表明 IP 除数判据也需改时）
  - `reports/R116-01/` 下你自己新增的证据/脚本
- 不得修改：Web 仓、根仓其它文件、`scripts/release-gate-policy.json`、任何签名/发布配置、`docs/`（Lead 统一写）

## 2. 禁止触碰的共享资源（硬约束）
- **AVD 独占给 Lead**：不要启动/停止 `emulator-5554`，不要 `adb install`、不要 `pm clear`、不要读写设备存档。AVD 验证由 Lead 做。
- 不要构建正式 Candidate / 不要签名 / 不要发布 / 不要 push 到 main（只允许 push 你自己的分支）。
- 不要修改 Android 仓主工作树 `android/AD_Oreki_Edition_Android` 与其它已存在的 worktrees。

## 3. 已确认事实（Lead 已核实，不要重复长跑验证）
### 3.1 R115-01 180 分钟真新档长跑 = FAIL
- 证据目录：`reports/R115-01/avd-evidence/run-180min-fixed/`（run.log / samples.json / milestones.json / final-player.json / logcat.txt）
- APK SHA-256 `34575fdb1b45f737e42affe78d48dbb0de8b62557ed5e39d75cef4f4a2734a9a`，真新档（pm clear），跑满 10818.1s。
- 里程碑：first-infinity t=264.8s → first-eternity t=405.4s → realities 0→1 t=605.6s。
- 之后 **170 分钟卡在 realities=1**：eternities=0、EP=0、bigE=0、creditsFinished=false、isGameEnd=false。
- 无 FATAL/ANR/崩溃。
### 3.2 R114-01 同基线（a12b5cd6）180 分钟 = PASS
- `android/AD_Oreki_Edition_Android/reports/R114-01/avd-evidence/fresh-180min-final/verdict.json`：credits 于 t=6844.8s，realities 0→9。
- R114 在 t≈606s 时 `autoEt=True`；R115 全程 `autoEt=false`。
- R114 日志：`OREKI_ET_ADOPT observed-on realities=1` → `re-enabled after reality reset realities=2`…；R115 只有 `observed-on realities=0`，reality 后无任何恢复。
### 3.3 卡死存档 AVD 实测（Lead 刚做，2026-11-16 18:47）
- player.json：realities=1、eternities=0、EP=0、bigE=0、infinityPoints=2.82e112、infinities=2.01e9、`eternityUpgradeBits=0`、`breakInfinityUpgradeBits=511`、dimensionBoosts=164574、galaxies=893。
- logcat 每秒：`OREKI_CRUNCH crunch detected inf=...->...+5000 ip=4.6e124`，即**每秒约 5000 次无限**；
  `OREKI_ET_GATE allow=false reason=cannot-eternity canEt=false ep=0.0e0 gain=1.3e1255309 autoSwitch=false boot=true fresh=true etUnlock=false`。
- IP 每秒只涨约 0.005 个数量级 → 到 1.8e308 需约 10 小时（远超 180 分钟）。
- 无 `OREKI_IPSCALE` 日志（说明 `OrekiIpGainScale.apply` 未走 bootstrap 分支或未被调用）。

## 4. 根因假设（需你用代码/DEX 证据确认或推翻，不要只照抄）
`OrekiCrunchPolicy.evaluate()` 第 ~148 行用 `if (!OrekiStageAuto.eternitiesZero())` 区分「已进入永恒层」与「首次永恒前」。
但 `eternitiesZero()` 的实现（OrekiStageAuto.kt:698）是：
`EP == 0 && eternityUpgradeBits 已购数 == 0 && bigEternities == 0`。
**Reality 重置后这三个字段全部归零**，于是 reality>0 的存档被误判为「真新档首次永恒前」，
进入 `pre-break/ip-jump` 高频坍缩分支 → 每秒数千次 crunch → `thisInfinity.maxAM` 来不及成长 →
单次 gainedInfinityPoints 极小 → IP 永远到不了 1.8e308 → `canEternity=false` → 永恒链永久停摆。
R114 之所以没触发：reality #1 时本现实 eternities 已 ≥100，reality 后原版自动永恒开关未被复位/或已托管恢复，永恒链在 reset 前已建立。
R115 的 180s dwell 把首永恒推迟到 405s，使 reality #1 在「本现实 100 次永恒」里程碑前发生，放大了该缺陷。

## 5. 修复要求（最小、真实、可回退）
1. 让「已发生过 Reality（realities>0）」的存档在 EP=0 时**不得**走「真新档首次永恒前」的高频坍缩分支；
   应采用与永恒层相同的「收益驱动 + 自适应成长窗口」（等待 maxAM 成长，一次坍缩值得才放行）。
2. 判据必须读原版真实状态（`GameApi.realitiesValue()` / `compareToDouble` 等已有 API），不得写死时间、不得发资源、不得改数值倍率、不得伪造结算。
3. 不得破坏真新档（realities==0）的现有节奏；不得改变 `eternitiesZero()` 对其它调用方的既有语义（可新增独立判据函数）。
4. 保持 fail-closed：任何读取失败都退回原行为。
5. Kotlin 业务代码，命名遵守仓内 §67 风格（可参考同目录现有命名）。
6. 统一 LF、中文注释说明缺陷与证据。

## 6. 实施与验证（你负责到「候选 APK + DEX 证据」）
1. 先读：`app/src/main/kotlin/.../oreki/OrekiCrunchPolicy.kt`、`OrekiStageAuto.kt`（eternitiesZero 与 crunch 调度）、`OrekiIpGainScale.kt`、`GameApi.kt`。
2. 复现/确认：可写纯静态/脚本证据；**不要碰 AVD**。
3. 修改后构建候选 APK（复用仓内既有 AGP R8-off 链路，参考 `scripts/build/` 或 worktree 内既有 README；不新增依赖、不联网除非必要）。
4. 产物：APK 绝对路径 + `sha256sum` + 版本信息（versionCode/versionName/包名/ABI）。
5. DEX 证据：确认新判据类/方法进入最终 classes.dex（可用 `dexdump`/`unzip -p ... | strings`）。
6. 运行既有静态检查（如 `scripts/check_kotlin_naming_delta.py` 若适用）。

## 7. 交付物
- 分支 `r116-01/crunch-reality-deadlock` 已 commit（中文 commit message）并 push 到 `OrekiDawson/AD-Oreki-Edition-Android`。
- 报告文件：`/home/oreki/AD-Oreki-Unified/reports/R116-01/agents/android-crunch.md`，含：
  修改文件与 diff 摘要、根因确认/推翻证据、构建命令与真实输出、APK 路径+SHA256+DEX 证据、
  PASS/FAIL/BLOCKED/NOT RUN 分项、剩余风险、工作树与资源释放状态。
- 完成后消息只报：任务编号 + 报告路径 + 一句话状态。

## 8. 完成标准
- 代码修复 + 构建 PASS + DEX 含修复 + 报告落盘。
- AVD 功能验证与 180 分钟长跑由 Lead 接手（你不要做）。

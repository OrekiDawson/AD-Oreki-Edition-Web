# R117-01-10：180 分钟真新档完整通关验收（02c 构建）

- 所属 Goal：R117-01
- 负责人：android-avd（复用）
- 独占资源：emulator-5554（本轮唯一占用者，禁止其它 Agent 并行安装/清数据）
- 优先级：P0（最高目标「真实墙钟 ≤180 分钟合法通关」的验收）

## 被测对象
- APK：`/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate/build/r117-01-reality/r8off/app-release.apk`
- SHA-256：`0218791d99ddda037bad8abb2be8daba6d08a3dee4bf0f546446403d5217b097`（81,594,211 字节）
- 代码：分支 `r117-01/reality-timing`（PR #179，含 #169 + 02c + P0-5/6/7），包名 `com.oreki.antimatterdimensions`，versionCode 30210002。

## 执行步骤
1. `adb install -r` 安装该 APK，`pm clear` 后冷启动，确认 `gameCreatedTime` 为本次新档。
2. 用独立后台进程（nohup + 日志文件）跑满 **180 分钟真实墙钟**；每 60s 采样一次关键状态（阶段里程碑、infinities/eternities/realities、maxAM/maxIP/EP/RM、autoBig/autoEt 状态、GUI 是否空白），写入 `samples.csv`。
3. 同时抓 `logcat -v time`（过滤 OREKI_* 与 FATAL/ANR），保留崩溃、空白 UI、卡死证据截图。
4. 到达以下任一条件即停止：① 真实墙钟 ≥180 分钟；② 检测到完整通关（credits/`fullGameCompletions>0`）；③ 按规则 §27 有充分证据判定无法在 180 分钟内完成 → 记录 FAIL_EARLY 并写明判定依据（不伪称跑满）。
5. 结束时不清理 AVD 数据，保留现场；`am force-stop` 后释放 AVD 并在报告中说明。

## 交付
- `reports/R117-01/evidence/longrun-02c/`：`samples.csv`、`logcat.txt`、关键截图、`verdict.json`（含 duration_seconds、APK SHA、milestones、fullGameCompletions、真假判定依据）。
- `reports/R117-01/agents/android-avd.md` 新增一节：真实墙钟、里程碑时间、终态资源、是否满足 ≤180 分钟、FAIL_EARLY 判定依据、FATAL/ANR 数。
- 状态只用 PASS / FAIL / FAIL_EARLY / BLOCKED / NOT RUN。

## 纪律
- 这是真实运行，不得注入资源或修改存档；不得用内部字段代替真实结算。
- 长跑期间可每 30 分钟看一次采样，不做高频轮询；不要中途重启 App 或改设置。
- 若 App 崩溃或空白超过 10 分钟无法自愈，记录 FAIL 并附证据，不要反复重装掩盖问题。
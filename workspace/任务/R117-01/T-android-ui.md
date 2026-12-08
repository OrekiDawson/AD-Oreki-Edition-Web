# R117-01-01c：无限后空白 / 弹窗点击失效 / 首启弹窗重复 根因与最小修复

- 所属 Goal：R117-01
- 负责人：android-avd（复用，你已完成 AVD 首轮检查）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r117-ui`（新分支 `r117-01/ui-blank-dialog`，基于 origin/main f885c28cd）
- 优先级：P1（GUI 阻塞与存档停滞）
- AVD：**当前由 android-fix 使用中**；你先做静态根因分析，需要 AVD 时向 Lead 申请，我协调交接

## 需要修复的三个问题（来自你的 R117-01-01a 报告，证据在 `reports/R117-01/evidence/android-avd/`）

### 02（P1）首次无限后所有页签内容区空白
- 复现：真新档 → 首无限（约 150s）→ 切换 ∞/成就/反物质/选项/商店；内容区全空白，仅顶部横幅与底部页签栏可见；强制停止重进仍空白，直到依次关闭「更新日志/云存档/反作弊/语言」四个首启弹窗并额外点击才恢复。
- 证据：`06-after-popup.png`、`07-infinity-tab.png`、`11-dimensions-tab.png`、`13-options-tab.png`、`14-shop-tab.png`、`24-antichat.png`；恢复后 `28-extra-taps.png`、`31-in-game-3.png`。
- 重点排查方向（读码 + logcat 交叉验证，不要凭猜测改）：
  - `app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiUiFramePump.kt`（帧泵是否在内容容器不可见/尺寸为 0 时停摆、是否把视图可见性写成 GONE）；
  - `OrekiNavRefresh.kt`（它会把父级 TabView 强制 VISIBLE 再让原版重算；若原版重算条件不满足，可能留下空白容器）；
  - `OrekiThemePolicy.kt` / `OrekiUiDefaults.kt`；
  - 构建期 smali 补丁里与 View 可见性/容器高度/WebView 或 RecyclerView 相关的注入点（`scripts/payload/smali/`）；
  - logcat 中 `OREKI_UIFRAME`/`OREKI_TABGATE`/`OREKI_NAV` 在空白期间的实际输出（你的证据里有 logcat）。

### 03（P1）语言弹窗「确定」点击区域异常 + 自动保存停滞
- 复现：重启后关完前三个首启弹窗，到「语言」弹窗，按渲染坐标 (969,1428) 连续点击 6 次无响应、BACK 无效；改用 (900,1440)/(1000,1430) 才关闭；期间 `player.json` 的 `lastUpdate` 停在 18:29:53 约 2 分钟（autosaveInterval=30000ms）。
- 证据：`24-after-antichat.png`、`25-dialog-close-1..6.png`（md5 相同）、`26-after-back.png`、`27-player.json`。
- 重点排查：对话框是否为游戏自绘 View（点击命中判定被 MOD 的帧泵/主题补丁改变？）、是否有透明覆盖层吞掉触摸事件、autosave 是否被「弹窗可见时暂停」逻辑阻断（若有，属合理设计则说明；否则记为缺陷）。

### 04（P2）重启后首启弹窗串重复出现
- 证据：`22-after-cloud-dialog.png`、`24-after-antichat.png`、`25-dialog-close-*.png`。
- 判断是否为原版行为（每次启动都弹更新日志/云存档？）还是 MOD 首启标记未持久化；给出结论即可。

## 要求
1. **先根因、后修改**：每个问题给出「证据 → 根因 → 最小修复」；证据分级（读码/运行日志/截图）。不要为了消除现象去隐藏 GUI 或跳过机制。
2. 在 `工作树/android/r117-ui` 内修改（Kotlin 优先；禁止新增 Java/Smali 业务；注释用简体中文写原因）。
3. 构建：`bash scripts/agp/r109_build_ab.sh --jar /home/oreki/private-staging/r113-leaffix4-tools/out/agpdex2/game-hybrid-sig.jar --variant off --outdir build/r117-01-ui`（work/keys 链接已由 Lead 建好）。
4. AVD 验证：拿到 AVD 后，真新档复现 → 安装修复 APK → 同样步骤确认三个问题状态；只对已修复项写 PASS，未复现/未验证写 NOT RUN。
5. 提交：只 commit 到 `r117-01/ui-blank-dialog`，快进 push，**不开 PR、不合并**（由 Lead 决定）。
6. 若某个问题确认是原版行为或无法在本轮修复，**登记 GitHub Issue**（按规则 §26）并说明。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/android-ui.md`：每问题根因、证据、改动文件、构建 APK SHA、AVD 验证结果、遗留项与 Issue 编号；状态 PASS/FAIL/BLOCKED/NOT RUN。

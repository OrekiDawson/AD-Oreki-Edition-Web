## R114-01 P0：修复 Reality 后原版自动永恒复位导致 realities 卡在 2

### 根因（真实证据）
1. 原版 Reality 结算清空本现实 eternities → 派发 REALITY_RESET_AFTER → Autobuyers.reset()
   → EternityAutobuyerState.reset() 在「本现实 100 次永恒」里程碑未达时把
   auto.eternity.isActive 置 false（Web 同源 eternity-autobuyer.js:105-109，
   里程碑 eternity-milestones.js:141）。
2. Android 3.21 同源：R113-01 180 分钟真实跑次 logcat
   13:02:46 autoEternity.isActive=true → false（同期 realities 1→2），
   之后 OREKI_ET_GATE 1965 条全是 reason=auto-eternity-off，realities 卡在 2 至 15:47 结束。

### 修复（Kotlin 业务；只写原版开关，不伪造资源/进度）
- 新增 OrekiAutoEternityAdoption：把 adopted / userClosed / enabledRealities 落盘到
  oreki_prefs，Reality 复位后补回 true；**玩家手动关闭粘滞尊重**；应用重启/读档后仍有效
  （不依赖一次性内存标记）。
- OrekiAutoEternityGate：新增 adoptionDriveActive()，仅在「自动器未解锁（无 UI 开关）
  且 MOD 已接管、玩家未手动关闭」时放行；已解锁时只认原版开关真实值。
- OrekiStageAuto.ensureEternityAutobuyerBootstrap：托管层（每帧）+ R104 新档引导层分离。
- OrekiAutomationScheduler：暴露 contextOrNull() 复用同一份 prefs。
- 永恒层经济（TT/TD/TS）不再因 auto-eternity-off 停摆（与 Web 同语义）。
- GameApi.settleTimeTheoremReward 成功日志节流：实测 2 分钟 56,526 行 / 7.7MB logcat
  拖慢主线程（UI_FRAME_PUMP fps 掉档、uiautomator dump 超时），改为前 10 次 + 每 30 秒一行。

### 构建与验证
- 构建：AGP 9.5.1 / Gradle 9.8.2，R8 OFF，game jar 5f0fcf39（同 R113-01 leaffix4）
- APK：build/r114-fix1/ab/r8off/app-release.apk = 9f97b34b92c05e18243b3f97c016eeef38e2f7c8036059b9351f7dd39a3a536a
- 包名/证书/versionCode 未变：com.oreki.antimatterdimensions / 95960bce / 30210000
- DEX 已含 OrekiAutoEternityAdoption
- 真实 AVD 新档 180 分钟长跑与定向验证进行中，结论以 reports/R114-01/ 真实证据为准（未完成前不标 PASS）。

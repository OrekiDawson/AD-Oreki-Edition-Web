## R114-01：Bug Hunter 修复（P1/P2，静态证据驱动）

由 android-crash-hunter / android-logic-hunter 的**只读**专项排查产出，逐条带真实证据：

### 1. EC 自动进入双链门禁绕过（P1，logic-hunter F4）
- 根因：原版「进入永恒挑战」在 `canEternity` 为真时会先执行一次**真实永恒**（`challenge/eternity/b;->D` → `prestige/c;->d`）。legacy smali 自动化链已用 `OrekiAutoEternityGate.challengeAutoStartAllowed()` 守门，但 Kotlin `OrekiEcAutomation.start()/settle()` 直接调 `Abi.buy` / `Abi.startChallenge`，**没有**该门禁 ⇒ 玩家手动关闭自动永恒后仍可能被真实结算（违反 R101 用户意愿优先）。
- 修复：`runOnce()` 入口加同一判据（纵深防御）；只在会结算的窗口阻止，其余时段 EC 照常推进。

### 2. EventHub ABI 短名（P2，crash-hunter F1）
- 3.21 该 EventHub 是**默认包**类 `Lm91;`（`bindings.json` classes.c91→Lm91;）。旧代码用带点全名 `cls("kajfosz.antimatterdimensions.c91")` 直通 `Class.forName` 绕过绑定表 ⇒ `ClassNotFoundException`（R113 180min logcat:21164 `OREKI_API_MISS: missing class ...c91`），`BREAK_INFINITY` 事件从未广播（成就/GUI 不同步，不崩溃）。
- 修复：改用短名 `cls("c91")` 走绑定映射到 `m91`。

### 3. 陈旧注释（P2，crash-hunter F6）
- `OrekiStrategyLeaves.kt` 旧注释「IU15/IU25=bit15/25」与下方 bit4/bit14 修正冲突，删除以免被改回。

## 验证状态
- 编译/DEX/ABI：由 CI `AGP 9.5.1 Kotlin DEX parity` + `源码规范与回归检查` 验证（本 PR）。
- **AVD 功能回归：NOT RUN**（AVD 正被 R114-01 180 分钟真新档长跑独占；长跑结束后补做：EC 门禁场景 + Break 事件广播 + 10 分钟新档冒烟）。
- 合并前需 AVD 验证通过；未验证不会当作稳定生产修复。
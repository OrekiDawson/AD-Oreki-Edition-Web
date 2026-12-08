## R114-01：Web 自动永恒开关归属判定（与 Android 定稿同语义）

### 背景
Android 侧本轮用真实 AVD 证据确认：原版 Reality 结算会经
REALITY_RESET_AFTER → Autobuyers.reset() → EternityAutobuyerState.reset()
把 auto.eternity.isActive 置 false（本现实 100 次永恒里程碑未达）。
Android 修复为 OrekiAutoEternityAdoption（落盘托管 + 玩家手动关闭粘滞尊重）。
Web 侧存在同源残余缺陷：adopted 只依赖「本会话是否全新档」，载入已有进度存档后
Reality 复位会让门禁永久 blocked（web-parity 诊断已复现）。

### 改动（唯一文件 src/core/oreki-eternity-automation.js，+105/-12）
- 新增 _realitiesValue / _thisRealityRealTime / _observeEternityAutobuyerSwitch：
  每帧观察开关真实值，true ⇒ 视为已接管并清 userClosed；
  true→false 且 realities 增加或本现实计时回退 ⇒ 原版复位（随后补回 true）；
  同现实内被关 ⇒ 判玩家手动关闭，userClosed 粘滞，本会话不再强制打开。
- 重写 _eternityBootstrapActive：未解锁时才允许「已接管/全新档」驱动；已解锁只认开关真实值。
- 重写 _adoptEternityAutobuyerIfNeeded 前置条件：先观察 → 总开关/未解锁/未接管/userClosed 逐级 fail-closed → 写后同步基线。
- tickEternity 开头先观察，不漏掉玩家关闭/复位。

不写 player.json 字段、不改存档格式、不每帧无条件置 true。

### 真实回归（本机 node v26.13.0 实跑）
- scripts/check_eternity_gate.mjs：87 项，失败 0 → PASS
- reports/R114-01/agents/web-reality-eternity-switch-check.mjs：22/22 PASS
  （载入存档+Reality 复位恢复 / 手动关不被重开且 0 写入 0 结算 / 手动重开恢复 /
    第二次复位仍恢复 / 总开关关闭不写不放行 / R101 P0 不回退）
- scripts/check_stage_gate.mjs：18 项 PASS
- check_managed_crunch_interval / check_crunch_policy 有既有 FAIL：已用 HEAD 基线回退复跑同样 FAIL，非本次引入

### NOT RUN
- Playwright + Chromium 真实浏览器端到端（本机 web 仓未装 node_modules/浏览器，按规则不临时大装依赖）
- 真实浏览器「载入存档→Reality→realities 冻结」复现

结论：本地脚本回归 PASS，浏览器端到端 NOT RUN；不声称 Web 已整体验收通过。

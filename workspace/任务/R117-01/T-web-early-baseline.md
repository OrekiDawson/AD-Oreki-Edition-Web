# R117-01-12：Web 前期节奏基线测量（双端一致性对照用）

- 所属 Goal：R117-01
- 负责人：web-test（复用）
- 仓库/工作树：`/home/oreki/AD-Oreki-Edition/工作树/web/r117-01`（Web）
- 优先级：P1（双端一致性基线）

## 背景（已核实）
- Web 真实新档（×10000）：首无限 5.96s 真实 / 43,070s 游戏时间。
- Android 真实新档（×20000）：首无限约 127–157s 真实 / 约 2.60e9 ms 游戏时间（≈30 天）。
- 即**游戏内时间相差约 60 倍**，这不是加速倍率差异，而是前期自动化/购买策略差异。需要一份可复核的 Web 基线，作为 Android 侧的对照目标。

## 任务
1. 用原生 Playwright + Chromium 手机视口（412×915）跑**真实新档**，`GAME_SPEED` 记录实际值（读取 `GameSpeed.factor` 与 localStorage），不得注入资源。
2. 记录里程碑：首维度提升、首星系、首突破（break）、首无限、首永恒、首现实的时间（真实与游戏内 `totalTimePlayed` 双口径）。
3. 记录**前期自动化实际动作序列**：在首次无限前，MOD 的 `OrekiEarlyAutomation`/智能执行器实际买了什么（维度、维度提升、星系、升级、自动购买器解锁），按时间排序取前 30 条关键动作。
4. 产出 `reports/R117-01/agents/web-early-baseline.md`：方法、视口、速度来源、里程碑表、动作序列、与 Android 已测数据的对比（60× 差距的归因假设，标注 [实测]/[读码]/[推断]）。
5. 证据放 `reports/R117-01/evidence/web/early-baseline/`（截图、console 摘录、关键状态 JSON）。

## 约束
- 不改生产代码（本任务只测量）。若发现真实 P1 缺陷，单独记录并告知 Lead。
- 使用 Node 脚本一次性跑完，不做长时间 sleep 等待；单次运行控制在 5 分钟内。
- AVD 与 Android 构建与你无关，不要触碰。
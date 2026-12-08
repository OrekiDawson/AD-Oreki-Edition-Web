# R116-01 执行报告

更新时间：2026-11-16 22:20（UTC+8）

## 1. R115-01 交接：180 分钟真新档长跑 = FAIL

- APK 34575fdb…，10818.1s，realities 卡 1 达 170 分钟，无崩溃。

## 2. Android 根因与修复链（已全部合并 main f178a21e）

| PR | commit | 内容 |
| --- | --- | --- |
| #158 | 386fd09b | crunch 策略 realities>0 走收益驱动 + 首现实 eternities≥100 门禁 |
| #160 | d5b0041c | 发布身份 versionCode 30210002 |
| #161 | f8372bbc | 事实库记录 R115 FAIL 根因/修复/发布身份 |
| #162 | f178a21e | canEternity hold + 60s 坍缩限流 + 180s hold 上限（含两条 Codex P1 修复） |

## 3. 候选 30210002 与长跑（进行中）

- candidate run 43874504725 成功；artifact 14228858924（zip digest f0e253da 已实测匹配）。
- APK SHA-256 60e0b5aea4c3d1877cefda1ca69a5197a25d8fbf18277d4e4ca5f3013ffd30bd，versionCode 30210002。
- 长跑 21:53 启动（reports/R116-01/avd-evidence/run-180min-30210002/）。

### 前 26 分钟真实数据

| 时刻 | 事件/状态 |
| --- | --- |
| t=155.4s | 首次无限 |
| t=396.1s | 首次永恒（180s 驻留后真实结算） |
| t=637.4s | realities 0→1 |
| t=637→1200s | IP e16 → e73（约 57 数量级/9.4 分钟） |
| t=1200→1531s | IP e73 → e78（约 5 数量级/5.5 分钟，**增速在衰减**） |
| 同期 | infinities 每秒约 +100 万（坍缩仍高频），eternities=0、EP=0 |

### 结论（基于当前趋势）

- 修复 #162 让「canEternity 后的资格保持」生效（定向验证：卡死存档 15 秒到 e5.4e7 并完成永恒）。
- 但**真新档 Reality #1 后**缺少历史乘数（dimensionBoosts/galaxies/永恒升级被重置），IP 增速仅约 0.9 数量级/分钟且在衰减，到 e308 需数小时 ⇒ 预计 180 分钟 FAIL。
- 与 R114-01 通关跑次的差异：R114 在 Reality 重置前的永恒链更久（eternities 106+ 且里程碑乘数已积累），本候选 Reality #1 在 637s 即发生，重置后乘数不足。
- **不作为发布依据**：本轮 Android 稳定版发布阻断于 180 分钟未达标。

## 4. Web 交付（已上线验证）

| 项 | 状态 |
| --- | --- |
| PR #47（Oreki Audit 接入） | 已合并 bf912d40 |
| PR #49（首永恒 180s 驻留） | 已合并 10d7ec44 |
| PR #50（修复 #49 三条审查线程 + 1 条新缺陷） | 已合并 8bac6b9c；Node 162 项 + Playwright 定向 PASS |
| Pages 部署 | run 43863711519 success |
| 线上验证 | oreki.net 含 FIRST_ETERNITY_DWELL_MS（5 处）；deployment.json web_sha=10d7ec44 |

## 5. 规则落地（AGENTS.md + .agent-runtime/MULTI_AGENT_RULES.md）

- 第 21/十二节：GitHub 审查线程强制读取。
- 第 22/十三节：游戏时序合理性。
- 第 23/十四节：游戏时间进度合理性。
- 第 24/十五节：Kody 审查完成前绝对禁止合并（含 HEAD SHA 绑定、线程处理、等待调度、门禁现状）。
- 第 25/十六节：Kodus Review Cadence = Auto-pause（开发期降 Token，合并前完整审查）。
- .kody/rules/game-timing-and-pacing.md：时序与时间进度审查规则（在线版是否生效需控制台确认）。

## 6. 多 Agent 执行记录

| Agent | 任务 | 结果 |
| --- | --- | --- |
| web-ci | PR #47 CI 修复 | PASS，已合并 |
| web-parity | Web 首永恒对齐 + #49 线程修复 | PASS，PR #49/#50 已合并 |
| facts-agent | 事实库记录 | PASS，PR #161 已合并 |

## 7. 阻塞与遗留

- **Android 180 分钟 FAIL（预计）**：真新档 Reality 后 IP 乘数不足；需下一轮专项优化（不伪造、不跳过）。
- Kody 无稳定 Required Check：合并门禁为 Agent 流程约束。
- Web 部署链路需 `PAGES_DEPLOY_TOKEN`（本次以仓库所有者直接触发 Pages 工作流完成）。
- 网络：artifact 下载需分段并行（单线程约 0.4MB/min）。
## 8. R114 与本次长跑的关键差异（22:20 补充，运行时证据）

| 项 | R114-01（PASS） | 本次 30210002 |
| --- | --- | --- |
| Reality 后 auto.eternity.isActive | 5 秒内 true | 持续 false |
| Reality 后 autoEternityUnlocked | true | false |
| Reality 后 gate reason | cannot-eternity（gain 1e1089214 快速增长） | eternity-hold / rate-limit（IP 慢涨） |
| Reality 后每秒 infinities | 数万级 | 约 100 万（后被限流为每 60s） |

**结论**：R114 在首次 Reality 前已把原版「自动永恒」升级/解锁建立起来，Reality 不会关闭它，因此 canEternity 一出现就自动结算、Eternity 里程碑乘数持续生效；
本次 candidate 的 `etUnlock=false`，原版自动永恒在 Reality 后不可用，只能靠 MOD gate 驱动，而 gate 需要当前 IP ≥ 1.8e308，形成「每现实约 150 分钟」的慢循环。

**下轮最小修复方向（未实施）**：
1. 在首次永恒阶段确保购买原版「自动永恒」Eternity Upgrade（真实商店入口），使 reality 后 etUnlock 保持 true。
2. 或在 reality 后为 bootstrap 窗口提供与 Web 一致的时间尺度加速（需双端对照与 180 分钟回归）。
3. 不改 canEternity 判据、不写解锁位、不伪造结算。

## 9. 本轮最终状态（22:52 收口）

| 项 | 状态 | 证据 |
| --- | --- | --- |
| R115-01 180 分钟 verdict | FAIL | reports/R115-01/avd-evidence/run-180min-fixed/ |
| Android P0 修复链 | 已合并 | PR #158/#160/#161/#162，main f178a21e |
| 30210002 candidate | 构建 PASS | run 43874504725，APK SHA 60e0b5ae… |
| 180 分钟真新档（30210002） | **FAIL_EARLY** | reports/R116-01/avd-evidence/run-180min-30210002/verdict.json |
| 根因追踪 | OPEN | GitHub Issue #163（含 300s 限流实验证据） |
| Android 稳定版发布 | BLOCKED | 180 分钟未达标，本轮不发布 |
| Web PR #47/#49/#50 | 已合并并上线 | oreki.net deployment.json = 8bac6b9c |
| 长期规则 | 已落地 | AGENTS.md 第 21-27 节 + .agent-runtime/MULTI_AGENT_RULES.md 第 12-18 节 |

### FAIL_EARLY 数据

- 运行 3060s（预期 10800s），首次无限 155.4s、首次永恒 396.1s、首次现实 637.4s。
- IP：e16(637s) → e73(1200s) → e78(1531s) → e91(3038s)，增速由约 6 数量级/100s 衰减到 0.43 数量级/分钟。
- 300s 限流实验（a15fc0bb）显示 IP 在 e92 停滞 2 分钟 ⇒ 单次坍缩仅 +1 数量级，瓶颈是 maxAM 增长率。

### 下轮（同一 Goal，不重开）

1. 查 reality 后 dimensionBoosts/galaxies/ipMultUpgrades 增长与自动购买器执行情况。
2. 对照 R114-01 同阶段 AM 增长快数百倍的原因（可能维度/星系自动购买或倍率差异）。
3. 修复后用 10 分钟定向窗口验证 IP 增速，再重建 candidate 与 180 分钟长跑。
4. 长跑 PASS 后才走 acceptance/verify/release gate/四渠道。

## 10. Round 2 追加（2026-11-16 23:13）

### 逆向定位（JADX 源码 work/output_code_321_r88）

- `prestige/e` = 原版 `Infinity` 类：`e.d()`=gainedInfinityPoints；`e.i()`→`e.h()`(infinity)→`e.g()`(giveInfinityRewards)→`e.k()`(resetPlayer)。
- `prestige/c.g()` 用硬编码 `308.0` 计算：`10^((log10(IP + e.d()) / (308.0 - mh3.d.h(0))) - 0.7) * mult`。
- 运行诊断：`gainLog=5.3876866E7`（div30 已生效），但 IP 仅 3.29e94→7.30e94/16s，crunch 时无跳变。
- 结论：投影与实际结算不同源；需在 `e.g()` / `Player.infinityPoints` 写入点确认，或将注入改到 `c.g()` 的 308 表达式。证据见 Issue #163 评论。

### 规则新增

- AGENTS.md 第 28 节：自动购买器由 MOD 调度器全权托管（Tick 同步、手动修改下一 Tick 恢复、双端一致、验证要求）。

### Android 发布状态

- 仍未发布；阻塞于 Issue #163（IP 结算路径）。公开最新仍为 30210001。

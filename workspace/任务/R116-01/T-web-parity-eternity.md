# T-web-parity-eternity — R116-01：Web 首次永恒引导与 Android 驻留语义对齐

## 0. 归属
- 轮次 R116-01 / 任务 T-web-parity-eternity
- 负责 Subagent：web-parity
- 优先级：P1（双端体验一致性）
- 仓库：`/home/oreki/AD-Oreki-Unified/web/AD-Oreki-Edition`
- 新建工作树：`/home/oreki/AD-Oreki-Unified/worktrees/web/r116-parity`，分支从 `main`（`8482a5b9d76b`）新建 `r116-01/eternity-parity`

## 1. 只允许修改
- `src/core/oreki-eternity-automation.js` 及相关最小依赖（若必须，列出理由）
- 新增/修改该模块的 Node 单元测试（沿用仓内现有测试位置与风格）
- 报告：`/home/oreki/AD-Oreki-Unified/reports/R116-01/agents/web-parity.md`
不得修改：`.github/`、`scripts/audit/`、`scripts/tests/test_no_deepseek_ci.py`（这些属于另一个 Subagent 的所有权）、部署配置、Android 仓。

## 2. 已知事实
- Web main = `8482a5b9d76b`；上游冻结，不升级基线。
- Web 已有首次永恒引导模块：`src/core/oreki-eternity-automation.js`（约 853 行起 `[R104 P0] 新档引导`）。
- Android 的等价修复在 `r115-01/p0-first-eternity-dwell` 分支：
  `worktrees/android/r115-p0-gate/app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiAutoEternityGate.kt`
  - `FIRST_ETERNITY_DWELL_MS = 180_000L`
  - 语义：只约束「自动化替玩家按首次永恒」；玩家手动永恒不受影响；玩家亲自打开自动永恒开关后立即按原语义执行；已永恒过的存档不受影响；换存档/资格消失会重置计时。
- 你**不要机械复制时间戳实现**：先读 Android 代码确认真实语义（时间基准、存档归属、首次判据、冷启动），再在 Web 用等价的玩家可见语义实现。

## 3. 目标（验收语义）
1. 默认情况下（玩家未主动开启自动永恒），刚进入打破无限后不会瞬间替玩家完成首次永恒；应有一个玩家可感知的时间窗口（与 Android 一致的 180 秒玩家可见语义）。
2. 玩家手动点击永恒不受任何人为延迟。
3. 玩家主动启用自动永恒后尊重玩家意图（不再驻留）。
4. 已完成永恒的存档不受首次引导限制。
5. 不制造额外重复结算；不伪造 EP/次数/升级。
6. 不破坏现有 ≤180 分钟通关能力（Web 历史 PASS：首次 isGameEnd=true 1931.2s，总 2111.2s）。

## 4. 验证要求（真实执行）
- Node 单元测试：新增/更新测试覆盖「未永恒+自动」驻留、「玩家已开自动」放行、「已永恒存档」不受限、「手动」不受限、存档恢复/冷启动。
- Playwright 手机视口（412×915 或仓内既有默认）：至少跑受影响阶段的 smoke；若全量长跑成本过高，做定向验证并如实标注 NOT RUN 的部分。
- 结果分项写 PASS/FAIL/BLOCKED/NOT RUN。

## 5. 交付
- 分支 `r116-01/eternity-parity` 已 commit（中文）并 push。
- 报告 `reports/R116-01/agents/web-parity.md`：语义对照表（Android vs Web）、修改说明、测试命令与真实输出、证据路径、PASS/FAIL、剩余风险。
- 完成后消息只报：任务编号 + 报告路径 + 一句话状态。

## 6. 禁止
- 不部署 oreki.net（Lead 统一部署）、不改 main、不新建 PR。
- 不碰 AVD/Android、不碰 `.github/` 与 audit 脚本。
- 不伪造测试结果；未跑写 NOT RUN。

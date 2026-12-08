# T-R116-02-02-web-scheduler（Web 调度器托管）

- Goal：R116-02；任务：R116-02-02（P1，Web 侧）
- Subagent：web-parity（复用，Web 独立工作树）
- Issue：OrekiDawson/AD-Oreki-Edition-Web#52

## 目标
Web 端所有受托管自动购买器由 MOD 调度器统一管理：Tick 与调度器一致（1s/5s/动态）、玩家手动修改后下一有效 Tick 恢复目标配置、GUI 显示真实配置、总开关关闭立即停止。

## 已确认事实
- Android 侧规则已写入 AGENTS.md §28（调度器全权托管、Tick 同步、手动恢复）。
- Web 现有实现：`src/core/` 下调度器与自动购买器模块；先读代码确认实际结构，不要假定。
- 上游冻结：不升级基线。

## 允许修改
- `web/AD-Oreki-Edition/src/core/` 与相关测试（Node/Playwright）。
- 独立工作树：`worktrees/web/r116-02-scheduler`（不存在则从 main 建）。

## 禁止
- 不修改 Android 代码、不占 AVD、不部署 Pages、不动其他 Agent 工作树。
- 不伪造购买、不跳过解锁、不改变经济平衡。

## 实施要求
1. 读现有调度器与自动购买器链，列出当前 Tick 语义与手动配置处理。
2. 实现 Tick 同步与「下一 Tick 恢复目标配置」（区分玩家关闭总开关）。
3. 补 Node 单元测试与必要 Playwright 定向测试（手机视口）。
4. 验证：1s/5s 节奏、手动关闭后恢复、修改模式/阈值后恢复、GUI 同步、总开关、存档恢复。
5. 区分「配置已恢复」与「合法购买已执行」。

## 交付
- 分支 `r116-02/scheduler-hosting` + PR（引用 Web #52）。
- 报告：`reports/R116-02/agents/web-parity-scheduler.md`（含修改、测试、PASS/FAIL/NOT RUN、Commit/PR、遗留）。

## 完成标准
至少：Tick 同步与手动恢复两项在真实 Node 测试中 PASS；Playwright 定向验证 PASS 或明确 NOT RUN 原因。
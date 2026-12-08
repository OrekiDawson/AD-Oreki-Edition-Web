# R117-01-05b：PR #170 事实库线程修正与主线同步

- 所属 Goal：R117-01
- 负责人：facts-docs
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r116-02-facts`（分支 `r116-02/facts`，HEAD ead8045b8）
- 优先级：P2（不阻塞游戏修复，但阻塞 PR #170 合并）

## 环境事实
- 项目根 `/home/oreki/AD-Oreki-Edition`；Android 主仓 `Android`；工作树 `工作树/android`。旧路径 `/home/oreki/AD-Oreki-Unified` 已不存在。
- 51 个 Android 工作树的 git 链接已由 Lead 修复，禁止 `git worktree prune`。
- PR #170：BEHIND + 4 条未解决 Kody 线程（low），checks SUCCESS。

## 任务
1. 逐条核实并修正 4 条文档线程（必须对照真实代码，不得只改数字迎合审查）：
   - `docs/FACTS.md:53` 与 `docs/facts/README.md:50` 中 `facts/game/reality.md` 行数 420 → 实际行数（自行核对，改完两边一致）；
   - `docs/facts/game/reality.md:369` 2400s `eternity-grow` 分支触发条件：补「投影不可读（gainedInfinityPoints() 返回 null）」前置条件；
   - `docs/facts/game/reality.md:372` 暂停路径 TIME 阈值：按代码实况区分 `eternity-grow` 自适应窗口（60s 起）与其他暂停原因 3600s；
   - `docs/facts/game/reality.md:371-372` 根因 3 的 5s/60s 互斥值：按代码统一口径，或把「60s 窗口不足」明确降级为已排除假设。
2. 运行仓库文档/事实检查脚本（如 `python3 scripts/check_facts_governance.py`、`check_pinned_evidence.py`；按仓库实际情况选择），结果写入报告。
3. 同步主线：`git fetch origin main && git merge origin/main`（禁止 rebase 改历史、禁止强推）；若冲突按事实优先最小解决。
4. commit（简体中文）+ push 到 `r116-02/facts`。逐条回复 4 条线程（说明改动 + commit SHA + 校验证据）并 resolve。
5. **不得合并 PR**；Kody 对新 HEAD 复审状态由 Lead 处理。完成后把新 HEAD SHA 发给 Lead。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/facts-docs.md`：每条线程的核实结论（是否真实）、改动、校验命令与结果、commit SHA、线程状态、遗留问题；状态 PASS/FAIL/BLOCKED/NOT RUN。

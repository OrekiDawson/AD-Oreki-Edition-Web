# T-R116-02-06-kody-gate（Kody 门禁核查）

- Goal：R116-02；任务：R116-02-06（P0）
- Subagent：web-ci（复用）
- Issue：Android #165 / Web #53

## 目标
核查 Android/Web 的 Ruleset、Required Checks、Kody（Kodus 在线版）实际 Check 行为，回答：能否把「Kody 对最新 HEAD 完成审查」做成可靠 Required Check；若不能，给出真实阻碍与可行替代（如 GitHub Actions 门禁脚本）。

## 必须核查
1. 两仓 Ruleset 当前 required_status_checks、strict、conversation resolution。
2. Kody 的 Check Run 名称、结论集合（pass/skipping/neutral/failure）、是否绑定 head SHA。
3. neutral/skipping 是否会被 GitHub 视为满足 Required Check。
4. GITHUB_TOKEN 兜底检查能否冒充独立 App。
5. 给出结论：可直接启用 / 需先修 Kody 行为 / 需自建门禁（附最小方案）。

## 禁止
- 不修改 Ruleset、不关闭检查、不强推、不触发付费审查风暴。
- 不占 AVD、不改游戏代码。

## 交付
- 报告：`reports/R116-02/agents/web-ci-kody-gate.md`（证据：gh api 输出摘要、结论、风险）。
- 若有可执行修复（如 CI 脚本），在独立分支提供，不直接改 main。
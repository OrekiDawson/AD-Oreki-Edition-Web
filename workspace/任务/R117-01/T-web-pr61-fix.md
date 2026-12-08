# R117-01-03b：Web PR #61 三条审查线程修复

- 所属 Goal：R117-01
- 负责人：web-test（复用）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/web/r117-01`（分支 `r117-01/web-parity`，PR #61）
- 优先级：P1（其中 high 线程影响"关闭总开关后恢复原版行为"）

## 三条未解决线程（均已读原文，判断为真实问题）

1. **high（src/core/autobuyers/big-crunch-autobuyer.js:154）**：玩家在 TIME 模式被托管层改写 `player.auto.bigCrunch.time = 3600`，关闭总开关后 `willInfinity` 落入 TIME 分支与暂停值比较，最长 1 小时不坍缩，「关闭后恢复原版行为」不成立。
   修复：托管层首次写入前记录该字段原值，在 `setEnabled(false)` 或 `apply()` 首次检测到 `enabled === false` 时写回原值并清理状态；需要 Playwright 复现"开启→托管写入→关闭→立即坍缩"。
2. **medium（scripts/check_mod_off_crunch_gate.mjs:53）**：字符串存在/顺序的静态检查无法发现生产条件被改坏（取反也 8/8 PASS）。
   修复：按仓库既有契约用 `extractGetterBody` 执行真实 `willInfinity` 体，构造 `globalThis.OrekiSmartExecutor` 缺失/开启/关闭三种情形断言返回值；测试失败要能发现条件取反。
3. **low（scripts/check_mod_off_crunch_gate.mjs:1）**：新增脚本用英文文件名，违反云端 Kody 规则「目录与文件名中文化」。
   修复：重命名为语义准确的中文名（如 `检查_关闭MOD后大坍缩闸门.mjs`），同步更新 PR 描述/文档中的调用示例；若确需英文名，在文件头注释说明技术原因。

## 要求
- 三条线程逐条回复处理结论（改动 + commit SHA + 验证证据），然后 resolve。
- 验证：Node 定向测试 + Playwright 真实浏览器复现（关闭总开关后 `willInfinity` 立即为 true，且 `player.auto.bigCrunch.time` 已恢复原值）；把证据写入 `reports/R117-01/agents/web-test.md`。
- 推送前先 `git fetch origin main` 并合并，保持快进/无冲突；禁止强推。
- 完成后告诉我 HEAD SHA；合并由 Lead 执行（需 Kody 对最终 HEAD 复审）。

## 交付
更新 `reports/R117-01/agents/web-test.md`：三条线程处置、改动、测试结果、commit SHA、遗留风险；PASS/FAIL/BLOCKED/NOT RUN 分开。

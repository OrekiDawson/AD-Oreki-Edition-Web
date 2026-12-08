# Kody PR Summary 使用规范

日期：2026-11-23
状态：全局已启用；五个已接入仓库生效，实跑验证见第 7 节。

## 1. 适用范围

当前 Kodus 团队已接入五个仓库：

- `OrekiDawson/AD-Oreki-Edition-Android`
- `OrekiDawson/AD-Oreki-Edition-Web`
- `OrekiDawson/AD-Oreki-Wiki`
- `OrekiDawson/AD-Oreki-Edition-Workspace`
- `OrekiDawson/frame-observer`

配置优先使用团队 `global` 层，各仓不再分别维护重复配置。`OrekiDawson/OrekiDawson.github.io` 暂不加入自动审查；“Review every repository” 保持关闭，不自动纳入未来新仓库。

## 2. 当前配置

Kodus 官方 CLI 0.4.22 暴露的原生配置：

| 配置 | 值 | 说明 |
|---|---|---|
| `automatedReviewActive` | `true` | 五个已接入仓库启用全局审查；未来仓仍需单独接入 |
| `reviewCadence.type` | `auto_pause` | 全局低重复节奏；Wiki 保留 `automatic` 仓库例外 |
| `reviewCadence.timeWindow` | `15` | `auto_pause` 的推送统计窗口（分钟） |
| `reviewCadence.pushesToTrigger` | `3` | 窗口内达到 3 次推送时暂停自动审查 |
| `runOnDraft` | `false` | Draft 不自动审查 |
| `summary.generatePRSummary` | `true` | 生效值为开启 |
| `summary.behaviourForExistingDescription` | `concatenate` | 保留原有 PR 描述，摘要追加 |
| `summary.behaviourForNewCommits` | `none` | 新提交不反复改写摘要 |
| `summary.customInstructions` | 简体中文五项指令 | 见下 |
| `suggestionControl.severityLevelFilter` | `medium` | 过滤纯风格与低价值噪声 |
| `suggestionControl.groupingMode` | `minimal` | 减少碎片评论 |
| 模型 | 未启用 Heavy | 继续遵守现有 Balanced、预算、余额和并发限制 |

官方原生只提供 `none / replace / concatenate` 的新提交策略，不提供“只在有效 Diff 变化时更新、忽略评论或重复触发”的精细去重。因此当前选择 `none`，优先避免每次推送重复消耗 Token；代价是同一 PR 后续有效提交不会自动刷新摘要。

Kodus 对“显式值等于系统默认值”的项可能在回读时归一显示为 `default` 层级；判断是否生效应同时核对 `set` 回执、五个仓库的最终有效值和实际 PR Summary。

## 3. 摘要内容

全局指令要求摘要基于实际 Diff 和已有证据，包含：

1. 主要变更；
2. 影响模块；
3. 兼容性与风险；
4. 实际测试证据及 `PASS / FAIL / BLOCKED / NOT RUN`；
5. 尚未解决的问题。

摘要必须使用简体中文。`CI PASS` 不等于 `GAMEPLAY PASS`；不得捏造测试、构建、Review、运行、游戏进度或发布结果。

## 4. 内容保护

- 只允许追加，不覆盖或删除任务说明、R 编号、Goal、验收标准、证据、人工 Checklist 或上下文。
- 不改变 PR 标题、标签、Review 结论或合并状态。
- 摘要只是变更说明，不是代码审查，不自动解决、关闭或隐藏 Review Threads。
- 如果原生功能实际覆盖原描述，立即停止继续使用并恢复原文；不得把部分损坏当成功。

## 5. 全局代码审查规范

全局审查指令要求：

- 只依据实际 PR Diff 和可访问证据，不审查未修改历史代码；
- 优先 Critical、High 和有真实影响的 Medium，不产生命名、格式或个人风格噪声；
- 重点检查正确性、安全、数据兼容、并发、资源释放、错误处理、构建和部署可靠性；
- 中文文件名/目录名必须同步修复实际引用，并保护构建系统、工具链、协议、API、标准路径和第三方兼容性；
- 避免根目录堆积临时文件；
- 仅在可准确安全修复时提供 suggestion，并优先使用原生行内 Review Threads；
- 不重复审查同一 HEAD/配置，不自动合并、不关闭 Review Threads、不绕过 Required Checks。

平台细节不复制进全局文本，由各仓 `AGENTS.md`、FACTS 和任务书提供。2026-11-23 的历史实测差异为 Wiki 的 `automatedReviewActive=true` 与 `reviewCadence.type=automatic`；Android、Web、Workspace、frame-observer 当时继承全局自动审查与 `auto_pause`。**2026-11-24 用户新决策要求 Workspace 单仓关闭自动 Kody**，见下方第 8 节。该变更是新目标配置，**尚未有 Kodus 平台回读证据证明生效**，不得把本文提交当成云端配置已修改。

## 6. 触发与费用

- 摘要由 Kody 原生审查流程生成，不额外触发 Heavy 审查。
- 不为了验证摘要而重复请求同一 PR HEAD 的付费审查。
- 不在评论变化、标签变化或无关提交上重复触发。
- Kody 原生配置没有单独暴露“只生成 Summary”的命令；如果 Summary 与代码审查共用一次模型调用，按该次审查的真实用量计费。
- 需要核对费用时使用 `kodus usage tokens --by pr/review/model --json`，不得凭推测填写金额。

## 7. 验证记录

初始核验：

- 五个仓库的 `summary.generatePRSummary` 生效值为 `true`；
- `behaviourForExistingDescription=concatenate` 来源为 `global`；
- `behaviourForNewCommits=none` 为原生默认生效值；
- 自定义简体中文指令来源为 `global`。

实跑验证选择本来就需要审查的低风险 PR，不创建仅为摘要的额外 PR：

- Android PR #257：生成前后证据保存在 `测试与验收/R125/Kody-PR-Summary-20261122/`；
- 原描述是当前摘要的精确前缀，`ORIGINAL_BODY_PREFIX=PASS`；
- `kody-pr-summary:start/end` 各 1 个，30 秒复核未重复生成；
- 标题、标签和 Milestone 均未改变；
- 摘要包含主要变更、影响模块、双端影响、风险、真实测试与未解决问题；
- Kody 用量按任务分开统计：本 PR `prSummary` 为 23,592 tokens；按该次 DeepSeek Flash 同模型单价折算约 `$0.00893038`，不是代码审查 PASS 或独立官方账单行；
- 本次实际运行在全局指令从六项更新为五项前开始，因此正文包含六节；后续审查使用新的五节全局指令。
- 若摘要尚未生成或功能未兑现，状态如实记 `NOT RUN / BLOCKED`，不虚构。

2026-11-23 复核：

- 已通过 Kodus CLI 重新写入并回读五个仓库的自动审查、Draft 关闭、摘要开启、`concatenate`、新提交 `none` 与 `medium` 过滤；全局层 `reviewCadence.type` 写入 `auto_pause`，Wiki 仓库级回读仍为 `automatic`；
- Android PR #257 再次核对：原 `## 单一目标` 1 个，摘要 start/end 标记各 1 个；
- 当日 `prSummary` 独立用量为 135,496 tokens；Kodus 未给该任务区域单列美元金额，账单总额仍以 Token Usage 总表为准。

## 8. Workspace 单仓自动审查停用（2026-11-24 最新规则）

**作用域仅为** `OrekiDawson/AD-Oreki-Edition-Workspace`。所有分支推送、PR 新建/更新/Ready 及重新开启，不得自动触发 Kody Code Review 或收费 PR Summary；不关闭 Android/Web/Wiki/frame-observer 的仓库既有审查设置。必要时仅在用户明确允许具体 PR、预算可用且核实重复请求状态后人工发起审查。现有 GitHub CI、Ruleset、事实核对和人工 Review 不因停用自动 Kody 而自动取消；若 Kody 被设为 Required Check，必须依法调整保护规则才能合法合并。

**操作要求**：在 Kodus 的 Workspace **仓库级**有效配置里单独设置 `automatedReviewActive=false`，不要修改团队 `global`。请先检查现行 `kodus config remote keys --json` 和仓库作用域的正式 CLI 语法，再执行仓库级设置；不要凭本文猜测仓库选择参数。之后用 Kodus 非收费配置查询验证 Workspace `effective=false`，并核查其它仓库值未变化。不得为了验证开关而创建测试 PR 或触发付费 Kody。DeepSeek 当前 HTTP 402 / 余额不足时保持任何收费调用暂停。

2026-11-24 已通过 Kodus CLI `0.4.22` 将 Workspace 仓库级 `automatedReviewActive` 设置为 `false` 并回读确认：Workspace 生效值为 `false`、来源为 `repository`；团队 Global 仍为 `true`，Android、Web、frame-observer 仍继承 `true`，Wiki 仓库级仍为 `true`。本次配置修改未创建测试 PR，也未触发新的付费审查。

## 9. 变更与回滚

修改全局配置使用：

```bash
kodus config remote set global automatedReviewActive true --json
kodus config remote set global reviewCadence.type auto_pause --json
kodus config remote set global summary.generatePRSummary true --json
kodus config remote set global summary.behaviourForExistingDescription concatenate --json
kodus config remote set global summary.behaviourForNewCommits none --json
kodus config remote set global summary.customInstructions "<指令>" --json
```

需要停止自动审查时设置：

```bash
kodus config remote set global automatedReviewActive false --json
kodus config remote set global reviewCadence.type manual --json
```

需要只关闭摘要时设置：

```bash
kodus config remote set global summary.generatePRSummary false --json
```

具体命令和允许值以当前 `kodus config remote keys --json` 为准；不自行开发替代摘要系统。

# R117-01-07：三个规则 PR 的未解决审查线程修复与合并收口

- 所属 Goal：R117-01
- 负责人：facts-docs（复用）
- 优先级：P2（治理），但阻塞三个 PR 合并
- 资源：不需要 AVD；不要动 Android/Web 源码仓工作树

## 背景
六仓「Agent 主动管理 Issues/PRs」规则 PR 中，#175(Android)、#60(Web)、#18(Pages) 已合并。
剩余三个 PR 的 Kody 结论为 pass，但各有未解决 review thread，且都是**真实的文档一致性问题**，需要先修再合并：

### 1) OrekiDawson/AD-Oreki-Edition-Workspace #5
- 线程：`.agent-runtime/MULTI_AGENT_RULES.md:275` —— 「Kody Skipped 处理口径」与本仓 `AGENTS.md` 第 25 节第 2 条（约 261 行）、第 29 节第 4 条（约 305 行）的摘要口径**相反**：一边要求继续触发复审，一边要求停手记 BLOCKED。
- 修复：在同一 PR 分支内统一口径。建议权威原文写：先核对既有 Kody 审查是否覆盖**当前 HEAD**；已覆盖则不重复触发；未覆盖且确有新提交才按官方方式触发；无有效结论时记 BLOCKED。并把 AGENTS.md 两处摘要同步为同一口径（引用权威原文，不复制细节）。

### 2) OrekiDawson/AD-Oreki-Knowledge #55
- 线程 A（high）：`AGENTS.md:133` §10 第 4 条把「全部 Review Threads 已处理」写成合并前置条件，与 §8 的「未解决为零」冲突 → 改为「全部 Review Threads 已**解决**（未解决数为 0）」。
- 线程 B（medium）：`AGENTS.md:137` 复制了跨仓审查等级与 Android 专属资源规则（AVD/签名），会静默过期 → 改为**引用** Android/Web 仓的规则与 `docs/AGENT_GUIDE.md`，删除本仓不该承担的细则；保留本仓自身适用范围。

### 3) OrekiDawson/frame-observer #3
- 线程（low）：`AGENTS.md:83` §10.5 越权规定「全部仓库」的 Kody 审查级别 → 改为「本仓遵循工作区统一规则，审查级别由各仓/云端配置决定；本仓不擅自设定其它仓库级别」，去掉无法在本仓核验的跨仓规定。

## 要求
1. 三个 PR 各自的未解决线程必须**逐条回复**（说明改动 + commit SHA），然后 resolve。
2. 只改这些规则文档的对应段落，不做无关重写；全文使用简体中文。
3. 每个 PR 用**快进推送**更新分支（不强推、不改历史），推送后检查 CI 与 Kody：Kody 若因新提交需要复审，按官方方式触发一次，等待完成并读取全部普通评论/线程。
4. 只对**最终 HEAD** Kody 完成、0 未解决线程、CI 通过的 PR 执行合并（`gh pr merge --merge`，禁止 --admin/--auto 规避）。
5. 任一 PR 未满足门禁则保留 BLOCKED，写清原因，不得强行合并。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/rules-prs.md`：每个 PR 的线程处置、改动、commit SHA、CI/Kody 状态、合并结果（PASS/FAIL/BLOCKED/NOT RUN）。

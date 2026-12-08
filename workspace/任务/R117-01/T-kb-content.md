# R117-01-09：知识库真实内容更新（修正过期事实 + 部署 + 线上核验）

- 所属 Goal：R117-01
- 负责人：repo-triage（复用）
- 仓库：OrekiDawson/AD-Oreki-Knowledge
- 优先级：P1（长期规则：每两天至少一版，且必须真实内容 + 成功部署 + 线上核验）

## 用户明确口径
- **纯规则/纯配置修改、空提交、无关格式化、只改索引都不算「一版」**。
- 一次合格版本必须：① 真实内容更新（修正过期事实/补来源/完善条目）；② 通过 KB PR check、Kody 基础审查、版权与许可检查；③ 成功部署（Deploy wiki to GitHub Pages）；④ 线上核验（发布后抓取目标页面，确认新内容已上线）。

## 本批目标（按优先级）
1. **Issue #49**：核实并修正 Wiki 中过期的 MOD `versionCode` 口径。事实来源必须是 Android 仓已发布 Release 或 `scripts/release-gate-policy.json` 在该提交的真实值，不要凭猜测；给出版本号、来源链接/提交 SHA 与核对方式。注意区分「原版基线 versionCode」和「MOD 独立发布 versionCode」。
2. 同一批修正其它**已证实**的过期事实（如已失效链接、旧版本号、已废弃流程），每条附来源。
3. 至少完善 1 个条目的结构与来源（不整篇重写、不批量造页）。

## 执行要求
- 先在仓库内定位引用点（rg 搜 versionCode/30210000/30210001 等），列出文件与行，再改。
- 每批提交写简体中文说明：批次、条目清单、来源、改动范围。
- 开 PR（若直接推 main 的既有流程允许且为低风险文档改动，可按该仓规则执行；否则 PR），等 KB PR check 与 Kody 基础审查通过后合并。
- 合并后等待 Deploy wiki 工作流成功，然后**实际抓取**受影响页面 URL，确认新内容出现在线上（保存 URL + 关键片段作为证据）。
- 若部署或线上核验失败，不得声称完成；记录 FAIL/BLOCKED 与原因。

## 交付
更新 `/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/repo-triage.md`：本批条目、来源、commit/PR、部署 Run ID、线上核验 URL 与证据、PASS/FAIL/BLOCKED/NOT RUN，以及下一截止（最近合格版本时间 + 2 天）。
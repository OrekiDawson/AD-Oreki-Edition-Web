# T-wiki-translation-batch16

- Goal：R114-01（Wiki 翻译 P2）
- Subagent：wiki-translation（原版 Wiki 中文翻译）
- 优先级：P2（不阻塞主线；不占 AVD）

## 范围
- 仅 `content/original/**`、`docs/translation/reviews/**`、glossary/manifest 状态字段；**不碰**导航/index/分类页/MOD 技术文（wiki-editorial 范围）。
- 继承已合并的四级验收口径：TRANSLATED / STRUCTURE CHECKED / REVIEWED / VERIFIED AGAINST GAME；结构检查不得标 REVIEWED。

## 实施要求
1. 继续下一批原版文章翻译（天神子页面 Quotes、Pelle/Upgrades、符文/复兴等按现有批次计划），每篇对照原站 revid，保留事实/公式/表格/引语，动态文案解释真实规则。
2. 每篇完成：结构核对（章节/表格/公式/来源字段）通过标 STRUCTURE CHECKED；未做逐段语义审校不升 REVIEWED。
3. 验证：check-content / check-translation / quartz build / verify-build / acceptance（Chromium 412×915 抽查）。
4. 交付：独立分支 + 中文 commit + PR（base main，不合并）+ 报告 `reports/R114-01/agents/wiki-translation-batch16.md`（本批文章清单、revid、状态、验证输出、PR）。reply ≤10 行。
# T-wiki-translation-batch19

- Goal：R114-01（Wiki 翻译 P2）
- Subagent：wiki-translation（复用，连续第 5 批）
- 优先级：P2（不占 AVD）

## 已确认事实
- batch18 已合并（#39）：STRUCTURE CHECKED 48/68 (70.6%)，剩余 20 篇；超大页 Tickspeed/Perks/Automation/Glyphs/Achievements 未拆。
- 四级验收口径不变：结构检查 ≠ 语义审校，不得升 REVIEWED。

## 范围
- 仅 content/original/**、docs/translation/**、glossary；不碰 index.md/导航/分类页/MOD 技术文。
## 要求
1. 本批：先做 Tickspeed（22.9KB）单篇整页，再做 Perks（15.5KB）与 Automation（17.6KB）；若单篇耗时可控可加 1 篇。
2. 对照原站 revid；保留公式/表格/图片说明；动态文案解释真实规则；术语用官方游戏内中文。
3. 结构核对通过标 STRUCTURE CHECKED。
4. 验证：check-content/check-translation/build-index/quartz build/verify-build/acceptance(Chromium 412×915)。
5. 交付：分支+中文 commit+PR（不合并）+报告 reports/R114-01/agents/wiki-translation-batch19.md；reply ≤10 行。
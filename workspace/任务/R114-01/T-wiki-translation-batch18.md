# T-wiki-translation-batch18

- Goal：R114-01（Wiki 翻译 P2）
- Subagent：wiki-translation（复用，连续第 4 批）
- 优先级：P2（不占 AVD）

## 已确认事实
- 已合并：batch16（#37）、batch17（#38）；coverage STRUCTURE CHECKED 44/68 (64.7%)，剩余 24 篇。
- 四级验收口径：TRANSLATED / STRUCTURE CHECKED / REVIEWED / VERIFIED AGAINST GAME；结构检查不得标 REVIEWED。

## 范围
- 仅 `content/original/**`、`docs/translation/**`、glossary；不碰 index.md/导航/分类页/MOD 技术文。
## 要求
1. 本批优先：Tickspeed、Perks、Automation、挑战明细等中长页（4~6 篇，超大页 Glyphs/Achievements 可分次）。
2. 每篇对照原站 revid；保留公式/表格/图片说明；动态文案解释真实规则；术语用官方游戏内中文。
3. 结构核对通过标 STRUCTURE CHECKED；未逐段审校不升 REVIEWED。
4. 验证：check-content/check-translation/build-index/quartz build/verify-build/acceptance(Chromium 412×915)。
5. 交付：独立分支+中文 commit+PR（不合并）+报告 `reports/R114-01/agents/wiki-translation-batch18.md`；reply ≤10 行。
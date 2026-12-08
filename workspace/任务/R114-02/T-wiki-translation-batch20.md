# T-wiki-translation-batch20

- Goal：R114-02（Wiki 翻译 P2，不占 AVD）
- Subagent：wiki-translation（复用，连续第 6 批）
- 优先级：P2

## 已确认事实
- 已合并 batch16–19：coverage STRUCTURE CHECKED 50/68 = 73.5%；剩余 18 篇（Glyphs 62.4KB、Achievements 37.8KB、Automation 17.6KB 等超大页）。
- 四级验收口径不变：结构检查 ≠ 语义审校，不得升 REVIEWED。

## 范围
- 仅 content/original/**、docs/translation/**、glossary；不碰 index.md/导航/分类页/MOD 技术文。
## 要求
1. 本批：Automation（17.6KB）整页 + 1–2 篇中等页；Glyphs/Achievements 按单篇分批。
2. 对照原站 revid；保留公式/表格/图片说明；术语用官方游戏内中文（时间之理等）。
3. 结构核对通过标 STRUCTURE CHECKED；未审校不升 REVIEWED。
4. 验证：check-content/check-translation/build-index/quartz build/verify-build/acceptance(Chromium 412×915)。
5. 交付：分支+中文 commit+PR（不合并）+报告 reports/R114-02/agents/wiki-translation-batch20.md；reply ≤10 行。
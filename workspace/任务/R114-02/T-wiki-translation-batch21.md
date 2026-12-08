# T-wiki-translation-batch21

- Goal：R114-02（Wiki P2）
- Subagent：wiki-translation（复用，第 7 批）
- 优先级：P2

## 已确认事实
- batch16–20 已合并：STRUCTURE CHECKED 53/68 = 77.9%；剩 15 篇（Glyphs 62.4KB、Achievements 37.8KB 等）。

## 要求
1. 本批：**Achievements**（37.8KB）整页（若单篇过大可按章节分批但需保持单一文章完整性）；再加 1 篇中等页。
2. 结构检查通过标 STRUCTURE CHECKED；未审校不升 REVIEWED。对照原站 revid，保留公式/表格/图片说明，术语用官方中文。
3. 验证：check-content/check-translation/build-index/quartz build/verify-build/acceptance(Chromium 412×915)。
4. 交付：分支+中文 commit+PR（不合并）+报告 reports/R114-02/agents/wiki-translation-batch21.md；reply ≤10 行。
5. 范围仍限 content/original/**、docs/translation/**、glossary，不碰导航/分类页/MOD 技术文。
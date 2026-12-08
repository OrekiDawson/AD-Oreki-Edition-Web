# T-wiki-translation-batch17

- Goal：R114-01（Wiki 翻译 P2）
- Subagent：wiki-translation（原版 Wiki 中文翻译；复用，连续第 3 项任务）
- 优先级：P2（不占 AVD）

## 已确认事实
- 上一批（batch16）4 篇已 STRUCTURE CHECKED，PR #37 由 Lead 合并；coverage 39/68 (57.4%)，剩余 29 篇 NOT STARTED。
- 四级验收口径已定：TRANSLATED / STRUCTURE CHECKED / REVIEWED / VERIFIED AGAINST GAME；结构检查不得标 REVIEWED。

## 范围
- 仅 `content/original/**`、`docs/translation/**`（含 manifest/batches）、glossary；**不碰** index.md/导航/分类页/MOD 技术文（wiki-editorial 范围），不重复 PR #31 的天神 Quotes。

## 实施要求
1. 本批优先：Tickspeed（时间维度/加速）、Glyphs（符文总览）、Achievements（成就总览）、Imaginary Upgrades、Glyph Alchemy、Perks 等长表/机制页（按剩余 29 篇清单选 4~6 篇）。
2. 每篇对照原站当前 revid；保留事实/公式/表格/图片说明（图片可注明未转载）；动态文案解释真实规则；术语用官方游戏内中文。
3. 每篇结构核对通过标 STRUCTURE CHECKED；不做逐段语义审校不升 REVIEWED。
4. 验证：check-content / check-translation / build-index / quartz build / verify-build / acceptance（Chromium 412×915 抽查）；贴真实输出。
5. 交付：独立分支 + 中文 commit + PR（base main，不合并）+ 报告 `reports/R114-01/agents/wiki-translation-batch17.md`（文章+revid+状态+验证+PR）。reply ≤10 行。
# T-wiki-translation-prose

- Goal：R114-01（Wiki 百科化子目标）
- Subagent：wiki-translation（原版 Wiki 全量中文翻译与逐篇校对；只改 `content/original/**`）
- 优先级：P1

## 已确认事实
- PR #33（内容质量纠正）待合并；PR #32 已定义四级验收，35 篇应为 STRUCTURE CHECKED。
- 用户要求：自然中文百科、去统一模板、不逐字硬译、不删原文细节与人物引语、公式/数值/解锁条件保真、动态文案解释真实规则。

## 允许改动
- `content/original/**.md`、`docs/translation/reviews/**`、glossary/manifest 中与译文状态相关字段。
## 禁止改动
- 禁止改导航配置/index/分类页/project-status（wiki-editorial 负责）；禁止改 Android/Web 生产代码、AVD、签名。

## 实施要求
1. 完成 #33 与 #32 的四态对齐（35 篇 = STRUCTURE CHECKED，不冒充 REVIEWED），解决冲突后 push 使 #33 CLEAN。
2. 后续批次：润色剩余天神页与列表腔页面（无名氏/V/太阳神/莱特拉/特蕾莎/鹿颈长），方法同 PR #35（列表腔→叙述、保留公式与引语）。
3. 每篇对照原站 revid；不得新增原文没有的内容。

## 最小验证
check-content / check-translation / build-index / quartz build / verify-build / acceptance + Chromium 412×915 抽查。
## 交付物与完成标准
分支 + commit + PR（不合并）+ 报告 `reports/R114-01/agents/wiki-translation-prose.md`（逐篇修改摘要、修改前后片段 2~3 组、验证输出、PR）；Lead 验收后合并。
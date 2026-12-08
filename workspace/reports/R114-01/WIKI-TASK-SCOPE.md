# R114-01 轮内补充：Wiki 百科化重构与原版 Wiki 全量中文翻译（权威任务范围）

> 本文件整合并**取代**此前所有零散 Wiki 补充指令。执行者：wiki-editorial（结构与治理）+ wiki-translation（原版全文翻译与清单）。
> 不重复 /goal，不改 R114-01 编号与计时，不影响 Android 180 分钟长跑。

## 1. 仓库与技术
- 仓库：OrekiDawson/AD-Oreki-Knowledge；站点 https://wiki.oreki.net；Quartz 5 + Markdown/frontmatter + GitHub Pages + Actions + Node 24（Node 26 会 esbuild SIGBUS）。
- 原版资料：https://antimatterdimensions.wiki.gg
- 正式规则唯一权威：content/wiki-rules.md；docs/CONTENT_QUALITY.md 仅兼容入口，不得维护第二套冲突规则。

## 2. 三分区定位（不可互相替代）
1) 原版游戏中文百科：content/original/**，逐篇完整忠实翻译许可允许的原版正文。
2) Oreki Edition MOD 专题：优先保留现有路径；新分类可用 content/mod/**；讲 MOD 玩法/自动化/Android-Web 技术/构建/存档/测试/发布。
3) 开发历史档案：content/history/**，Changelog、Release Notes、R 任务史、修复时间线、历史测试与交付记录。

## 3. 开工前必读
README.md、content/wiki-rules.md、docs/ARTICLE_TEMPLATE.md、docs/CONTENT_QUALITY.md、scripts/check-content.mjs、scripts/verify-build.mjs、scripts/acceptance.cjs、.github/workflows/pr-check.yml、.github/workflows/deploy-wiki.yml，以及实际 content/ 清单、首页、导航、搜索、分类。先检查，不得未经检查重建整站。

## 4. 反 Changelog 治理（普通条目）
- 知识按主题、历史按时间；普通条目回答：是什么/为什么/如何工作/条件与限制/已确认事实/如何验证/相关知识。
- 禁止在普通条目正文按 R 轮次无限追加；历史变化提炼进历史档案并链接。
- 页面分类：合格独立条目（保留完善）/日志型（提炼专题+历史归档）/混合型（拆分）/状态页（保留并核实日期证据）/重复（归并权威+兼容入口）/无证据（补证或标待核实）/未审核 AI 草稿（保持不公开）。
- 必须实际改造代表性高价值页面，不能只交分类清单。
- 普通条目标题不得以 R 编号/Commit/日期为主标题；正式规则页可用「反物质维度MOD Wiki:知识库规则」。

## 5. 原版全文翻译（核心新增目标）
- 要求：**逐篇、完整、忠实**翻译所有许可允许的原版游戏正文与攻略；不是摘要/摘录/热门文章。覆盖清单见第七节。
- 不得用「以下略」「请看英文原文」「只译重点」「只译前半」「压缩成摘要」冒充全文；表格、公式、数字、解锁条件、攻略步骤、警告、媒体说明、参考与相关链接都要保留。
- 原版事实错误：忠实反映 + 明确译者注/勘误 + 可核查依据；不得静默篡改；不得为迎合 MOD 改变原版机制描述；MOD 差异放独立 MOD 条目。

## 6. 版权与许可（必须先核实，再批量翻译）
- 不得因模板 CC BY-SA 标记推断全部文字/图片/第三方素材同许可；逐类核实并记录。
- 记录：原文标题、URL、页面 ID、修订 ID、贡献者入口、适用许可、特殊声明、第三方内容、是否允许译文公开分发。
- 翻译属改编：按实际许可完成署名、来源链接、许可名称与链接、翻译与修改说明、相同方式共享义务。
- 图片/图表/第三方素材单独核实；未确认的媒体不批量搬运，保留原始链接与准确说明。
- 许可不明或禁止改编 → 标 BLOCKED 并继续其它合规内容，不得因少数页面停止整个工程。
- 译文发布在自有合规站点，不向 wiki.gg 发布机器翻译。

## 7. 原版页面清单与进度
- 用 MediaWiki API/页面列表/导出等正常公开方式枚举，不按首页文章数猜测。
- 建立 docs/translation/source-manifest.json：原始标题/URL/页面 ID/修订 ID/分类/中文标题/目标 Markdown 路径/许可状态/翻译状态/校对状态/最近核实日期/来源版本。
- 区分正式正文、攻略、导航、模板、用户页、讨论页、文件与媒体；以正文与攻略为完整翻译范围，不拿模板凑数量。
- 翻译状态：NOT STARTED / IN PROGRESS / TRANSLATED / REVIEWED / BLOCKED。
- 覆盖率 = 完成翻译且校对通过的合规正文页数 / 合规正文总页数；分项报告：已完成并校对、已译未校对、翻译中、未开始、许可阻塞、媒体缺失。只有标题摘要不计完成。

## 8. 术语表
- 维护 docs/translation/glossary.md（初始：Antimatter 反物质 / Infinity 无限 / Big Crunch 大坍缩 / Eternity 永恒 / Reality 现实 / Time Studies 时间研究 / Time Theorems 时间之理 / Glyphs 符文 / Celestials 天神 / Black Hole 黑洞 / Automator 自动机），与游戏内中文本地化、项目教程核对；同一概念全文统一；首次出现可标英文原词；数学符号/公式/API/真实类名/路径/命令保留原样。

## 9. 翻译批次优先级（不是范围上限）
一批：游戏总览、Antimatter Dimensions、Dimensions、Tickspeed、Dimension Boost、Antimatter Galaxies、Infinity、Break Infinity。
二批：Infinity Dimensions、Replicanti、Eternity、Time Dimensions、Time Studies、Eternity Challenges、Time Dilation。
三批：Reality、Glyphs、Reality Upgrades、Perks、Black Hole、Automator、Glyph Alchemy、Imaginary Upgrades。
四批：Teresa、Effarig、The Nameless Ones、V、Ra、Lai'tela、Pelle。
后续：全部挑战、成就、自动购买器、记数法、术语、攻略、秘密与隐藏内容、离线进度、其余合规正文。

## 10. 质量与校对
- 每篇至少检查：章节覆盖、无无故丢失段落、公式数值准确、表格完整、机制与解锁条件未误译、术语一致、中文自然、内部链接有效、原文 URL/修订信息准确、版权署名完整、原版与 MOD 未混淆。
- 机器辅助翻译不得直接标 REVIEWED；高风险数值/条件/机制应与官方源码交叉验证。
- 每篇译文底部保留来源与许可说明，不能只在首页一条笼统声明。

## 11. 当前状态纠正（优先）
核实并纠正 Wiki 可能过期的结论：R113/R114 180 分钟长跑、Reality 阻塞与修复、AGP 原生完整游戏、Android APK 发布状态、存档兼容、Android/Web 差异。状态必须来自源码/Commit/报告/CI/设备验证，严格区分：已编译 / 可安装 / 能启动 / 功能验证通过 / 180 分钟通关 / 满足正式发布门禁。R114-01 长跑未出最终结果前只写已核实的阶段性进展；Wiki Agent 不得宣布 Android 终局 PASS。

## 12. 导航、URL 与自动化
- 优化首页、原版入口、MOD 入口、历史入口、左侧导航、搜索、相关条目、反向链接、知识图谱、手机视口、深色模式；让读者按主题检索，不依赖 R 编号。
- 保留旧 URL、检查入站链接、必要时可靠兼容入口或实际有效重定向、验证 Quartz 路由、更新内部链接、不批量删除/移动旧页面；不得假定 Pages 自动重定向。
- 轻量增量同步：保存原文修订 ID、检测更新、标记需重校、补新增页面、避免重复翻译、保留人工修改、不无条件覆盖；控制请求与 API 成本，不加无价值定时任务。

## 13. 内容质量 CI 与构建验收
- 复用 scripts/check-content.mjs：frontmatter、内部链接、敏感信息、关键术语、正式规则页、AI 草稿隔离。
- 增加定向检查：专题不得退化为连续 R 日志；译文页必须关联原文；译文许可与来源字段完整；分类合理；原版与 MOD 边界清楚；新增页有导语；历史归档允许正常记录 R 编号。
- 只做机器可靠判断；避免大量脆弱正则会误伤；不引入无必要依赖。
- 构建：npm ci → npx quartz plugin install --from-config → node scripts/check-content.mjs → npx quartz build → node scripts/verify-build.mjs；Chromium 手机视口用 scripts/acceptance.cjs。重点验证首页、原版页、搜索、分类导航、旧链接、反向链接、图谱、移动端无溢出、AI 草稿未公开、译文版权说明可见。

## 14. 交付与 PR
- 每批：实际修改 → 最小验证 → 中文 Commit → 独立分支 push → PR → Required Checks → 合规后合并 → 正式 Actions 部署 → 验证线上与 HTTPS。不得绕过 CI/Ruleset/受保护环境，不手工替换 Pages。
- Wiki 任务不触发 Android APK 构建与四渠道发布。
- 按主题分批交付可独立阅读的文章；不要等全部翻译完成才第一次 PR。

## 15. 分工与文件边界（避免并发冲突）
- **wiki-editorial**：content/wiki-rules.md、content/ 其余（MOD 专题、history、导航、首页）、docs/ 规则与模板、scripts/ 内容检查、workflows 内容侧；负责现有 Changelog 治理、状态纠正、导航与历史归档、内容质量把关。
- **wiki-translation**：仅 content/original/**、docs/translation/**（source-manifest.json、glossary.md、进度清单）；负责原版页面清单、全文翻译、术语表、来源与许可记录、增量同步脚本（不得与 editorial 抢同一脚本文件）。
- 各自独立 worktree 与分支；PR 分开；合并顺序由 Lead 决定；禁止并发修改同一文件。
- 需要时第三名 wiki-validation 仅负责链接/Quartz 构建/CI/移动端验证（复用现有脚本，不改正文），由 Lead 视负载决定是否增设。

## 16. 验收标准（汇总）
- 百科化：完成页面分类；主要日志型页面实际治理；形成可独立阅读专题；历史归档明确；普通条目不再无限追加 Changelog；正式规则已更新；旧 URL 得到保护。
- 原版翻译：合规清单完整可复核；每篇对应独立中文页；合规页最终全文翻译；公式/表格/条件/攻略无无故缺失；术语统一；原文版本/来源/署名/许可完整；未校对不得标 REVIEWED；不可译有 BLOCKED 记录；支持修订增量检测。
- 工程：内容检查通过、Quartz 构建通过、Chromium 手机视口通过、PR 与 Required Checks 通过、合规变更已部署、HTTPS 正常、不影响 Android/Web 主线与稳定版。
- 全量翻译是长期覆盖目标；不得在只完成部分页面时宣称全站翻译完成。

## 17. 进度汇报格式（每批）
本批改写/翻译页面清单 + GitHub 链接、实际完成正文说明、翻译与校对状态、版权核查情况、CI 与构建结果、PR/Commit SHA、Pages 部署状态、后续任务。所有结果标 PASS/FAIL/BLOCKED/NOT RUN。
# 维护说明

统一仓候选使用根目录的 `.github/workflows/wiki-ci.yml` 独立运行 Wiki 构建和手机、桌面浏览器验收。工作流只保留验证产物；迁移期 `wiki.oreki.net` 仍由原 Wiki 仓部署。

在 `wiki/` 下可运行 `bash scripts/verify-site-build.sh --source-only` 检查源码，或传入一个尚不存在的构建目录运行完整 Quartz 验证。完整构建需要 Node 24 和锁定依赖；源码检查、构建、浏览器验收及部署分别取证。

## 仓库形态

薄仓库：只保存 `content/`（Markdown）、`quartz.config.yaml`、`scripts/`、`.github/`。
构建时由 `scripts/bootstrap-quartz.sh` 克隆**固定版本**的官方 Quartz 5 源码（pin 在脚本内），再叠加本仓库内容。

> 本地 Node 26 构建会触发 esbuild service SIGBUS。CI 已固定 Node 24；本地请使用 Node 24（`.node-version` 也指向 24.x）。若本机默认是 Node 26，可用 nvm 安装 24 后在构建 shell 中切换。

## 规则文件

- 唯一权威编写规则：`content/wiki-rules.md`（公开页面 `/wiki-rules`）。
- `docs/CONTENT_QUALITY.md` 是兼容入口，只保留摘要与指向；`docs/ARTICLE_TEMPLATE.md` 是编辑模板。
- 公开编辑原则只在 `content/wiki-rules.md` 维护；内部执行规则与审查流程由 `AGENTS.md`、`docs/AGENT_GUIDE.md` 和本维护说明承接。当前工作读 [Workspace 常驻任务书](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/blob/docs/permanent-taskbook-unified-architecture/%E4%BB%BB%E5%8A%A1%E4%B9%A6.md) 中的 Wiki 队列，逐页证据留在既有台账与报告。

## 日常流程

1. 修改/新增 Markdown（必须含 frontmatter `title`；专题条目要有中文导语与就近来源）。
2. 内部链接用 `[[页面名]]`；CI 会检查断链。改写已发布小节时，将旧锚点保留在对应内容旁。构建流程保留 Quartz 旧地址跳转中的书签片段，浏览器回归会检查旧路径能否跳到新页面的小节。
3. 专题条目按读者任务写当前可验证的知识：玩家教程讲实际玩法；开发者文档按入门教程、操作指南、技术参考或原理说明择一组织，技术时间线归内部档案或源仓报告，不要把单一“项目状态报告”模板套遍全站。
4. PR -> `KB PR check`（构建 + 内容检查 + 产物检查）。
5. 合并 main -> `Deploy wiki to GitHub Pages`（构建、部署、线上验收）。

浏览器验收脚本不把 Playwright 写进生产依赖。干净检出首次运行前执行
`npm i -D playwright`；若使用外部已安装模块，设置
`KB_PLAYWRIGHT=<模块绝对路径>`。站点地址可用 `KB_URL=<URL>` 覆盖。

## 玩家专区重构的最小编辑流程

实际页面范围及候选稿见 `docs/玩家专区重构台账.md`；译文覆盖率只能按 `docs/translation/source-manifest.json` 统计，不能按文件数冒充审校进度。

1. 先标明页面是机制百科、入门教程、分阶段攻略、FAQ/故障，还是忠实的原版翻译；根据读者阶段与问题选择标题和顺序，不批量套相同文章模板。
2. 核对真实原版修订、MOD Android/Web 实际版本和玩法条件；导出、导入存档与升级应先保护数据；游戏速度和 180 分钟目标不能写成人人保证。
3. 新稿/大改必须逐条核对数值、解锁、实际操作、中文自然性、重要来源与许可；手机阅读、游戏实测没做则写 `NOT RUN`。独立审校可作为增强项；PR Ready、Kody/Quartz PASS 不等于事实核查或线上验收完成。
4. 执行顺序以当前任务书、根 AGENTS.md 与 AGENT_GUIDE.md 的内容治理要求为准；当前按已认领候选稿、导航、原版/MOD 对照、下载与存档安全的成熟度滚动推进，不以固定页面数量作为目标；保持旧 URL 和 `aliases`，不能删除唯一来源或用多页复制同一事实。

## 开发者专区重构的最小编辑流程

**规则修改不代表存量正文已经合格。** 每批只选一组直接相关的页面，按以下顺序操作：

1. 读现有文章与真实 Android/Web 仓库，在 PR 说明本批的读者任务、目标类型、所读源码 Commit、保留/精修/归档/合并判定。先更新开发者首页与共享核心入口，再核对调度、存档、构建和故障排查。旧 Android 的独立业务与 DEX 技术按适用版本保留。
2. 为**架构/原理说明**确认关键模块和数据流；为**操作/排障指南**确认脚本、命令前提、输入、输出与失败恢复；为**参考**核实接口、字段与参数。可执行步骤尚未跑过则写 `NOT RUN`，不得用占位参数假装已验。
3. 原始取证放源仓或历史档案，Wiki 保留准确解释和固定源码修订与文件路径。不删除唯一证据、不把 AI Summary 当成文章，不因统一排版改动无关页面。
4. 写完由作者记录按任务核对的事实、源码、可操作性、语言质量、检查范围和未运行项目；批次复审 Agent 先完成同批页面的事实、文笔、重复内容和可读性检查，Lead 完整阅读重点、高风险和争议页面，并抽查普通合格页面。发现实际问题、必要批次复审未完成或应由 Lead 完整复审的页面尚未复审时标 `EDITORIAL_BLOCKED`，并与 CI/Review Check 分开；其他审稿意见可作为增强项，不能替代必要复审。
5. 迁移前保留旧 `aliases`，定向检查链接、索引、Quartz 构建；上线后才可声称 Pages/HTTPS 已验。纯规则修改无需真实游戏长跑。

公开编辑原则只在 `content/wiki-rules.md` 维护；具体执行要求见内部维护文档。示例和选题方法见 `docs/ARTICLE_TEMPLATE.md` 与 `docs/AGENT_GUIDE.md`。不为了防止人为错误新增昂贵的全文 AI 检查或复杂生成流水线。

## 内容检查（`scripts/check-content.mjs`）

机器可判断的规则会被 CI 拦截，当前包括：

- frontmatter 与 `title` 存在，规则页标题固定；
- 普通条目标题不带命名空间前缀；
- 内部 `[[链接]]` 可达；
- 敏感信息与私有路径扫描；
- 未审核 AI 草稿不得作为正式内容被引用；
- 反日志化：普通条目不得出现「## R113-01」这类轮次章节，新增条目必须有主题导语；
- 双专区入口 `/player/`、`/developer/` 与真实分类内容必须存在；玩家页不得出现 AI Summary。
- 内部历史归档不得进入公开内容树、搜索或导航；旧历史入口保留兼容跳转。
- 移动页面必须写旧 URL alias，并验证旧分类入口和旧页面仍可访问。

流畅性、解释深度与事实真实性仍依靠人工复核，CI 不做逐字审计。

## AI 草稿自动化已停用（2026-11-17）

已按用户要求移除 `.github/workflows/ai-knowledge-sync.yml`，不再在每天 18:30 触发 DeepSeek 模型调用或生成草稿 PR，也不新增其他自动 AI 草稿任务。需要新的 Wiki 条目时，仅根据用户明确提出的内容和实际来源执行人工核验、正常 PR 与审阅。

保留历史 `content/ai-drafts/`、`.ai/state.json`、`evidence/ai-sync/` 和 `scripts/ai/` 用于追溯，均不再由定时 Workflow 自动执行。不要为恢复旧同步任务而自行调用模型或创建新的触发器。

正常 `KB PR check`、Quartz 原生搜索、Pages 与 HTTPS 验证继续运行；外部 GitHub App 的真实审查状态以 GitHub 为准，避免把旧文档中的「未启用 Kody」当作现状。人工内容审阅与版权核验要求保持不变。

## 历史归档工作流

1. 内部时间性材料保存在仓库内部档案（如 `archive/wiki-history/`）或 Android/Web 源仓报告，不进入 Quartz 公开内容树、导航、搜索或索引。保留唯一证据。
2. 记录当时结论、当前有效性、适用版本及固定原始链接；现行专题只提炼有长期阅读价值的知识。
3. 旧公开历史地址保留有效兼容跳转；核对引用、旧 URL 和实际构建。

## 安全约束

- 不提交 Token、私钥、用户存档、私人路径、内部服务器地址。
- `scripts/check-content.mjs` 会扫描 `cfat_`/`ghp_`/`sk-`/私钥/`/home/oreki/` 等模式，命中即失败。
- 旧有 AI 草稿和 PR 仍须逐条核对来源 Commit 后才能用于正式正文；不因草稿已合并到 Git 仓库就视为已正式审校。
- 不在 `pull_request_target` 中执行外部 PR 代码。

## 回滚

- 站点回滚：main 上 revert 对应合并提交，推送后自动重新部署。
- 历史 AI 同步状态：`.ai/state.json` 仅作追溯，无自动「下次同步」；禁止通过重启定时工作流重做旧草稿。


## 公开门面维护

README.md、content/index.md 和公开专区首页服务于人类读者。内部审查、部署、HTTPS、配额、PR 与台账信息不得回流到这些页面；它们应留在本维护文档或长期规则中。更新门面后，检查首页、/player/、/developer/ 的构建产物和线上页面，确认双专区入口清楚、内部管理措辞不出现在公开导航中。

## 发布与 HTTPS 核验

合并到 `main` 后由 Pages 工作流构建并发布。正式域名为 `wiki.oreki.net`：仓库的 Pages 设置应使用该 Custom domain，DNS 的 `wiki` CNAME 指向 `orekidawson.github.io`。证书签发完成后，在 GitHub Pages 设置中启用 **Enforce HTTPS**。

Enforce HTTPS 和 Pages 管理设置需要仓库管理权限，由具备相应权限的账户操作；不要为了让 Actions 修改设置而向 `GITHUB_TOKEN` 或工作流添加个人管理员 Token。本地运行前需安装 `gh` 并设置 `GH_TOKEN=<具备 Pages read 权限的 Token>`；CI 中由 `deploy-wiki.yml` 的 `verify-online` 作业通过 `github.token` 自动提供。发布验收运行 `scripts/verify-https.sh`，确认 Pages API 报告 `https_enforced=true`，HTTPS 页面证书可正常校验，并且 HTTP 请求跳转到同一域名的 HTTPS 地址。证书未签发、开关未启用或出现 HTTP 回退时，验收失败，不能以 HTTP 200 代替。

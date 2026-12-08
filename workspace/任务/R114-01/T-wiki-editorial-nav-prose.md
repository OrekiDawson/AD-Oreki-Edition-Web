# T-wiki-editorial-nav-prose

- Goal：R114-01（Android Reality 恢复/180 分钟/稳定版交付，含 Wiki 百科化子目标）
- Subagent：wiki-editorial（Wiki 导航、信息架构、中文写作质量；只读 Android/Web 生产代码）
- 优先级：P1（用户明确反馈 Wiki 导航顺序与 AI 腔不合格）

## 已确认事实
- KB 仓 main 已含 PR #32（四级验收：TRANSLATED/STRUCTURE CHECKED/REVIEWED/VERIFIED AGAINST GAME）。
- 用户要求一级导航固定顺序：游戏总览→入门指南→原版 Wiki 中文翻译→MOD 玩法与机制→当前项目状态→架构与运行时→逆向与语义映射→构建与交付→故障排查→参考资料→历史归档；末尾站务区：知识库规则、版权与许可。
- 首页只回答：这是什么网站/能读哪些资料/如何进入原版中文百科/如何找 MOD 内容；工程状态移 project-status。

## 允许改动
- `quartz.config.yaml`、导航/布局配置、`scripts/acceptance.cjs`（加渲染后 DOM 顺序断言）、`content/index.md`、`content/antimatter-dimensions.md`、`content/gameplay/**`、MOD 技术专文、`content/wiki-rules.md`、project-status 页。
## 禁止改动 / 资源边界
- 禁止改 `content/original/**`（wiki-translation 负责）；禁止改 Android/Web 生产代码、AVD、签名；不占用 AVD。
- 独立 worktree；与 wiki-translation 的 PR 冲突时由 Lead 协调，不互相覆盖。

## 实施要求
1. 仅调整显示名与顺序，不移动文件、不改 URL；用 Quartz 5 官方排序机制，必要时最小本地扩展；禁止数字前缀、运行时 DOM 排序。
2. 首页/分类页去模板腔与内部管理表述；技术文保持精确 ABI/公式，但去汇报腔；每篇结构可不同。
3. `acceptance.cjs` 增加移动端一级目录真实 DOM 顺序断言；Chromium 412×915 验收（顺序/截断/折叠/高亮/关闭/无水平溢出），提供修复前后截图。

## 最小验证
check-content / build-index / quartz build / verify-build / acceptance（含新断言）；贴真实输出。
## 交付物与完成标准
独立分支 + 中文 commit + PR（base main，不合并）；报告 `reports/R114-01/agents/wiki-editorial-nav-prose.md`（含旧/新顺序、截图路径、修改文件、验证输出、PR）；Lead 读报告并验收后决定合并。
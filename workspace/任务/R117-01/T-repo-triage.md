# R117-01-08：六仓 Issue/PR 主动清理（Knowledge / Pages / Web 部署）

- 所属 Goal：R117-01
- 负责人：repo-triage（新建）
- 优先级：P1/P2（交付与治理），不与 Android P0 争 AVD/构建/签名
- 资源：不需要 AVD；不要改 Android/Web 游戏源码（Web 部署配置除外）

## 任务队列（按顺序）

### 1) AD-Oreki-Knowledge PR #53（HTTPS 监控误报修复）
- 状态：checks SUCCESS、Kody pass，但 6 条线程中 **2 条未解决**；22 条评论。
- 要求：读全部线程与普通评论，逐条判断真实/误报；真实问题在分支修复并验证（该仓的 Node/脚本检查），误报给证据；回复后 resolve；最终 HEAD Kody 完成、0 未解决线程、checks 通过后合并。关联 Issue #9（HTTPS 门禁）——合并后把「监控误报已修」与「Enforce HTTPS 仍需仓库设置」区分清楚，不要误关 #9。

### 2) AD-Oreki-Knowledge PR #31（原版 Wiki 第十五批翻译）
- 状态：checks SUCCESS，1 条未解决线程，1 条评论。
- 要求：按线程修正译文/术语/来源 revid，必要时补链接；逐条回复并 resolve；Kody 对最终 HEAD 完成、0 线程后合并。遵循该仓翻译规范与简体中文要求，不做批量重写。

### 3) OrekiDawson.github.io Issue #16（Pages 仓与 site 副本路径核验）
- 要求：核对部署仓工作流、脚本、文档中的路径是否仍指向旧目录（/home/oreki/AD-Oreki-Unified 等）；给出证据（文件+行）并修正仓库内失效引用；不得直接改 Pages 自动生成部署副本或绕过部署链路。完成后回复 Issue 并关闭（若全部核实）。

### 4) Web Issue #51（Pages 部署凭据缺失）+ Pages Issue #15（部署新鲜度闭环）
- 要求：核实 `AD-Oreki-Edition-Web/.github/workflows/deploy.yml` 失败根因（`PAGES_DEPLOY_TOKEN` 缺失）；给出可执行方案（需账户所有者一次性设置的范围写清），并检查 Pages 仓「Pages 正式部署与线上验证」工作流能否作为受控替代路径；**不要**把长期 PAT 写入仓库或日志。无法在本轮解除的部分记 BLOCKED 并写清唯一必要动作。

## 通用要求
- 只处理你队列内的事项，不改其他 Agent 正在改的分支/文件；不占 AVD。
- 每个 PR/Issue 的处理必须：读线程与评论 → 判断 → 修复或证据反驳 → 回复 → resolve → 门禁核验 → 合并/关闭或 BLOCKED。
- 提交用简体中文；新增/改写文档与注释用简体中文。
- 禁止 --admin/--auto 绕过门禁；禁止强推。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/repo-triage.md`：逐项状态、commit SHA、CI/Kody、线程处理、合并/关闭结果、BLOCKED 原因；PASS/FAIL/BLOCKED/NOT RUN 分开。

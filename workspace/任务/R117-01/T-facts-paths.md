# R117-01-05c：管理仓路径文档纠偏（本地中文路径迁移后）

- 所属 Goal：R117-01
- 负责人：facts-docs（复用）
- 仓库：`/home/oreki/AD-Oreki-Edition`（AD-Oreki-Unified 管理仓，分支 main）
- 优先级：P2（不阻塞游戏修复，但影响后续所有 Agent 的路径判断）

## 已核实事实（Lead，2026-11-17 18:20）
- 本机顶层目录已从 `/home/oreki/AD-Oreki-Unified` 迁移为 `/home/oreki/AD-Oreki-Edition`；旧路径不存在。
- 子仓实际位置：
  - Android 主仓：`/home/oreki/AD-Oreki-Edition/Android`（origin=AD-Oreki-Edition-Android）
  - Web 主仓：`/home/oreki/AD-Oreki-Edition/Web`（origin=AD-Oreki-Edition-Web）
  - Pages 仓：`/home/oreki/AD-Oreki-Edition/site`（origin=OrekiDawson.github.io）
  - frame-observer：`/home/oreki/AD-Oreki-Edition/frame-observer`
  - 工作树根：`/home/oreki/AD-Oreki-Edition/工作树/{android,web,pages,experiments}`
  - 文档目录：`/home/oreki/AD-Oreki-Edition/文档`（原 docs/ 内容已移入，尚未提交）
  - Web 部署/工作副本：`/home/oreki/AD-Oreki-Edition/web/`（非源码仓，含 `_deploy`）
- 迁移导致 51 个 Android + 19 个 Web 工作树的 `.git` 指向旧路径（全部 prunable）；Lead 已用脚本重写 `.git`/`gitdir`，现 `git worktree list` 无 prunable。
- `AGENTS.md` 仍有 4 处旧路径：第 101 行（§12 顶层目录）、第 108 行（管理仓说明，仓库名本身未变，可保留）、第 201 行（§17.3 任务文件绝对路径）。

## 任务（只改文档，严格最小）
1. 更新 `AGENTS.md`：
   - §12 第一条：顶层工作目录改为 `/home/oreki/AD-Oreki-Edition/`，并补一张「旧路径 → 现路径」映射（android/AD_Oreki_Edition_Android → Android；web/AD-Oreki-Edition → Web；worktrees/ → 工作树/；docs/ → 文档/）；明确"历史报告中的旧路径属于当时事实，不改写"。
   - §17.3 任务文件绝对路径改为 `/home/oreki/AD-Oreki-Edition/tasks/...`。
   - 其余规则语义**不得改动**，不新增/删除规则条目，只修正路径事实。
2. 更新 `文档/WORKTREE_MAPPING.md`：在文件开头加「2026-11-17 本地路径迁移」一节，写清上述映射与「工作树链接已修复、禁止再执行 git worktree prune」；历史表格保留原样（标注为历史事实）。
3. 更新 `文档/REPOSITORIES.md`：更新本地工作树位置与当前 main HEAD（Android origin/main、Web origin/main），并注明页面/仓库名未变。
4. 校验：`rg -n "AD-Oreki-Unified/(android|web|worktrees|docs)" AGENTS.md 文档/*.md` 应只剩"历史事实/旧路径映射"语境；给出命令输出。
5. 只提交你改动的文件（`git add AGENTS.md 文档/WORKTREE_MAPPING.md 文档/REPOSITORIES.md`），**不要** `git add -A`，不要动其他未提交的删除/新增（属于他人在途工作）。commit 用简体中文，push 到 main（快进，不强推）。
6. 若发现管理仓有冲突或 push 被拒，不要强推，记录并报告。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/facts-paths.md`：改动摘要、diff 统计、校验命令输出、commit SHA、push 结果、状态 PASS/FAIL/BLOCKED/NOT RUN。

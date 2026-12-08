# R125：Codex AGENTS.md 完整加载与父规则显式读取修复

日期：2026-11-22
状态：PASS（配置解析、模型可见输入、完整文件包含和结束标记均已验证）

## 1. 本机版本与配置

- Codex CLI：`codex-cli 0.171.0`
- 默认配置：`/home/oreki/.codex/config.toml`
- DeepSeek 配置：`/home/oreki/.codex-deepseek/config.toml`
- 两份配置权限均为 `600`、所有者为 `oreki:oreki`。
- 修改后大小：默认配置 `3498 B`，DeepSeek 配置 `2226 B`。
- 两份配置的顶层 `project_doc_max_bytes` 均为 `131072`。
- 两份配置均通过 Python `tomllib` 解析和 `codex --strict-config doctor --summary`；Doctor 结果为 `0 fail`，仅保留既有的线程 rollout 与终端颜色提示。

## 2. 显式父规则读取

子仓会话的模型可见输入确实只包含各自的 `AGENTS.md`，不自动包含 Workspace 父目录文件。因此两份配置都增加了同一条持久 developer instruction：

> 在 `/home/oreki/AD-Oreki-Edition/` 下的任一子仓启动或恢复会话时，必须在执行任务前显式完整读取 `/home/oreki/AD-Oreki-Edition/AGENTS.md`，再读取当前项目的 `AGENTS.md`；不要把父目录规则视为自动继承。

该文本已通过 `codex debug prompt-input` 出现在默认与 DeepSeek 两套配置的模型可见 developer message 中。

## 3. AGENTS 完整加载核验

本阶段初次验证时，全局规则文件 `~/.codex/AGENTS.md` 与 `~/.codex-deepseek/AGENTS.md` 均为 `540 B`；完成 Workspace 显式读取要求后，二者当前均为 `847 B`，SHA-256 均为：

`4d4d7b4f2ed5b0622d0f7b2d1167828b6c8c2db8e4baa43e845564e6ad03aa20`

最新验证见 [R125-AGENTS跨仓同步核验](R125-AGENTS跨仓同步核验-20261122.md)。

| 加载路径 | 项目文件字节 | 含全局规则 | 项目全文完整 | `</INSTRUCTIONS>` 完整 | 截断 |
|---|---:|---|---|---|---|
| `/home/oreki/AD-Oreki-Edition/AGENTS.md` | 39,236 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/安卓端/AGENTS.md` | 30,616 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/网页端/AGENTS.md` | 15,709 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/中文维基/AGENTS.md` | 18,044 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/网站部署/AGENTS.md` | 8,549 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/屏幕观测/AGENTS.md` | 8,509 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/工作树/android/r125-layout-paths/AGENTS.md` | 35,774 | PASS | PASS | PASS | NO |
| `/home/oreki/AD-Oreki-Edition/工作树/web/r125-web-run-continuity-fix/AGENTS.md` | 30,534 | PASS | PASS | PASS | NO |

验证方法不是只比较配置值：对默认和 DeepSeek 两套 `CODEX_HOME` 的 8 个入口分别运行：

```bash
codex debug prompt-input "AGENTS-load-check"
```

随后解析模型可见 JSON，逐字检查：

1. 全局 `CODEX_HOME/AGENTS.md` 全文包含于 AGENTS 注入消息。
2. 当前项目 `AGENTS.md` 全文包含于同一消息。
3. 消息以 `</INSTRUCTIONS>` 完整结束。
4. 显式读取 Workspace 父规则的要求出现在 developer message。

所有 16 个组合均为 PASS。最大单文件为 `35,774 B`，低于 `131072 B` 上限。

## 4. 兼容与回滚

- 本次只新增 `project_doc_max_bytes` 与一句显式父规则读取要求，没有删除或改写其他 Codex 配置。
- 未重启当前运行中的两个 `codex app-server`；两者启动时间仍为 `Sun Nov 22 18:08:46 2026`。
- 新配置对后续新会话生效；当前已运行会话不热重载。
- 回滚时删除两份配置中的 `project_doc_max_bytes = 131072` 和新增 developer instruction 段落即可。

## 5. 后续约束

需要压缩规则时，优先合并重复条款并保留引用，不以减少字节为由删除实际约束。当前不额外重复复制 Workspace 核心规则到五个子仓，避免增加无效 Token。

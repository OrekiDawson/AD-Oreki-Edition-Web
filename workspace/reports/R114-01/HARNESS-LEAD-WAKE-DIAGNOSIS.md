# R114-01 补充：Lead 静默结束 / Subagent 唤醒 诊断报告

> 生成：2026-11-15 21:01 +08。本文件为 Harness 编排可靠性问题的真实复现与结论，不改游戏代码。

## 1. 实际 Harness 版本
- 安装：`@deepseek-ai/dsh` **0.2.2-rc.1**（package.json），构建时间 2026-11-08，位于
  `/opt/node-v26.13.0/lib/node_modules/@deepseek-ai/dsh`。
- 上游仓库：`https://github.com/deepseek-ai/deepseek-harness`（npm 包仅含编译产物 `lib/*.js`，无 TS 源码，无法在本机做核心源码级补丁与单测）。

## 2. 故障分类（A/B/C 分开）
| 类别 | 含义 | 本轮结论 |
| --- | --- | --- |
| A | Subagent 完成后 idle 父会话未被唤醒 | **未复现（已在上游修复）** |
| B | Lead 被唤醒并正常结束 turn，但没有可见正文 | **实际发生**（用户多次观察到的现象） |
| C | Lead 有正文、Web 显示、Android 客户端不显示 | 未验证（客户端侧，需客户端事件流，本轮 NOT RUN） |

## 3. A 类：代码与实测证据
已安装版本 `dsh-subagent/lib/types/manager.js`：
- `notifySettlement(activation, terminal)` → `sendWaking(parent, message, parent.status === 'idle' ? 'queue' : 'steer')`；
- `sendWaking(parent, message, delivery)`：resident 父会话 `deliver(parentActivation, message, delivery)`，finally `wake(parentActivation)`；
- `deliver(..., 'queue')` → `agent.followup(message)`；
- `dsh-agent-loop/lib/index.js`：`followup(input) → send(input, "next-turn", true)`，`wakeup=true` 时调用 `wakeDriver(...)`。
⇒ idle 父会话在 settlement 时走 `next-turn + wakeDriver`，**不是「只入队不唤醒」**。

**实测（本轮真实执行）**：
1. 21:00:15 前 Lead 结束回合（idle）；
2. 派出的测试子 Agent `6d9c38f5-c452-4517-84f5-ca56c74311b6` 在 21:00:38 返回 `WAKE-TEST-OK 2026-11-15 21:00:38 +08:00`；
3. **Lead 被自动唤醒并开始新回合**（本报告即该回合产出）⇒ A 类 PASS（无缺陷）。

## 4. B 类：根因与修复
- 根因：Lead 在收到 Subagent/后台任务通知后继续调用工具，但**回合收尾没有生成任何可见正文**；
  客户端无可显示内容 ⇒ 用户看到「消息后静默结束」。这不是消息丢失，是回合正文缺失。
- 已实施修复（项目规则，非 Harness 核心）：
  `/home/oreki/AD-Oreki-Unified/AGENTS.md` 新增第 14 节「Lead 回合收尾与 Subagent 通知纪律」：
  每个回合必须有简体中文可见收尾（当前动作/已完成证据/下一步/阻塞），禁止 tool-call-only 或空正文结束；
  收到 Subagent 结果必须判断下一步动作；区分 Subagent completion / Lead turn-end / Goal complete；
  失败或取消的 Subagent 不得让 Lead 永久等待。
- Commit：`19a35f8`（root 仓库 main，已 push）。

## 5. C 类：NOT RUN
Web 客户端本轮可见性由用户确认（能收到消息）；Android 客户端渲染未在本机验证，
需要客户端事件流/截图证据，本轮 **NOT RUN**，不宣称修复。

## 6. 是否需要更新 DSH
- 本轮**不需要**为 A 类更新 DSH（当前版本行为正确）。
- B 类属于使用方（Lead）行为约束，已用项目规则约束，不修改 Harness 核心。
- 若后续要修 C 类，需要客户端源码与真机/模拟器渲染证据，不在本轮范围。

## 7. 交付与遗留
- 修改文件：`AGENTS.md`（root 仓库，新增第 14 节）；
  本报告 `reports/R114-01/HARNESS-LEAD-WAKE-DIAGNOSIS.md`。
- Commit/PR：root 仓库 commit `19a35f8`（规则）+ 本报告随同提交；无 Harness 核心 PR（npm 包无源码）。
- 遗留：C 类（Android 客户端显示）NOT RUN；A 类若在未来版本回归，可用本报告第 3 节复现步骤重测。

## 5-A（更新，21:03）C 类：Android 客户端可见性 — 已收到用户真机截图证据
- 用户提供了 Android 客户端截图（sha256 `a42acf5da146bea47755f00197ea01083f77e17b5d3064402493cd454d11cca4`，21:02）：
  截图中子 Agent 会话（"你是一个 Harness 唤醒测试子 Age…"）正常显示 `WAKE-TEST-OK 2026-11-15 21:00:38 +08:00`，
  且「1 回合 · 2 步」、上下文/过程面板正常。
- 结合 Lead 侧在同一时刻收到该子 Agent 的 `send_message` 与 completion 通知 ⇒
  **C 类（有正文但 Android 客户端不显示）在本例中未复现**；Android 客户端可正常渲染子 Agent 正文。
- 仍需注意：C 类若出现在「Lead 主会话」而非子 Agent 会话，需要主会话截图对照；本轮已有 Lead 主会话可见正文（见各回合收尾），
  故 C 类整体判 **NOT REPRODUCED（NOT RUN 于 Lead 主会话 Android 渲染的逐帧对照）**。


## 8. 定向回归（使用现有会话事件，不新增长跑/构建负载）

| # | 事件 | 时间（UTC+8） | 结果 |
| --- | --- | --- | --- |
| R1 | Lead 回合结束进入 idle（21:00:15 前后） | 21:00 | PASS：无工具调用、回合真正 idle |
| R2 | 子 Agent `6d9c38f5` settle 并送达 `WAKE-TEST-OK 2026-11-15 21:00:38` | 21:00:38 | PASS：Lead 被自动唤醒并开始新回合（A 类未复现） |
| R3 | 被唤醒后的回合产出可见正文（说明唤醒实测结论 + 主线状态） | 21:01 | PASS：含实际结果与下一步（非套话） |
| R4 | 用户提供 Android 客户端截图后，Lead 回复「收到了，两次都收到」并更新诊断报告 | 21:03 | PASS：可见正文 + 真实动作（commit 12105e2） |
| R5 | 用户新增长期规则后，Lead 完成 §14 最小增量（commit 7621489）并回复 | 21:06 | PASS：可见正文 + 真实动作 |

结论：**B 类回归 PASS** —— Lead 收到 Subagent 结果后能产生可见正文并继续判断下一步动作；
A 类在本版本不可复现；C 类需客户端逐帧对照（本轮 Android 子 Agent 会话已确认可显示，Lead 主会话标 NOT RUN）。

## 9. 规则落点（2026-11-15 21:06 更新）
- 项目入口：`/home/oreki/AD-Oreki-Unified/AGENTS.md` 第 14 节（9 条），commit `7621489`。
- 全局入口 `~/.dsh/AGENTS.md` 经检查**无**同一正文（其一~五节为通用规范、规则加载、自主排障、Python、峰谷计费），
  按「§14 已完整覆盖则不再修改全局」的要求，未改动全局文件，避免双份权威来源。


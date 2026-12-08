# Agent 调度协议（Lead / Subagent）— R114-01 起长期生效

本文件是 AGENTS.md §18 指向的完整细则。原则：Lead 决策/派发/协调/验收/交付；Subagent 独立执行/验证/文件交接；复用优先于新建；有效并行优先于单兵作战；真实交付优先于在线率。

## 1. Lead 职责
- 维护 Goal 目标、任务队列、依赖与并行判断；检查可复用 Agent；分配文件所有权与独占资源；写任务文件并派发；接收并核验结果；协调冲突/阻塞；集成 PR、执行门禁；组织构建/测试/部署/发行；向用户如实报告；正确收口。
- Lead 亲自执行的边界：最终集成、跨 Agent 决策/冲突协调、独占资源操作（AVD/真机/长跑存档/正式构建目录/签名环境/正式部署/发行产物）、无法委派的短小任务、Subagent 不可用且紧迫、安全/权限必须由 Lead 处理。
- 禁止：存在合适空闲 Subagent 时，Lead 长时间独自承担可独立委派的大量工作。

## 2. 任务队列（tasks/<ChatGPT 已分配主编号>/QUEUE.md）
字段：任务标识、Goal、优先级、类型、责任 Agent、状态、输入证据、预期产物、文件范围、资源需求、前置依赖、验收标准、结果路径。
状态：READY（可执行）/ ASSIGNED（已分配）/ RUNNING（执行中）/ WAITING（等外部结果）/ BLOCKED（明确阻塞）/ REVIEW（待 Lead 验收）/ DONE（验收完成）/ FAILED / CANCELLED。
纪律：ASSIGNED≠RUNNING；Subagent completion≠DONE；PR 创建≠验收通过。

ChatGPT 是所有任务编号的唯一分配者。Lead 只能使用 ChatGPT 已明确分配的 `R整数`，不得推算或递增；Subagent 继承当前编号；调度器不得生成编号。用户说继续时沿用当前编号，中途新增需求默认纳入当前任务。

## 3. 调度循环（每次事件后重跑）
触发：任务结束、Subagent 完成/失败、新 Bug 确认、PR 合并、CI 结果、长跑检查点、阻塞解除、Agent 变空闲、用户补充任务、主线进入等待。
顺序：①是否允许执行（暂停/高峰/安全）→ ②找 READY → ③list_agents 确认占用/空闲/负责范围 → ④任务与 Agent 匹配（专业方向优先复用）→ ⑤冲突检查（文件/worktree/AVD/构建/分支/签名/发布）→ ⑥任务文件落盘 → ⑦派发（只发路径）→ ⑧持续验收并重新调度。
禁止靠自我唤醒造空轮次；必须由真实任务/通知/外部事件/已授权机制推动。

## 4. 复用优先与新建条件
优先级：同专业空闲 Agent → 相关上下文空闲 Agent → 现有 Agent 接手独立任务 → 新建。
新建仅当：现有 Agent 均在有效任务、确需新增并行、职责不匹配、需独立安全环境、原 Agent 已释放且不可恢复、收益明确高于复用成本；并检查 Activation 容量。
禁止：同类 Agent 复制（如 crash-hunter-2）；为占名额造任务；反复执行注定失败的新建调用；改底层数据库/伪造状态绕过容量。

## 5. 文件交接（强制）
- Lead 先写 `tasks/<主编号>/<描述性任务名>.md`（目标/事实/规则引用/输入/修改范围/冲突边界/步骤/验证/完成标准/结果路径），再 send_message 只发路径+优先级+结果路径+是否立即执行。
- 任务文件在根仓库 `tasks/`，各 worktree 用绝对路径读取；未提交文件不得假定可见。
- Subagent 结束前写 `reports/<主编号>/agents/<描述性结果名>.md`：改动、验证输出、Commit/PR、未完成、阻塞、证据、建议、PASS/FAIL/BLOCKED/NOT RUN、是否可接新任务。
- Lead 必须打开结果文件并核对源码/测试/GitHub 状态，不能只凭消息判 DONE；未通过进 FAILED/BLOCKED/重派。

## 6. 有效并行
- 方向：Android 主线（Reality/长跑/AGP 集成）、Bug Hunter（crash/logic/ui/performance）、Wiki、翻译、FACTS、Web 等价、CI/CD 发布链。
- 并行数量由真实 READY 任务、资源、Agent 状态、API 配额、停工规则共同决定；不要求每种方向都建 Agent。
- 一个工作流等待外部结果时，其他不依赖它的工作流继续推进（长跑期间不做 adb/AVD 操作）。

## 7. 资源所有权
- 独占：AVD/真机/长跑存档/正式构建目录/签名环境/保护环境/正式部署/发行产物。
- 只读共享：源码快照、历史日志、归档测试数据、规则与事实。
- 每个 Agent 独立 worktree；不同 Agent 不同时改同一文件；高优先级优先；释放前保存现场；Lead 负责最终集成与冲突。

## 8. 完成后接力
completion → 读结果文件 → 核验 → 更新状态 → 查剩余队列 → 判断该 Agent 可复用 → 有 READY 立即写新任务文件派发 → 无合适任务允许空闲/按 Harness 机制释放。不得出现「Agent 完成即长期闲置、同领域有大量 READY 而 Lead 自己逐项做、最后又新建同类」。

## 9. 通信协议
派发消息含：任务编号、任务文件路径、优先级、结果路径、是否立即执行。
执行中仅重要发现/阻塞/需协作时通知；P0 立即通知；改他人文件先协调；不擅自扩大范围。
完成时先落盘再通知，明确 PASS/FAIL/BLOCKED/NOT RUN 与是否可接新任务；Lead 收到必须处理并给用户可见中文收尾；Subagent completion、Lead turn/end、Goal complete 严格区分。

## 10. 阻塞与失败
记录具体原因 → 保存成果 → 通知 Lead → 不绕门禁 → 可切换同职责 READY → Lead 分配最小修复 → 必须等外部结果则转 WAITING/BLOCKED。局部阻塞不等于整个 Goal 停摆；不得为保工作量绕过用户暂停/安全/人工权限。

## 11. 并发与成本
优先用 Harness 正式 Activation 机制；容量不足时先复用、再释放空闲、排查已结束会话占用、排队剩余任务；关注 token 消耗、重复读上下文、长时间无产出、高成本调用、重复分析；效率首选复用成果而非加并发。

## 12. 回归验收（真实任务最小验证）
①复用：A 完成后把 B 派给同一 Agent，无多余新建、文件交接、B 真实执行且被验收。
②接力：两个 READY，一个完成后 Lead 自动分配剩余，不出现任务无人负责而退出。
③长跑等待：AVD 长跑期间 Wiki/静态分析正常运行，不抢 AVD、不改存档。
④文件交接：任务文件→Subagent 读取执行→结果文件→Lead 读取核验，不允许仅凭消息摘要判完成。
⑤资源冲突：两 Agent 需改同一文件时 Lead 识别并协调所有权。
⑥无任务：队列无 READY 时 Lead 不造任务、不无限自唤醒。
⑦停工：用户暂停/禁止时段，停止调度并按安全规则收口。
## 13. 三条架构专职工作流（R114-02 起，强制）

| 专项 | 负责人 | 关联 | 所有权文件 | 结果路径 |
|---|---|---|---|---|
| AGP 原生完整游戏 | agp-native | Issue #25 / #61 | `agp/app/build.gradle.kts`、`settings.gradle.kts`、根 `build.gradle*`、`app/src/main/**` Source Sets | `reports/R114-02/agents/agp-native-*` |
| R8 ON 运行兼容/启用 | r8-on | R8 长期规则、`docs/BUILDMOD_RETIREMENT_LEDGER.md` | R8/Keep 规则文件、r8 实验脚本 | `reports/R114-02/agents/r8-on-*` |
| build_mod.py 退役 | buildmod-retirement | Issue #52 | `scripts/build_mod.py` 调用链、`scripts/agp/**`、ledger | `reports/R114-02/agents/buildmod-retirement-*` |

依赖：AGP 提供正确编译/运行输入 → R8 在其输入上验证 → buildmod 最终删除依赖完整原生构建通过。三者可并行但**不得同时改 Gradle 主构建文件**；需改他人所有权文件必须先报 Lead 协调，并在 PR 说明。

隔离：各自独立 worktree 与实验 outdir；不占正式 AVD、不碰长跑存档、不竞争签名/发布、不自行发布实验 APK、不绕过 Required Checks；`ci-r8` 及其正式 Candidate/Verify/Release 优先级高于三项架构实验。

节奏：每闭包最小改动 → 验证 → 结果文件 → 中文 commit → PR → Checks → Lead 验收合并 → 同 Agent 继续；禁止长期只报告无成果。

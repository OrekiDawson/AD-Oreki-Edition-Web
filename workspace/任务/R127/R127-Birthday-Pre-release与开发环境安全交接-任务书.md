# R127｜Twinny 接续、全 APK 源码恢复与全部 P0 并行

> **编号授权**：用户于 2026-11-24 明确要求 ChatGPT 分配 R127 并编写、提交、合并本任务书。R127 是独立的下一轮任务编号，不得自行增设 R127-01、R128 或重置 R126 的计时。**文档落地≠本机 Goal 已启动，也≠R126 已完成**。
>
> **执行者与预算边界（2026-11-24 17:50 UTC+8 最新授权）**：OpenAI Codex Desktop 已由用户转述完成安全停工与交接回执（见 §0.0）；Twinny Codex 为拟接任 Lead，尚未确认实际恢复。Twinny 必须按 DeepSeek 峰谷和实际预算运行（余额低于 ¥10、未知或 HTTP 402 时不新增付费工作），不得继承 Desktop 的峰谷豁免。旧 Desktop 执行授权只允许本次停工所需的安全收口，不能借此继续开发或发版。任何会话实际停止、Owner 转移、预算、恢复状态必须由本机回读确认。
>
> **本轮最新主目标（2026-11-24 18:00 UTC+8 用户追加授权）**：R127 除阶段门禁 P0 外，全部尚未完成的 P0 并行推进；阶段门禁保留 P0，待其他 P0 全部完成并实际验收后再实施，反编译/全 APK 源码恢复继续作为核心工作面，由 Lead 单线程独占；其他独立 P0 由 Subagent 同时推进，不等待源码化全部完成。覆盖此前仅反编译单主线、其他 P0 暂缓的安排。已发布版本仍只读保护，本轮默认不新发正式或预发布版本，不启动生产签名、正式 Release 构建或线上部署；不得借 P0 并行绕过预算、峰谷、Owner、安全、Kody 或 CI 门禁。

> **最新授权（2026-11-24 22:39 UTC+8）：本地开发环境资源治理升为 P0 前置硬门禁。** 用户确认要求修改 R127 任务书。当前状态 LOCAL_RESOURCE_GATE_BLOCKED；所有本机开发、编译、反编译、AVD、长跑和新增收费开发派工先安全暂停，仅允许保存现场、诊断、资源治理和受控验收。门禁实际 PASS 后再按原授权并行其余 P0，阶段门禁仍最后实施。不得自动恢复、另起编号或重置计时；发布冻结不变。GitHub 文档变更不证明本机已停工或配置已生效。

## 0. 最新授权：Desktop 停工，准备交接 Twinny

- **停止范围**：Desktop 立即停止新修改、新反编译、新构建、新测试、PR/CI 触发、审查和发布；仅允许安全中断在途本机任务、保存已有成果与日志、最小状态回读及交接记录。已启动的构建或进程若不可安全中断，记录其 Owner、PID、状态和输出，避免强杀导致损坏；不启动后续任务。停止 Desktop 所属 Subagent，不影响其他 Owner 的任务。不得将停工视作 R127 COMPLETE。
- **交接协议**：Desktop 保存 R127 原生 Goal 状态、累计计时、六仓分支/HEAD/worktree/status、未提交变更和必要补丁、最近实际编译/ABI 证据、全量 descriptor 台账、JADX/REA 缓存、失败类/根因/下一闭包、Gradle 裸命令迁移状态及 PR/CI/审查链接；记录构建、AVD、签名、发布资源及 Subagent 是否释放。不得强推、reset/clean、stash pop 或跨 Owner 移动文件；已有安全成果可保存在原开发分支或交接文件，不为凑 clean 强行提交不合格代码。将原生 Goal 暂停或标 BLOCKED(HANDOFF)，回读实际状态；工具不能修改时明确 NOT APPLIED，等待用户停止会话。
- **Twinny 恢复条件**：2026-11-24 18:00（UTC+8）进入通常谷时后，仍需核对真实峰谷、DeepSeek 余额及预算、Desktop 已停手、单一 Owner、工作树和资源实际释放；还须 §0.0.1 真实 PASS 与用户确认，满足才接续同一个 R127 Goal、原计时与任务书，不另起 R128/R127 子轮或重复 /goal。未满足保持 HANDOFF_PENDING/BLOCKED，不能视为已启动。恢复后全 APK 转换仍由单一 Lead 独占，快速迭代，其他独立任务按安全授权推进。
- **发布冻结与隔离**：不修改、删除、重签、覆盖、重新上传或重新标记已发布 APK/idsig、Release、Tag、版本号、下载地址、四渠道 latest/stable 指针、线上 Web/Pages 部署或其历史记录。不触发发布/部署工作流、生产签名密钥轮换及面向用户的覆盖安装；若发现已运行的相关任务，先核实 Owner 和安全状态，记录并隔离，不能破坏他人工作。仅可只读查验历史产物。源码恢复在独立开发分支/worktree、测试签名与隔离输出目录执行；合并前核查是否会自动部署或发布，可能触发则暂不合并。原版 XAPK/APK/DEX 也保持只读，研究输出独立存放。

### 0.0 17:57（UTC+8）Desktop 停工回执与 Twinny 接续基准

来源：用户 2026-11-24 17:57 转述 Desktop 本机实际回读报告。以下为用户提供的本机证据，不是 ChatGPT 独立读取本机文件所得；完整报告由接任 Lead 在本机读取 `R127-停工交接报告-2026-11-24.md`，核对其位置与内容。

- Desktop R127 原生 Goal：PAUSED；累计 3503 秒；未创建新轮次、未重置计时。Desktop 明确不自行恢复开发。
- AVD 已释放，adb devices 无设备；未发现 Codex-managed Subagent。未触碰已发布版本、签名、Release 构建或线上资产。
- 核心源码恢复进度：1680 / 15319 = 10.96%（Desktop 报告口径，接任后按 descriptor 台账核对，不推定全部语义或运行 PASS）。
- Android 工作树 HEAD d31373ba9；batch-03 未提交、未推送、未丢弃，源码与缓存已保留。Twinny 首先定位原工作树、阅读完整交接报告，按原始 diff/台账核验批次，优先接续该批，不重复反编译，不强制 clean 或覆盖未提交修改，不把尚未验证的类计为新增覆盖。
- 当前状态：DESKTOP_PAUSED_REPORTED / TWINNY_RESUME_PENDING。18:00 后核实实际谷时、DeepSeek 余额至少 ¥10、预算和 Owner，用户允许接续后恢复同一 R127；3503 秒作为已报告累计基准。若 Twinny 无法继承原生 Goal 或计时，必须如实报告并保留逻辑累计，不擅自创建新 Goal，不伪造原生计时。

### 0.0.1 22:39（UTC+8）本地整机失去响应与资源治理 P0

**证据来源**：用户 2026-11-24 提供的 journalctl、ps、cgroup、PSI、free、SMART 输出及现场观察，非 ChatGPT 直接操作本机。11-23 23:39:42 全局 OOM 杀死 Twinny cgroup 内 Java（匿名 RSS 5126704 KiB）；11-24 18:26:16 Hermes 报告临界内存压力、停止新增 Kanban Worker；18:26:37 botmux watchdog 耗时 19.841 秒，18:26:55 Clash Verge IPC Broken pipe，18:27:04–06 附近日志中断。用户回家后 RustDesk 和 Agent 均离线，电源灯亮、显示器无信号、键鼠与 TTY 切换无响应，随后重启。重启后 PID 5669 Gradle 9.9.2 Daemon 与 PID 6272 Kotlin 2.2.10 Compile Daemon 同属 twinny-4b0622468eb54bb4.service，均 -Xmx4g，RSS 合计约 6.12 GiB；Kotlin idle timeout 7200 秒。物理内存 16GB（系统约 15 GiB），磁盘 Swap 8.5 GiB。SMART PASSED、介质错误 0，但历史 NVMe FLUSH timeout、启动 VPD 警告、TSC 不稳定仍待核查；smartctl 输出后 free(): invalid size 自身中止。无本次明确 OOM kill、panic 或持久崩溃记录；严重内存压力为首要嫌疑，不把具体最终挂死机制或 SSD 损坏写成事实。

**P0-LOCAL-RESOURCE：最高优先级前置门禁，当前 BLOCKED / NOT RUN。**

1. 停止新增开发派工和重型任务，安全暂停 Twinny、其他开发 Agent 及其子进程；保存当前 Goal、真实累计、六仓工作树、未提交成果、进程/cgroup 与故障日志。先核对服务、timer/watchdog 和重启策略的真实 Owner，再阻止自动恢复重型开发；保留桌面、SSH、RustDesk、网络等救援通道。禁止全局 killall java、破坏性清理或误停其他 Owner。已发布资产不动。
2. 使用 systemd/cgroup v2 对本机所有开发 Agent（含 Twinny、Codex、Hermes、Claude、DSH 及其实际开发子进程）实施统一资源预算；分别核查用户级、系统级服务及容器的真实归属，确保派生 JVM、JADX/REA、Gradle/R8、AVD 和浏览器测试不绕开限额。用户级 development.slice 可作为实现起点，但跨 manager 必须实际验证聚合预算，不能仅凭同名 slice 宣称全局隔离。优先 MemoryHigh，MemoryMax 兜底；为桌面、远程连接和系统服务保留实际内存余量。初始保守试验预算：开发合计 MemoryHigh=5G、MemoryMax=7G、MemorySwapMax=2G；按实际基线、PSI 和编译需求调整并记录理由，不盲目套用或限制整个 user.slice。核查 systemd-oomd 或等效压力保护，避免误杀桌面/网络；不只依赖 Agent 自律或扩大磁盘 Swap。
3. 查清真实 GRADLE_USER_HOME、项目 gradle.properties、JVM 参数来源和自动启动链，先停止旧 daemon 再验证新配置。初始试验：Gradle -Xmx3g、org.gradle.parallel=false、org.gradle.workers.max=2、org.gradle.daemon=false、kotlin.compiler.execution.strategy=in-process；仅在本机实际配置中合并必要设置，保留现有属性及权限，不将机器专属限额强加给 CI。注意禁用 daemon 仍可能产生单次使用 JVM；in-process 与 3G 是否足够必须实测。若不够，先释放非必要负载并在总预算内调整或使用获准的独立 CI，不靠提高总限额绕过保护。对 JADX/REA、AVD、浏览器同样设定实际限额；单一全局重型任务许可，禁止同时启动多个重型任务。
4. 只读核查磁盘空间、SMART/错误日志、NVMe/PCIe、TSC、内核与显卡日志；保留历史故障证据。检查 FAT 未正常卸载的风险，必要时在卸载/离线及备份后按实际分区修复。不得盲刷固件、禁用安全机制、在挂载分区强行 fsck 或做无保护的破坏性压力测试。
5. 实施持续可观察的资源准入：采集 MemAvailable、Swap、memory/io PSI、cgroup memory.current/peak/events、进程及内核 OOM 日志；建议初始准入 MemAvailable ≥4 GiB 且无持续显著 PSI full/磁盘阻塞，按实测确定阈值、持续时间和恢复滞回；压力异常先拒绝新任务、保存现场并停止受控开发负载。资源限制触发导致任务失败记真实 FAIL，禁止无限 watchdog 重启、重试或自动恢复任务。支持重启后配置仍有效。
6. **解除门禁验收**：回读实际 service/slice 配置、进程归属与生效限额；实际单次隔离 Debug 编译（使用标准 Gradle 裸命令、不触发发布）、源码转换样本和必要的独立 AVD 验证分别串行运行，记录峰值、PSI、Swap、OOM/cgroup events、耗时和返回码；验证压力拒绝/受控失败、桌面与远程连接在测试期间仍可响应，验证服务重启后的保护及无失控重启。保护性负向测试用小规模隔离负载，不故意触发整机 OOM。任何失败、未运行、证据不足或仍存在不能解释的重复整机失联，保持 BLOCKED；允许先诊断，不把短时稳定当作永久无故障。Lead 汇报配置 diff、回滚方式和完整验收证据，用户确认后才恢复原 R127 开发。若需要硬件升级、重启或超出当前授权的系统级破坏性操作，单列并取得必要授权。

7. **磁盘空间与历史工作树治理（P0 前置的一部分）**：用户 2026-11-25 00:56（UTC+8）提供 SpaceSniffer 扫描 30% 的截图：项目已扫描 70.1GB，其中历史 Android worktree 37.2GB、Android 主仓 26.6GB、build 13.1GB（后者属于主仓，不能重复相加）；三个 archive 显示约 7.3GB。仅为用户截图阶段快照，不是最终盘占用或可删除量。回到原生 Kubuntu 后执行六仓工作树/Owner/未提交与独有提交/在途 PR/证据/发布引用核查，保护 R127 batch-03、源码转换缓存及冻结资产，按 [Git 工作树生命周期规范](../../项目管理/Git工作树生命周期规范.md) 安全移除真正结束且可恢复的 worktree；对非发布保护范围的临时产物、重复归档按 SHA-256 与引用去重，退役已无消费者的工具，记录清理前后 df/du、回收量、保留项及原因。禁止 Windows Paragon 上删除、强制 reset/clean/remove、无依据批量删档；未知或冻结资产只列清单。资源门禁 PASS 前验证磁盘准入余量与预计构建峰值、I/O 压力，明确不可安全清理项及对后续开发的影响；无需为清空目录破坏必要成果。长期规则适用六仓及每个任务 Owner，不能仅检查主仓 Clean。

门禁通过后，其他 P0 按 §2 并行，Lead 继续独占源码转换，阶段门禁仍等待所有其他 P0 真正完成。局部系统资源治理不等于项目源码/发布 PASS；保留 3503 秒已报告基准并回读 Twinny 实际累计，不推定失联期间进度。

### 0.1 依据与状态快照（非实时 PASS）

用户 2026-11-24 14:14（UTC+8）提供的 Codex 任务截图声称：6 仓 Open PR 35→9，关闭已覆盖 PR 22、实际合并 4，其中 Web #148 已合并；其 Node checks / Mobile Chromium / Kody / Threads 均通过。Android 教程同源产物报告 25 渲染单元、1167 记录、37653 汉字、0 草稿，逐字回读及 34/34 CI PASS。**当时 Android #304 尚未合并（历史快照）；**较晚最终候选 Run `45334859943` 因教程 freshness 失败未进入 Gradle，未产出新教程 APK；较早 Run `45331453095` 的 AGP、v2/v3 签名、API37 AVD 成功，但其 APK **不包含新版教程，不可发布为生日版**。这是用户转述的历史证据，Lead 必须从最新 GitHub、CI 和 APK 重新核验，不能以此宣称当前生日版已发布。

### 0.2 2026-11-24 17:04（UTC+8）GitHub 核查与当前交接队列

| 任务 | 已核实状态 | 下一步 |
|---|---|---|
| [Android #304](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/304) | 已合并，HEAD 933ac532 | 只读保留历史发布证据；本轮不重建或覆盖已发布 APK |
| [Android #305](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/305) | 已合并，HEAD 4882385c | P0 并行；落实自动购买器完整实现与定向验收 |
| [Android #306](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/306) / [#307](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/307) | OPEN，HEAD 46c5c708；此前 CI/R8 PASS、审查线程已解决 | 保留已有 PR；仅处理与源码恢复直接相关的阻断，其他功能等待后续授权 |
| [Android #308](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/308) | OPEN，HEAD f85b2351 | 并行修复工具链与非发布 CI；不得触发生产发布 |
| [Android #309](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/309) / [#310](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/310) | P0 OPEN，PR HEAD ab6729f9；混合签名、源码 CI、R8 三个运行均 FAIL | P0 并行；独立临时密钥和工具链验证，不启用生产签名 |
| [Android #300](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/300) | OPEN，HEAD cc722576 | 核对当前审查/接管证据，继续合法源码接管 |

#310 实测 [run 45355919265](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/45355919265) 失败于临时密钥真实签名及双文件验签步骤，日志退出码 1；不能仅凭该退出码断言具体 V3.2/V4 不兼容。另有 [源码 CI 45355919345](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/45355919345) 与 [R8 45355919288](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/45355919288) 失败。正式生产签名、覆盖安装及四渠道双文件交付仍 NOT RUN。生日正式发布状态须由真实 Release/渠道证据核查，不推定成功。


## 1. 读取顺序、Owner 与启动边界

1. 读取最新 [Workspace AGENTS.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/blob/main/AGENTS.md)、`RULES_INDEX.md`、`FACTS.md` 与相关分册；本任务书及 [R126 唯一任务书](../R126/R126-EC4死锁修复与双端真实进度验收-任务书.md)；[Workspace #20](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/20)、[#47](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/47)。
2. Android 读取本仓 `AGENTS.md`、`docs/DELIVERY_RULES.md`、`build-logic/` 和 [#300](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/300) 当前 HEAD、PR 描述、Kody Reviews/Threads/CI；Web 读取最新 `AGENTS.md`、EC4/Reality 相关 PR 和当前合法游戏验收结果。所有历史 SHA 仅供核对，执行前以新证据为准。
3. **R126 仍有未完成工程和游戏任务**，不得仅凭 R127 任务书的提交宣称 R126 COMPLETE、重置原会话、抢占未提交改动或切换本机工作树。先由 Lead 读取真实 Codex/Twinny 活跃会话、Subagent ID、Git status、worktree list、R126 Goal/构建/签名/AVD 占用，记录交接，确认 R126 处于可安全交接/暂停状态后，才由用户授权的新会话执行 R127 首条 `/goal`。原会话内续做不重复发 `/goal`。
4. Desktop 当前仅负责安全交接；Twinny 是拟接任 Lead，必须满足 §0 恢复条件后才接手。保留原会话、配置、工作树和证据，不擅自更换 Harness/Provider。
5. 共享工作树/PR/AVD/签名和正式发布均必须有单一 Owner，查证云端与本机 Agent 认领再操作，禁止并发写冲突、强推、重置或清理他人未提交文件。

## 2. R127 优先级

**调度主线（本地资源治理前置，其他 P0 并行，阶段门禁最后）**：先完成 §0.0.1 并获用户确认，门禁阻断期间仅执行安全收口、诊断、治理及受控验收。安全接管并解除资源门禁后即核查所有相关仓库的开放 P0 Issue、PR、实际故障与最新授权，合并重复任务并分派独立工作面。Lead 延续 batch-03、全 DEX descriptor 与源码恢复；其余可安全并行的 P0 各有明确 Owner、独立 worktree、文件范围、验收与交付证据。除阶段门禁专项外，不要求等任何一项 P0 全部完成才启动另一项。

- 优先处置安全/数据损坏/崩溃等真实玩家 P0，其他 P0 并行推进（阶段门禁专项除外）；非 P0 的普通 GUI、玩法、目录或文档优化暂缓。PR/Kody/CI 等待期间转做其他可执行 P0，不持续轮询。实际依赖或冲突才串行，记录具体 BLOCKED 原因、下一动作和可解除条件。
- 全量反编译/源码转换仍由 Lead 单线程独占，保护 d31373ba9 的 batch-03 未提交修改；不得让其他 Subagent 重复扫描、转换同一 APK 或修改 Lead 同一依赖闭包。其余非阶段门禁 P0 可独立并行；构建、R8、AVD、签名资源按内存和实际所有权串行，禁止多个重型构建或 AVD 并发。
- 未修改的原版遗留业务允许 Java；新增、修复或实质修改业务必须 Kotlin。反编译可读、实际可编译、进入 AGP 产物、语义验证四级分别计数，不以删文件、空方法、冻结 JAR、假实现冒充完成。
- 用户暂停、数据损坏、真正的安全风险及预算硬停止优先；涉及已发布版本的紧急事故先记录并报告用户，未经另行授权不改动生产发行物。所有当前已解锁执行的 P0 保持实际推进；生产签名/发行部分受本轮冻结限制时只开展隔离实现、临时密钥验证及必要准备，明确剩余生产验收 BLOCKED/NOT RUN，不能关闭未完成 P0。

### 2.1 P0 并行工作面（非穷尽清单）

| 工作面 | 默认分工与边界 |
|---|---|
| 本地开发环境资源治理 | P0 前置硬门禁；LOCAL_RESOURCE_GATE_BLOCKED，先完成 §0.0.1，再恢复其他 P0 |
| 全 APK 反编译、源码恢复 | Lead 独占；承接 1680/15319 基准和 batch-03，按真实编译/ABI/语义证据更新覆盖 |
| 标准 AGP、Gradle 裸命令、旧生产链退役、工程目录 | 独立 Owner，协调 #25/#52/#61，禁止 -P 或 OREKI_* 变相传参；与 Lead 共用文件须排队移交 |
| 官方工具链及 CI | 独立 Owner，#308 等真实阻断，非发布构建验证 |
| V3.0 + V3.2 + V4 签名 P0 | 独立 Owner，#309/#310 临时密钥、实际工具支持、隔离 APK/idsig 和验签；不碰生产密钥或发布资产 |
| 智能自动购买器 | Android #164、Web #52，双端全局按钮、配置独占、调度及合法购买，独立源码范围 |
| 真实游戏 P0、存档、崩溃/ANR、双端关键阻断 | 动态按最新 Issue/证据派工；必要时调用真实定向测试，不伪造进度；不得借此提前实施阶段门禁专项 |
| 阶段门禁 P0（Android/Web） | 最后实施；当前 WAITING_DEPENDENCIES，不派工、不修改门禁逻辑，其他 P0 全部真实验收完成后才解除依赖 |
| 64 位 ABI、包名/资源治理及其他已授权 P0 | 按实时队列核实并派工，保护 ABI/存档与已发布版本；不能只做表中列举的 P0 |

**阶段门禁专项依赖（2026-11-24 18:05 UTC+8 最新用户授权）**：覆盖此前全部 P0 同时实施的安排。Android/Web 阶段入口、解锁可见性、阶段推进门禁和跨端门禁一致性专项仍为 P0，不降级、不关闭；现阶段仅保留 Issue、已知缺陷证据与后续验收要求，不新增该专项的实现、重构、PR 或专门测试。若正在执行该专项，安全暂停，保留已有未提交修改。其余 P0 继续并行，Lead 全量反编译单线程独占。只有其他 P0 全部按其真实门禁完成后，才能实施阶段门禁；FAIL/BLOCKED/NOT RUN/仅代码完成均不能算完成。生产冻结导致其他 P0 尚未完成时，阶段门禁仍保持等待，不擅自解锁或改变发布保护。紧急安全/存档损坏另按既有硬停止规则处理，不借此扩大阶段门禁授权。智能自动购买器仍可实现自身真实合法购买条件，但不得顺带改写独立阶段门禁专项。

Lead 立即建立 P0/Owner/文件范围/worktree/依赖/状态台账，优先填充实际可用且有意义的 Subagent 槽位；受预算、并发上限、16GB 内存或文件/独占资源限制时，不虚构并行能力，先推进可独立部分。任务完成、失败或解除阻断后及时重新派工。所有阶段保留真实 Commit、PR、CI/Kody、测试证据与下一步。

## 3. Android #300 当前证据与阻断

GitHub 在 2026-11-24 的核查快照：[#300](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/pull/300) 标题“R126：接管十五个原版类并修正后处理缓存顺序”，HEAD `cc722576f39f001969e2cde24c49203d1ccfb60c`，仍 OPEN。PR 声称：生产接管类 `1650→1665`、blocked `347→356`，FullGame Debug/R8、1665/1665 Classes/ABI/DEX、build-logic 10/10、Python 定向 43/43、API37 x86_64 AVD 安装/冷启动/3 次 GUI tick PASS；这是**PR 报告及相应提交证据**，不是本任务执行者重新跑出的 PASS。Debug APK SHA-256 `20b003e0e6078bd9ff4a7d1153bd614741bdee49298daac5561ae9e58a34daf3`、大小 83,892,408B，**不可当 Release APK 发布**。

Kody 当前存在两条未解决的 Medium inline review：
- `app/src/main/java/aq.java` 的空 `aq.b()`：对照原版冻结 Smali/DEX 确认语义，绝不以空方法通过 ABI 检查冒充功能恢复。
- `app/src/main/java/wg6.java` 的静态初始化 `new AtomicBoolean()` 后丢弃：对照冻结类字段表、字节码与调用方决定是否确有缺字段，不能凭猜测添加。
Kody 在 2026-11-24 00:17 UTC 附近因 `openai_compatible / deepseek-flash / HTTP 402 Insufficient Balance` 未能完成后续审查。**不把已返回的局部意见等同于当前 HEAD 完整 Kody PASS**，也不在余额不足时重复 `@kody start-review`、切其他 Provider 规避预算或替 #300 绕过分支保护。

#300 中 ARM64 真机、双向存档矩阵、正式 Release 和 180 分钟五项游戏测试均为 `NOT RUN`。blocked 356 项不应被自动解释为当前可发布 APK 具有 356 个运行故障，但接管任务仍未完成。需要签名/存档安全的已知风险必须先排除才可面向用户发测试包。

## 4. 已发布版本保护与隔离验证

### 4.1 只读保护对象

- 冻结官方 Android 3.21.0 XAPK/APK/DEX、现有 MOD Stable/Pre-release APK、idsig、Release/Tag、发布清单、版本码、证书及 GitHub Releases、OneDrive、Google Drive、本地 SSH/SFTP 的现有下载资产；Web/Pages 已部署版本同样保持不动。
- 只读核查 SHA-256、版本、来源和历史日志，不重建旧版本、不重签、不替换、不删除、不修改 release notes/tag/下载地址或 latest 指针，不回滚线上版本，不擅自调整用户设备。
- Birthday Pre-release 此前是 R127 交付目标；其历史事实保留在 §0.1、§0.2 与 Git 历史中。真实发布状态不明则记 UNKNOWN，不能凭 PR 合并推断发布成功，不追补、不重发、不倒填。

### 4.2 隔离研发与验证

- 使用专用开发分支或独立 worktree、隔离的研究/构建目录、Debug/测试密钥及专用测试 applicationId；实际开发可执行 AGP Debug、JVM/DEX/ABI 检查及独立 AVD 的定向验证。需要验证完整游戏时保留原版冻结输入，避免覆盖发布目录、正式签名及用户存档。
- 首选编译/静态/语义定向验证，按恢复闭包做必要 AVD 测试；不为本轮启动正式 Release、生产候选签名、四渠道发布、线上部署或完整 180 分钟长跑。若确需发布或改变生产版本，须用户另行明确授权，恢复对应安全门禁。
- 不合并会立即触发发布或生产部署的修改；先核查实际工作流触发条件。允许正常开发 PR、独立的非发布 CI 和满足门禁的安全源码提交。任何开发 APK 都不得伪装成已发布版本或写入正式下载目录。

### 4.3 发布节奏专项例外

- 仅本轮 R127：四小时正式交付频率不作为启动发版的依据，发布状态记 DEFERRED_BY_USER（用户调整主线），不以频率要求强制生成正式 APK，不积累发版欠账。长期发布、安全、签名与存档门禁未删除，后续用户授权恢复正式发行时重新适用。

## 5. 反编译与其他 P0 并行专项

Twinny 在完成 §0 的安全交接、§0.0.1 本地资源门禁真实 PASS 与用户确认、实际谷时、预算和安全门禁许可后立即推进除阶段门禁外的全部 P0。以下任务按 §2.1 分工并行，非 P0 后续验收按实际授权安排，不改变已发布版本。
1. Android #300 两处 Kody 异常优先对照冻结原版 Smali/JAR 取证与最小修复，保持 `aq`、`wg6` ABI/语义和消费者一致。恢复 Kody Balanced 真实审查，按最新 HEAD 修复/回应 Thread，不能因为生日发布绕开。
2. Android #25/#52/#61/#285 及当前 356 blocked 进入**明确 descriptor/根因分组**。原版未实质修改 Java 可以作为过渡；新增、修复和实质修改的 Android 业务必须 Kotlin，标准 Google AGP/R8/D8/DEX/APK 构建；不用假空方法、伪代码、Smali 生产补丁或 APK 二次重包充数。只有原版真实类/消费者/运行验证都具备后才降低 blocked。
3. Web EC4 资源门槛与目标饥饿、EC11/12、首次 Reality 真正解锁链按 R126 任务书继续证据驱动修复；Android 对应玩法保持可见行为等价，不用墙钟强开、虚构资源或挑战结算。
4. 两端五阶段体验：0–30 基础，30–75 无限/永恒，75–130 现实与主要天神，130–165 后期/Pelle，165–180 Credits 真实收尾。全新档的真实墙钟 ≤180 分钟是目标，不把历史成功写成当前新 HEAD PASS。
5. 原版↔MOD 原始存档往返、不同包名迁移、新旧版本共存、正式签名与跨端数据验证分别保留真实证据。API37 x86_64 AVD 为主要测试设备，ARM64 真机按风险安排，不恢复 armv7 生产兼容或 mdpi 旧资产而未经事实验证删必需资源。
6. 完全解除生产 Smali、手工 DEX 注入和旧 apktool/build_mod 依赖之后，才集中开展可量化的性能专项；真实 P0/P1 崩溃、死锁或 ANR 仍可优先修。

### 5.1 R127 全 APK 反编译及源码恢复主验收

- **标准 Gradle 零自定义命令行参数（P0，R127）**：完整游戏是根级 :app 的默认构建对象，日常直接执行 ./gradlew :app:compileDebugJavaWithJavac --offline、./gradlew :app:assembleDebug --offline；正式发布另行获准后可直接执行 ./gradlew :app:assembleRelease（本轮不实际执行正式发布）。不再要求 -PorekiFullGame=true、-PorekiOfficialTree、-PorekiSplitTree、-PorekiFullGameStage、-PorekiGameJar、-Poreki.r8 等项目专用命令行参数。使用标准 AGP Source Sets、Build Types、依赖声明、Gradle layout/provider 和明确的工程默认值；冻结基线、剩余过渡 JAR 等非仓库输入优先采用统一、确定的相对路径与工程标准依赖/资源布局；确需机器专属路径时仅允许一次性未提交的 local.properties 或标准 Gradle 本机配置（不依赖项目专用环境变量）。机器专属路径及密钥不得提交。**严格验收：禁止在每次 Gradle 调用前设置 OREKI_GAME_JAR、OREKI_OFFICIAL_TREE、OREKI_SPLIT_TREE 或其他项目专用环境变量，禁止依赖预先 export、Shell 启动配置、别名、包装脚本或 CI env 注入来变相传参。** 在新 Shell 中清除工程专用环境变量，直接运行 `./gradlew :app:compileDebugJavaWithJavac --offline --console=plain` 与 `./gradlew assembleDebug --offline`，记录真实命令、完整游戏输入来源、编译/DEX 证据；仅使用标准 SDK/JDK 环境变量不受此限。过渡配置仅为尚未源码化的只读输入定位，不得把全部旧参数转存配置文件充当最终迁移。若缺少一次性初始化，提供明确可复现的准备步骤后重新运行裸命令，不能把前置赋值命令的成功算作验收。优先标准 AGP 源码路径，生成目录按当前 worktree 的 buildDirectory 隔离，禁止默认写入其他 worktree/已发布目录。缺失完整游戏输入时明确失败并报告补齐方法，禁止静默退化为桥接/空壳 APK。若仍需桥接或 R8 实验，使用独立显式测试任务/标准变体，不改变正常 :app 默认行为，也不要求自定义 -P 参数；不得用包装脚本/别名暗中拼接旧参数冒充退役。逐步迁移 CI、本地脚本、文档、测试及参数消费者；过渡配置有退出条件，随着源码恢复删除不再需要的 JAR/解包树依赖。验收普通命令直接走真实完整游戏 Java/Kotlin 编译、资源和 DEX 路径，定向验证正常与缺输入失败路径；保留标准 Gradle 参数 --offline、--console=plain 等。R127 仅隔离开发测试，不改已发布资产、不生产签名、不触发正式发布或线上部署。 权威跟踪：[Android #61](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/61)，与 #52/#25 联动。由当前 Lead 在其工作树完成，不另起冲突实现。

最终完成标准不是“把当前 2,021 个候选清单的 356 个 blocked 清零”，而是将**原版 3.21.0 整个 APK 的 15,319 个 DEX 类**逐类纳入合法、可追溯、可编译的 Java/Kotlin 源码覆盖；其中历史报告 `classes.dex=10,708`、`classes2.dex=4,611`，执行时按原始冻结 DEX 重新验证 descriptor 和重复关系。PR #300 在此全量分母下当前生产源码接管 `1,665/15,319≈10.9%`，但 ABI 检查并不代表全部语义/许可证合格。现有 356 blocked 仅为已登记候选的阻断，不是全 APK 剩余类数量。

- 生成原版全 DEX descriptor → 来源分类 → 可编译本地 Java/Kotlin 文件或准确开源第三方版本/源码构建 → AGP 实际生产路径 → ABI/语义/许可证核验的唯一全量映射和自动检查；不得仅靠反编译研究输出、二进制冻结 JAR 或 Maven 坐标冒充源码化。
- 第三方 Java/Kotlin/AndroidX/Kotlin stdlib 等只要类确实出现在原 APK 的 DEX 中就纳入全量核算；可以采用合法、可复现的 Gradle 上游源码依赖，不强行复制全部第三方代码进本仓。原 APK 没有定义的系统 SDK 类不算未完成；禁止复制禁止再分发的源码。
- 在源编译和类语义准确前保留旧基线作可追溯研究和回退，不能伪造完成、删除必要类或破坏签名/存档/游戏真实性。全源码化 PASS 与历史 Birthday Pre-release、180 分钟五项游戏门禁独立验收，本轮不把正式发版或全游戏长跑作为反编译进展的前置。DeepSeek 余额 <¥10 时不启动相关收费开发/审查；Twinny 依 §0、§7 的交接恢复条件、实际峰谷及预算执行。

**源码转换调度（用户最新长期要求，2026-11-24）**：15,319 类原版 APK 的 Java/Kotlin 源码转换由 **Lead 单线程独占执行**，不要拆分多个 Subagent 并发恢复，不并发重复调用 JADX/REA、付费模型、AGP/R8 全量构建或 AVD。先完成静态全量 descriptor 索引、复用既有缓存、确定性批量生成、根因分组，再由 Lead 按依赖闭包定向修复难类。已有 Subagent 转换任务须安全归并证据、保留工作树、停止重复调用；这不禁止预算许可且独立的其它任务。DeepSeek 余额 <¥10 时不启动相关收费开发，其他实际预算硬限制仍有效。


### 5.2 并行 P0 智能自动购买器与真实教程行为

- [Android #164](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/164)、[Web #52](https://github.com/OrekiDawson/AD-Oreki-Edition-Web/issues/52)：调度器独占所有原版自动购买器及全局启停、批量状态切换、购买数量切换、单项模式/数量/阈值/限制/间隔/优先级。玩家修改后下一有效 tick 按合法阶段、挑战、资源、冷却和收益重算恢复权威配置，默认 10 秒、玩家可设 1–60 秒。独立 MOD 总开关由玩家控制；关闭立即停止 MOD 执行与回写。保留挑战限制与合法结算，禁止竞争性独立执行、粗暴全开或伪造结果。真实生产 GUI 测试三全局按钮、单项、总开关、1/10/60 秒、重置、导入和各阶段购买。
- #306/#307：左侧滑出章节抽屉、系统返回一次关闭抽屉再一次回游戏、无额外返回按钮、合理正文宽度与 Material 阅读排版。Android 打开教程须继续真实在线 Tick 与调度器，Web 行为等价；真后台/锁屏仍保持原版合法离线结算。必须实测，不凭 CI 声称已修复。
- 阶段门禁相关首次大坍缩后非法 Break Infinity、提前永恒等缺陷依 §2.1 最后实施；其他独立的 Reality 后自动化停摆与 EC4/EC11/EC12 资源死锁按授权推进；PACING FAIL 先短程诊断再长跑，不重复无意义等待。

### 5.3 并行 P0 官方工具链与 V3.0 + V3.2 + V4（隔离实现和验证）

- #308：以实际兼容的最新稳定 Google 官方工具链为准；当前 PR 为 JDK25、Gradle9.9.2、AGP9.5.2、API37、Build Tools37.0.0，SDK 安装名 platforms;android-37.0；AGP 管理 D8/R8/AAPT2，Gradle Wrapper 校验官方 SHA-256，兼容新旧 apksigner 输出。先收口依赖 PR，核实本机工具、代码和证据。
- #309/#310 与 [Workspace #73](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/pull/73)：最新用户目标为同一 APK 内 V3.0 旧平台经典签名与 V3.2 新平台经典+ML-DSA 混合签名，外加 V4 .apk.idsig；禁用 V1/V2/V3.1，minSdk32 保持。旧 V3-only 方案不再是最终目标，#310 过渡实现不得冒充完成。
- 保留真实验证官方工具支持、临时密钥谱系、分 API 验签、实际签名块、抗剥离、V4 文件关联和普通/增量安装任务；本轮仅处理直接阻断源码恢复的 CI，其余等待隔离研究窗口或后续授权。核对实际 CLI/输出，不根据合成 fixture 宣称真实兼容；官方工具不能支持时记录精确 BLOCKED 并推进独立任务，不自行实现密码学签名或篡改 APK。
- 原 K0 作为旧平台与谱系可信根，新经典和 PQC 密钥独立且具有合法完整谱系；正式密钥变更需受保护环境、备份和明确批准。保持包名、用户存档和历史资产，不重签已签 APK。验收 API32/36/37 普通安装、覆盖升级、增量安装、冷启动、Tick、存档、篡改/错误谱系/错配 idsig 拒绝与安全回退；ARM64 真机抽样单列。
- 后续明确获准后再迁移正式 AGP/官方签名链、candidate/独立 verify、发布 policy、证书谱系验证和本地拉取。四渠道同一 APK 及配套 idsig、各自 SHA-256 和实际回读，普通 APK 安装无需 idsig。签名新策略未验证前，不硬塞生日版；#309 不因源码 PR 或临时测试成功关闭。


## 6. Desktop 停工与 Twinny 安全交接

- **不进行新 Harness 迁移**：本次仅在已有 Desktop 和 Twinny 之间交接 R127。Desktop 停工后不得继续开发；Twinny 不得在 DeepSeek HTTP 402、余额不足或峰时恢复。
- 保留原 Codex CLI/Twinny 会话与当前 R126 Goal/未提交修改，记录 SHA、工作树、Subagent、构建和 AVD 所有者。Claude Code 安装必须独立配置目录、环境变量和权限，不能覆盖 ~/.codex、zsh 系统 PATH 或 API 凭据，也不在仓库中记录密钥。
- DeepSeek 官方 Anthropic 兼容入口仅在**账号/产品服务使用被允许**且余额恢复后进行低成本隔离测试；Claude 账号封禁不能视作已自动获得服务许可。
- 验证真实 AGENTS.md/CLAUDE.md 读取、长 Goal 的实际字数与状态保持、Subagent、GitHub、最小 Android/Web 构建、Kody 与预算截断；不假定 Claude Code 的原生 `/goal` 与 Codex 完全相同，先按当前 CLI 的 `/help` 与实际功能查证，必要时使用短目标+文件任务书。
- 只有经过一个独立小 PR 的闭环测试、费用核对和安全回滚证明后，才把 DeepSeek 主开发迁到 Claude Code，让 Codex 恢复 OpenAI 配置。迁移需要用户授权的收费测试，不自行开通其他 Provider。

## 7. 费用、时间与停止条件

- **硬停止分层**：用户暂停及 §0.0.1 本地资源门禁优先；实际预算、数据损坏、签名/存档或系统安全阻断按适用范围停止并保存证据。DeepSeek 余额低于 ¥10、未知、HTTP 402 时停止新增付费调用和 Subagent/Kody BYOK；不自行充值、换 Key/账号/Provider。Desktop 停工授权仅限安全交接，不允许替 Twinny 继续开发。
- **峰谷适用范围**：Twinny/DeepSeek 及相关付费审查遵守 UTC+8 工作日 09:00–12:00、14:00–18:00 等已核实峰谷和预算规则；此前 Desktop 例外不转移至 Twinny。18:00 只是可恢复时间窗起点，不等于预算、Owner 或实际恢复已验证。
- **交付节奏**：R127 反编译专项以源码覆盖、编译、ABI 和可追溯提交为阶段成果，不以四小时 APK 发布频率强迫发版，按 §4.3 记录暂缓；长期发布门禁保留，后续另行授权才恢复。
- **调度与审查**：Kody 为正式 PR 审查；处理真实 Review Threads 后使用 GitHub resolveReviewThread 并回读 isResolved，禁止重复触发同 HEAD 的收费审查。Workspace 不自动付费 Kody；Lead 与 Subagent 按独立 Owner 避让，全源码转换单线程。实际费用 80% 预警、100% 硬停。
- **等待禁止死循环**：CI、Kody、Google Drive/OneDrive 连接、发布审核没有新回执时，记录最新时间/HEAD/任务/下一动作，处理独立合法事项，或结束本轮，不连续轮询、空提交和重复付费复审。

## 8. 反编译交付清单与报告格式

每次有效回合报告：R127/Lead/Owner、冻结原版 XAPK/APK/DEX SHA-256、真实 descriptor 总数、已反编译可读类数、可编译源码类数、进入 AGP 产物类数、已完成语义/ABI 验证类数、各类别覆盖率、剩余阻断与根因、JADX/REA 缓存复用、最新 Commit/PR/CI、实际费用及下一依赖闭包。第三方源码/许可与可复现构建单列，不重复计数。

- **证据**：唯一 descriptor 台账、实际源码路径、编译日志、AGP/D8/R8 产物、ABI/语义与隔离运行证据，明确 PASS/FAIL/BLOCKED/NOT RUN。全量反编译不等于全量可编译。
- **发布保护**：记录本轮未触发正式发布/部署、未修改已发布资产；若只读核对历史版本，记真实 SHA-256 与状态，未知为 UNKNOWN。开发测试产物不得冒充正式发布。
- **及时反馈**：报告新增真实源码覆盖与剩余工作，避免过度审计；局部阻断记录实际失败并继续独立闭包。保存工作树、证据、回退路径，最终六仓 clean 不得靠破坏性清理。

## 9. 短 Goal 调用与最终验收

用户已要求 Desktop 停手并准备交接 Twinny；当前 R127 保持同一编号及累计计时，不重新发送 /goal。仅在 §0 交接完成、§0.0.1 本地资源门禁真实 PASS 且用户确认、真实谷时且预算许可后由 Twinny 接续原 Goal；若无法迁移原生状态，记录真实限制并请用户决定恢复方式，不虚报计时连续。

**R127 首批成果**：完成全量 DEX descriptor 基准与反编译缓存核对，提交真实新增可编译源码闭包和定向验证证据。以每批源码覆盖净增长为核心，不以新 APK 发布计功。

**R127 全轮完成**：本地资源治理 P0 真实 PASS，全部获授权 P0 真实收口并提供对应验收证据；全 APK 原版 DEX 逐类可追溯源码映射、合法可编译源码恢复及标准 AGP 编译路径达到 §5.1 门禁。未达标项按真实 FAIL/BLOCKED/NOT RUN 保留，不能声明 COMPLETE 或自行开启 R128。生产签名、发行和线上部署受冻结限制的部分须等待另行授权，不冒充完成；已发布资产保持不变。六仓最终 clean 须安全收口，不破坏未提交工作。

---
**权威边界**：2026-11-24 22:39 最新授权以 §0.0.1 本地资源治理为所有开发恢复的前置硬门禁；此前授权明确阶段门禁 P0 在其他 P0 全部完成后实施，覆盖此前无例外的 P0 并行安排；其余 P0 继续并行；Lead 单线程全 APK 转换、Gradle 裸命令、发布冻结、Desktop 停工、Twinny 峰谷/预算及实际 Owner 门禁不变。R127 编号与累计计时不变。
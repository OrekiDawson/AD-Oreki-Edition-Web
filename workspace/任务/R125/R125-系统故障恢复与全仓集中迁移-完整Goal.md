/goal 基于原版 https://github.com/IvarK/AntimatterDimensionsSourceCode 和 /home/oreki/Antimatter+Dimensions_3.21.0_APKPure.xapk 制作反物质维度 MOD。

# R125：系统故障恢复、全仓集中迁移、中文重命名与双端开发恢复

**任务编号：R125**

**启动日期：2026-11-22**

**执行主体：本机 Codex Lead + 按需分配的 Subagents**

**项目总根目录：`/home/oreki/AD-Oreki-Edition/`**

本文件存档了用户已经授权并启动的 **R125**。R124 保留历史成果及证据，不重新计为 R125 成果。本次是续做规则更新，绝非新轮次。

继续现有 R125。不得再创建新的 `/goal`、擅自变更轮次编号或重置本轮计时。


## R125 更新版执行索引（2026-11-22 用户追加授权）

**这是已启动的 R125 的完整续做任务书，不是新一轮 Goal。** 文件开头历史 §/goal§ 原文保留，不得作为新的指令再次送入 Twinny/Codex。用户最新指定**将来的新轮**首句格式为：§/goal 基于原版https://github.com/IvarK/AntimatterDimensionsSourceCode和/home/oreki/Antimatter+Dimensions_3.21.0_APKPure.xapk制作反物质维度MOD。§；这里只记录规范，**R125 不重发**。沿用同一轮次、计时、有效任务编号与 Owner，不另派生 R 编号。最新用户授权与已生效的 §AGENTS.md§ 优先于旧版静态任务清单；新内容覆盖下方旧状态表述，不抹除已发生的历史。

**本轮已取得的阶段性成果，禁止重新当作待办：** 据 [R125 故障恢复及中文迁移报告](../../reports/R125/R125-故障恢复与全仓集中迁移报告.md)，Git 工作现场已做受控快照与 Git bundle，37 个历史任务文件已按相同 Blob 迁入 §任务/§，五个正式源码/网站/观测仓已完成中文集中迁移，所有既有工作树经过修复和核对，AVD systemd 自动重启被禁用，Web 连续性修复和 Android 工程路径修复已有定向测试证据。上述仅是报告当时的事实，关键动作前复读最新主线/工作树状态。用户已在 R125 期间主动删除 §GitHub连接器/§，**不得自行恢复为第六个正式子仓**。早期文件里把迁移、37 文件恢复等写成未来任务的语句，现解释为“保留现状与必要回归检查”，不要求重复搬迁。

**仍需实质处理：** R125 报告仍将 Web 真新档记为 §PACING FAIL / PROGRESSION BLOCKED§：第一次 Infinity 10.7s、Break 40.7s、Eternity 752.8s；首次可永恒约 482.8s，合法驻留 180s 外仍有约 101s 的调度等待。修复后必须跑**新档**验证。完整五阶段、真实 180 分钟通关、Reality/Pelle/Credits 仍为 §NOT RUN§，不能用旧 PASS 宣称发布合格；Android AVD/真机相关关键运行也需重新验证。

**新增两大必做任务：**
1. **高强度安全清理：** 本机工作树约 137GB（Android 119GB、Web 12GB、experiments 约 5GB），共约 212 个登记工作树和 341 个本地分支；七个 GitHub 历史仓合计约 390 个远端分支。用户将目标提高为**争取实际净回收 100～120GB**，不准为了凑数字删除独有成果。即使未达 100GB，只要已无安全可回收对象就合理收口。
2. **系统级工具链去重：** 盘点全机所有 JDK/Android SDK/Gradle/AGP/Kotlin/D8/R8/Node/Playwright/Python/.NET/Git/Rust/JADX 等重复安装，合适的 CLI 优先由受管 APT/官方包或 §/opt§ 共享；需要版本隔离的依赖保留 Gradle Wrapper、项目锁、SDK 单一共享实例和用户数据。**安装和删除必须由本机 Lead 真实执行**，不能把提交本文件当成完成。

**调度优先级：** 用户暂停、余额与数据完整性/OOM/NVMe 安全硬限制 > **首先用安全可控的 AVD/Playwright 主动查真实 Bug** > 游戏 P0/P1、五阶段 PACING、真实终局/存档 > 合格交付与可收口 PR > 本轮用户明确授权的大规模磁盘清理/工具链去重 > 非阻断规则/文档优化。允许互不争资源的清理与游戏修复并行，不准让管理工作长期吞噬开发主线。

## 一、核心目标

本轮必须完成以下工作，且不能以计划、检查报告、创建 Issue 或 PR 代替实际结果。

1. 恢复 2026-11-22 Kubuntu 严重卡死事故后的开发环境。
2. 保全所有 Git 历史、未提交修改、任务文件、工作树与构建证据。
3. 核查并修复 Workspace 中异常显示删除的 37 个历史任务文件。
4. 将全部已确认属于 AD 项目的独立 Git 仓库集中到总项目根目录直属一级目录。
5. 将人工维护的仓库目录统一改为准确、易读的简体中文名称。
6. 修复迁移导致的绝对路径、工作树指针、Agent 配置、脚本与构建入口问题。
7. 解决大量 Edge 标签、AVD 自动重启与构建并发引起的内存风险。
8. 恢复 Android/Web 双端开发，继续修复真实游戏问题。
9. 继续收敛五阶段体验、原版存档兼容与真实 180 分钟通关目标。
10. 完成适用的 GitHub PR 审查、CI、验证、合并和合格交付。

### 执行优先级

严格按照：

**安全事故和数据完整性 → 系统稳定性及真实 P0/P1 → 游戏合法性、五阶段 PACING、终局和存档兼容 → 合格 PR 收口 → 全仓迁移与路径修复 → 普通功能和文档治理。**

本轮迁移已得到用户直接授权，系统稳定且完成必要数据保全后，应立即进行，不能长期停留在调查阶段。

反复规范讨论、无实质内容的规则 PR、重复审查及无意义等待，不得占用游戏开发主线。

---

## 二、已确认的本机故障事实

### 1. 硬件环境

- 内存：16GB，Linux 可见约 15GiB。
- GPU：NVIDIA RTX 2060。
- SSD：Lexar NM620 1TB，Windows/Kubuntu 双系统共用。
- 当前操作系统：Kubuntu。
- Android 测试模拟器：`ad-game-api37`。
- 实机：小米 Android 16 设备。
- 桌面浏览器：Microsoft Edge。

### 2. 2026-11-22 事故

故障前同时存在：

- 大量 Edge《反物质维度》本地游戏标签页；
- Android AVD；
- Gradle、Kotlin、APK 构建；
- 多个开发 Agent；
- 其他长期运行的桌面应用。

表现为：

- 鼠标和键盘失去响应；
- `Ctrl+Alt+F3` 无法切换 TTY；
- Ping 正常；
- SSH TCP 连接建立成功，但 banner exchange 超时；
- Linux Magic SysRq 安全重启能够响应。

### 3. 已确认的内核日志

2026-11-22 本地时间：

| 时间 | 事件 |
|---|---|
| 16:16:03 | 全局 OOM，内核杀死 AVD |
| 16:46:48 | 再次全局 OOM，内核杀死 AVD |
| 17:37:55 | 再次全局 OOM，内核杀死 AVD |

被杀死的 `qemu-system-x86` 进程，其匿名内存常驻量约为 4.6～5.1GiB。

这些时刻还出现了多次：

`nvme nvme0: I/O ... timeout, aborting req_op:FLUSH(2)`

这是实际发生的 NVMe I/O 超时，不能忽略。

但 NVMe 超时与 OOM 同时出现，尚不能证明二者的因果关系。

### 4. SSD 检查结果

使用 `nvme-cli` 检查：

- SMART Critical Warning：0
- Media Errors：0
- Error Log Entries：0
- Percentage Used：22%
- Available Spare：100%
- 温度：47°C，另有传感器约 52°C
- 累计读取：约 48.48TB
- 累计写入：约 47.84TB
- Unsafe Shutdowns：147 次

目前没有 SMART 介质损坏证据。

本次 Kubuntu 重启后，内核日志暂未再次出现 NVMe timeout。

禁止仅凭 SMART PASSED 宣称 SSD 完全无故障；也禁止仅凭历史 NVMe timeout 就擅自执行固件刷新、重分区、格式化或更换设备。

### 5. AVD 已完成的保护配置

用户已确认：

```text id="qiih9p"
ActiveState=inactive
UnitFileState=disabled
Restart=no
```

此状态必须保留。

禁止未经明确调度重新启用开机自启、`Restart=always` 或同时运行多个 AVD。

特别注意：systemd 服务已关闭，不代表其他 Agent 或测试脚本无法直接启动模拟器。

### 6. Core Dump

`/var/lib/systemd/coredump` 曾占用约 4GB。

文件涉及历史 Minecraft Launcher、AVD、`systemd-journald`、`smartctl` 等进程。

已创建：

`/etc/systemd/coredump.conf.d/60-storage-limits.conf`

内容：

```ini id="mwt9gg"
[Coredump]
Storage=external
MaxUse=1G
KeepFree=5G
```

用户已验证配置被 systemd 正确读取。

此限额不等于应用内存限制，也不保证旧转储立即被清理。

不得在未经确认前删除本次事故唯一的崩溃证据。

---

## 三、P0：立即保全 Git 工作现场

### 1. 已知 Workspace 状态

路径：

`/home/oreki/AD-Oreki-Edition/`

故障恢复后的工作分支曾为：

`r121-01/directory-governance`

此前检查发现：

- `reports/R114-02/make_checks_with_runs.py` 存在未提交修改；
- `tasks/INDEX.md` 标记删除；
- `tasks/R114-01/` 多个文件标记删除；
- `tasks/R114-02/` 多个文件标记删除；
- `tasks/R116-01/QUEUE.md` 标记删除；
- 共有 38 个文件发生变化，22 行新增、1027 行删除；
- 存在至少两个未跟踪的历史报告；
- Workspace 存在多个独立 Git worktree。

**这些文件不能擅自丢弃。**

### 2. 首先保留现场

执行实际检查：

```bash id="to56i5"
cd /home/oreki/AD-Oreki-Edition

pwd
git rev-parse --show-toplevel
git branch --show-current
git rev-parse HEAD
git remote -v

git -c core.quotepath=false status --short --untracked-files=all
git diff --name-status
git diff --cached --name-status
git worktree list --porcelain
```

立即保存：

- HEAD SHA；
- 当前分支；
- 工作区 Diff；
- 暂存区 Diff；
- 未跟踪文件；
- 原有 `.git` 和工作树映射；
- 当前 Agent 的任务及 Owner；
- 迁移前所有相关仓库实际路径。

备份应优先存放在另一块物理存储设备。

如果没有可用的独立存储，先制作本地非破坏性快照并报告容灾限制，不应因此直接清空用户的本地工作区。

不得把含有密钥、令牌、真实私人存档或 Core Dump 的备份上传公开仓库。

### 3. 严禁破坏性简化操作

禁止：

```text id="apa3fe"
git reset --hard
git clean -fdx
git checkout -- .
git restore .
git worktree prune
git push --force
```

在未确认内容之前，也不得直接：

```text id="0y09bu"
git add -A
```

不能通过提交一千多行删除来假装目录迁移成功。

### 4. 核查 37 个历史任务文件

逐项确认：

- 原始路径；
- HEAD Blob SHA；
- 当前是否仍存在；
- 是否被移动至归档目录；
- 文件内容是否与原版本相同；
- 是否被 `.gitignore` 隐藏；
- 是否属于此前已经授权的目录整理；
- 是否存在独有且尚未提交的内容。

按证据处理：

**已正确迁移：** 验证内容并修复索引。

**确实误删除：** 从对应 Git 对象恢复，保留当前其他修改。

**授权清理：** 保留可追溯归档，不重复恢复废弃副本。

**原因不明：** 标记 `BLOCKED`，保留现场，继续处理其他独立安全事项。

### 5. 保留脚本修改

特别保护：

`reports/R114-02/make_checks_with_runs.py`

检查其 Diff 来源和实际用途。

不能因为属于 R114 历史文件而随意覆盖。

### 6. Git worktree 修复

逐项检查已有工作树的：

- 工作目录；
- `.git` 指针；
- common dir；
- 当前 HEAD；
- 分支；
- 未提交状态；
- Owner；
- Agent 占用；
- 路径移动记录。

如确实因目录迁移造成指针损坏，应按 Git 支持的工作树移动及 `git worktree repair` 机制修复。

不允许通过删除并重新克隆覆盖已有工作树。

---

## 四、P0/P1：限制内存和 I/O 风险

### 1. AVD 运行规则

维持：

```text id="v8jlzj"
Restart=no
UnitFileState=disabled
ActiveState=inactive
```

AVD 仅允许明确测试任务按需启动。

启动前必须检查：

- 当前内存与可用 Swap；
- 是否已有模拟器实例；
- Gradle/JVM 占用；
- Edge 活跃游戏实例；
- SSD 剩余空间；
- 其他测试任务是否占用同一 AVD。

禁止自动购买器测试、完整 APK 构建和多个浏览器压力测试无控制地同时运行。

检查 AVD 配置中的 RAM、图形后端和启动参数；如需降低内存配置，采用最小可验证修改，不破坏 Android 真实行为测试。

### 2. Edge/Playwright 标签泄漏

重点排查：

- 是否不断打开新的 `127.0.0.1:8080` 游戏标签；
- 是否存在无限重试；
- 是否每次测试都启动新的浏览器；
- 是否遗漏 `browser.close()` 或 `context.close()`；
- 是否存在测试退出后仍存活的浏览器实例；
- 是否存在 DevTools/日志页面持续累积；
- 是否存在 Agent 直接打开浏览器而不登记会话所有权。

修复实际生命周期问题。

默认仅允许一个受控的可见游戏测试会话。

其他测试优先使用无头模式或已存在的浏览器上下文，但必须以测试需求为准。

不允许直接终止用户正在使用的 Edge 主会话。

### 3. Gradle 和 Kotlin 构建

继续使用已验证的 Kotlin → D8/DEX → APK 技术路线。

- 优先 Gradle 离线构建。
- Android 业务新增或修改必须采用 Kotlin。
- 不新增 Java/Smali 业务实现。
- 限制 Gradle Worker、JVM 内存和不必要的并行。
- 不因恢复环境而反复构建完整 Release。
- 需要最终 Release 时，每轮原则上一次候选构建。
- 复用现有合法缓存和构建证据，不伪造结果。

### 4. NVMe 监控

在安全且低负载的情况下继续观察：

```bash id="xaj6er"
journalctl -k -b --no-pager |
  grep -Ei 'nvme.*timeout|reset controller|I/O error|abort status'
```

以及 NVMe SMART。

若内存正常时再次出现 NVMe timeout、控制器重置或文件系统错误：

- 停止新的高负载写入；
- 保留日志；
- 核实独立备份；
- 进一步检查控制器、内核、PCIe、电源管理和硬件连接；
- 不把问题机械归因于 AVD。

`smartctl -x` 曾出现用户态崩溃，可优先使用已正常工作的 `nvme-cli`，不必反复触发相同 Core Dump。

---

## 五、P1：全项目仓库集中迁移与中文重命名

### 1. 唯一正式工作区

项目根：

`/home/oreki/AD-Oreki-Edition/`

它本身是独立 Git 仓库：

`OrekiDawson/AD-Oreki-Edition-Workspace`

全部已确认属于本项目的独立源码、Wiki、网站部署与专用工具仓库，都应位于这个根目录的直属一级目录。

不得在根目录之外长期散放项目主检出。

不得额外增加 `repos/`、`projects/`、`仓库集合/` 等第二层包装。

### 2. 目标目录结构

```text id="53uv7b"
/home/oreki/AD-Oreki-Edition/
│
├── .git/
├── AGENTS.md
├── README.md
│
├── 安卓端/
├── 网页端/
├── 中文维基/
├── 网站部署/
├── 屏幕观测/
│
├── 工作树/
├── 项目管理/
├── 文档资料/
├── shared/
└── 其他 Workspace 管理文件
```

### 3. 固定仓库映射

| 本地目录 | GitHub 仓库 |
|---|---|
| `安卓端/` | `OrekiDawson/AD-Oreki-Edition-Android` |
| `网页端/` | `OrekiDawson/AD-Oreki-Edition-Web` |
| `中文维基/` | `OrekiDawson/AD-Oreki-Wiki` |
| `网站部署/` | `OrekiDawson/OrekiDawson.github.io` |
| `屏幕观测/` | `OrekiDawson/frame-observer` |

R125 报告确认用户已主动删除 GitHub 连接器的本地主检出，当前正式范围只有五个子仓；不得擅自恢复。其他仓库仅在用户新的明确授权和真实归属核实后才可纳入。

不因扫描到其他 Git 仓库就擅自迁移不相关的个人项目。

**特别注意：`/home/oreki/Android/Sdk` 是 Android SDK，不是 Android MOD 仓库。绝对不能把 SDK 误搬到 `安卓端/`。**

### 4. Git 历史与远端保护

本轮主要修改**本地检出目录名称**，不修改 GitHub 仓库名。

所有子仓必须保持：

- 自己的 `.git`；
- 自己的 `origin`；
- 独立提交历史；
- 独立分支；
- 独立 CI/CD；
- 独立发布门禁。

禁止：

- 把源码直接纳入 Workspace Git；
- 把子仓改成 Submodule；
- 创建意外 gitlink；
- 用 Subtree 混合历史；
- 创建重复克隆并弃置原仓；
- 在未经许可时修改远端仓库名或公开 URL。

更新 Workspace `.gitignore`，使独立子仓不进入总仓版本跟踪，并验证不存在意外嵌套追踪。

### 5. 安全迁移流程

按仓库执行：

`DISCOVER → SNAPSHOT → LOCK → MOVE → REPAIR → VERIFY → RELEASE`

依次：

1. 核实真实原路径及 `origin`。
2. 检查未提交修改、未跟踪文件和其他工作树。
3. 确认没有其他 Agent 正在写该仓库。
4. 保存迁移前快照。
5. 同文件系统优先安全重命名。
6. 如跨文件系统，采用验证后切换，不提前删除旧副本。
7. 修复 Git worktree 和有效绝对路径。
8. 定向验证源码、测试、CI 脚本。
9. 确认迁移完成后再释放 Owner 锁。

当前路径已正确的仓库直接验证，不重复搬迁。

任一仓库遇到阻断时可先处理其他独立仓库，不允许整轮停在一个小问题上。

### 6. 有效路径全面修复

重点核对：

- Workspace README、AGENTS、仓库索引；
- Git worktree 映射；
- Android/Web/Wiki 各仓 Agent 规则；
- Codex/dsh/Claude Code 工作目录；
- Shell、zsh、用户级 systemd 配置；
- Gradle、Kotlin、R8、D8；
- `build_mod.py` 和签名路径；
- Android SDK、AVD 及 APK 基线路径；
- Node、Vite、Playwright；
- Wiki 构建脚本；
- Pages 部署和 CNAME；
- GitHub Actions、SSH 发布脚本；
- OneDrive/Google Drive 交付；
- 构建日志、测试入口及任务派发脚本。

保留技术上必须使用的标准文件名、模块名和协议路径。

不为追求中文命名破坏 `.github/`、`AGENTS.md`、`package.json`、`gradle/`、Android 包名等工具链要求。

历史报告中的旧路径保留原始事实，不做破坏性全文替换。

### 7. 更新长期规则

Workspace 当前 `AGENTS.md` 仍使用英文五仓映射，必须在实际完成迁移并验证后更新。

新的正式规则是：

> AD-Oreki-Edition 以 `/home/oreki/AD-Oreki-Edition/` 为唯一项目根目录。所有已确认属于本项目的独立 Git 仓库作为直属一级子目录集中管理，人工维护目录优先准确简体中文。每个子仓保留独立 Git 历史及远端，不使用 Submodule/Subtree，不向 Workspace 提交子仓源码。移动仓库必须保全未提交工作、核对 worktree、同步修复有效引用并完成验证。

不能同时存在两套互相矛盾的正式目录映射。

不把运行中的 R125 状态反复堆入长期规则，应写入本轮任务台账和报告。

---

## 六、P1：恢复 Android/Web 核心开发

完成必要系统恢复与数据保全后，立即回到游戏开发，不得长期把目录管理当作唯一主线。

### 1. 不变的游戏目标

Android/Web 双端：

- 真实新档墙钟时间不超过 180 分钟；
- 可见行为和阶段逻辑一致；
- 游戏过程爽快但合法；
- 减少没有价值的等待与切页；
- 保留有趣的手动操作；
- 保持原版存档导入、导出及合理的双向互通兼容。

绝对禁止伪造：

- 资源；
- 货币；
- 购买与升级；
- 时间；
- 游戏进度；
- 阶段解锁；
- 挑战结算；
- 成就；
- 现实与天神完成记录；
- 存档；
- 终局和 Credits；
- 任何测试或发布证据。

### 2. 五阶段真实体验

| 真实墙钟时间 | 玩家体验目标 |
|---|---|
| 0～30 分钟 | 快速成长，建立玩法理解 |
| 30～75 分钟 | 无限与永恒体系逐步展开 |
| 75～130 分钟 | 现实系统与主要天神内容 |
| 130～165 分钟 | 后期挑战、Pelle 终局 |
| 165～180 分钟 | 最终突破、真实结算与收尾 |

必须按真实游戏进度判定阶段，而不是按时间直接发资源、解锁页面或触发结算。

阶段边界可采用既有审查容差，但不得把容差变成运行时作弊机制。

首次 Reality 早于约 70 分钟需要触发 PACING 审查。

真实 PACING FAIL 应停下修复相应阻断，不能仅以总时长达标放行。

### 3. 当前重点游戏问题

优先依据最新源码、运行证据和 PR 状态核查：

- Android 首次大坍缩后提前显示永恒入口、时间维度、无限挑战的问题；
- 打破无限后提前解锁永恒的问题；
- 侧栏和底栏阶段门禁错误；
- Android/Web 自动购买器解锁时机差异；
- Reality 后自动永恒失效；
- TT/TS/TD 购买停摆；
- DS6 和后期 Reality 路径阻断；
- 自动购买器与手动操作冲突；
- 真实新档 PACING FAIL；
- 存档跨端兼容；
- 最终 Pelle、挑战与 Credits 真实结算。

历史问题如果已修复，必须先核实，不重复实现。

### 4. 自动购买器和调度器

- 调度器支持 1～60 秒 tick；
- 默认 10 秒；
- 调度器是自动购买器配置的唯一权威；
- 玩家手动修改后，下一 tick 应恢复调度器决定的配置；
- Android/Web 行为一致；
- 尊重手动玩法；
- 禁止无限购买重试或高频空转；
- 不让自动化制造虚假资源与结算。

### 5. 商店与存档

按现行目标：

- Android/Web 移除商店入口与商店加成；
- 不通过隐藏 UI 的方式保留实际付费加成；
- 保持原版存档兼容；
- 不因移除商店破坏旧存档读取；
- 不污染上游已有存档字段；
- 双端对应行为一致。

---

## 七、Android 工程与测试规则

Android 上游基线为 3.21.0。

业务实现继续遵循 Kotlin-only 规则。

不得新建 Java/Smali 业务逻辑。

### 构建原则

- 优先复用已验证的 Gradle、AGP、R8 和 D8 工具链。
- 优先执行最小定向验证。
- 默认离线构建。
- 不为修复路径问题反复完整构建 APK。
- Android Release 构建需记录实际源码 HEAD、APK 大小、SHA-256、签名及测试结果。
- 上一轮产物不得冒充 R125 新候选。

### 测试优先顺序

1. 静态源码与针对性单测；
2. 必要的轻量构建验证；
3. 可行时使用真机；
4. 资源条件允许时使用单实例 AVD；
5. 最终候选才进行有证据的完整新档体验与终局测试。

AVD、Release 构建、签名和最终发布属于受限资源，必须由 Lead 统一管理。

---

## 八、Web、Wiki、Pages 和工具仓

### Web

与 Android 保持游戏行为等价，使用现有 JS 工程架构。

重点验证：

- 游戏真实逻辑；
- 自动购买器；
- 存档兼容；
- 侧栏解锁；
- 真实浏览器行为；
- 移动端布局；
- PACING 与 Credits。

修复 Playwright/Edge 标签泄漏，避免大量可见页面长期运行。

### Wiki

保持中文维基风格、条目质量和既有许可。

不为增加条目数量制造 AI 味浓重的流水账。

Wiki 构建与正式上线状态必须分开记录。

### Pages

保持已有站点与 HTTPS、域名和部署行为。

`网站部署/` 是独立 GitHub Pages 仓库，属于部署副本，不是 Android/Web 游戏源码来源。

本地目录迁移不能擅自造成线上重发布。

### 工具仓

包括 `frame-observer`；GitHub 连接器远端仍可保留历史，但本地主检出已由用户主动删除，不得擅自重建。

保持现有功能及独立 CI。

优先修复与目录迁移直接有关的问题，不把 R125 扩展成工具仓大规模重写。

---

## 九、GitHub PR、审查与费用

### 1. 最新已知事实

Workspace PR #11：

`https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/pull/11`

已合并，内容是总仓事实索引、历史归档与中文导航整理。

不得重复提交该 PR 已完成的整理。

Workspace Issue #20：

`https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/20`

继续作为跨仓 Owner、HEAD、CI、Review 和交接索引。

这些是启动时已知事实，执行关键操作前仍须重新读取真实状态。

### 2. Review 规则

- Kody 只使用 Balanced，不使用 Heavy。
- 同时最多 3 个已授权的在途付费审查，包含 Wiki 原生审查。
- Android/Web 每 UTC+8 自然日共享最多 100 次有效主动审查。
- 80 次是预警，不是硬停止。
- 同一 HEAD 和适用配置不得重复收费审查。
- Kody `SKIPPED` 不等于 `PASS`。
- 审查平台的忽略文件规则不自动免除 GitHub Required Checks。
- 已完成且符合送审资格的 PR 不应无期限停留 Draft。
- 不得因为 CI PASS 就跳过 Review Threads、真实验证与平台门禁。

用户已经在 Kodus 平台设置了对 `AGENTS.md` 与 `CLAUDE.md` 的文件忽略规则；这不代表 PR 级调用必然完全免费，必须以实际平台行为和账单为准。

### 3. 预算硬限制

DeepSeek 实际可用余额低于 **¥10** 时：

**暂停全部项目任务，停止付费调用，释放 Subagents。**

余额或 Provider 授权未知时不得主动产生费用。

不自行充值、不换 Key、不切换 Provider 绕过限制。

周期预算达 80% 时预警并收缩非关键付费工作；达 100% 或下一批调用可能超额时停止新增收费任务。

### 4. 云端与本地交接

本地和云端不能争抢同一仓库工作树或 PR。

云端既有三个时段为 UTC+8：

- 07:00～08:50
- 12:00～13:50
- 18:00～19:50

这些时段内，本机对共享 GitHub Issue/PR 默认只读；存在明确交接与实际 Owner 授权时才可修改共享目标。

不因 R125 新启动就擅自覆盖云端正在处理的 R124/R125 相关分支。

本轮启动时核查 `origin/main`、实际 HEAD、当前规则、Issue #20 和真实工作树。

无需重建已经运行的云端自动化或新增定时任务。

### 5. PR 收口

按：

`INTAKE → TRIAGE → ACT → VERIFY → PERSIST`

对实际具备合并资格的 PR，核查：

- 最新 HEAD；
- 当前 Diff；
- Required Checks；
- 分支保护与 Ruleset；
- Review 和行内 Threads；
- 定向运行证据；
- 费用与权限；
- Owner 和交接。

通过后实际推进合并。

不合格的标记具体阻断原因。

不刷空 Commit、空评论或重复付费审查。

---

## 十、多 Agent 调度

Lead 负责：

- R125 目标与编号；
- 预算和安全门禁；
- Git Owner 与冲突管理；
- 目录迁移协调；
- AVD、构建与签名独占资源；
- PR 最终合并和发布；
- 玩家体验及验证结论。

Subagents 使用独立工作树，通过文件派单和文件汇报协作。

### 首批可并行任务

**R125-01：系统故障证据和环境安全**

确认 OOM、NVMe、AVD、Edge 和 Core Dump 的防复发状态；不擅自开启高负载。

**R125-02：Workspace Git 文件与历史证据恢复**

保全工作现场、核查 37 个删除文件、维护工作树完整性。

**R125-03：仓库布局盘点与迁移**

确认全部项目仓库、中文目录名称、实际迁移及 Git 引用修复。

**R125-04：路径与工程入口修复**

修复 Android/Web/Wiki/Pages/工具仓必要路径，并完成定向验证。

**R125-05：Android P0/P1 游戏问题**

优先处理阶段门禁、进度合法性、自动购买器或 PACING 的明确阻断。

**R125-06：Web 对应逻辑与浏览器测试**

保证双端一致，同时修复可见 Edge 实例堆积问题。

**R125-07：GitHub PR、CI 与交接收口**

只在实际授权、无 Owner 冲突、费用允许的前提下处理。

这些编号属于 R125 内部任务，不得再派生新的开发轮次。

### 动态派发原则

- 根据风险和资源实际可用情况启动 Subagent。
- 不让两个 Agent 同时搬同一仓库。
- 不让两个 Agent 修改同一工作树。
- 不允许多个模拟器实例互相抢占。
- 等待 CI 或 Review 时，继续处理其他独立工作。
- Subagent 完成后 Lead 核实产出，并立即评估下一项可执行任务。
- 无有价值且安全的任务时正常释放 Agent。
- 不为空耗 Token 强行保持多个 Agent 在线。

发生 OOM、NVMe 新错误、数据损坏或预算硬停止时，立即停止有风险的后续动作。

---

## 十一、验证与交付

### 1. 数据恢复验收

必须确认：

- 历史文件去向清楚；
- Git 对象完整；
- 未提交修改保留；
- 工作树引用有效；
- 不存在意外删除唯一证据；
- 不存在意外强制覆盖；
- 迁移前快照可查。

### 2. 仓库迁移验收

每个直属子仓执行：

```bash id="45j5yh"
git -C "<仓库新目录>" rev-parse --show-toplevel
git -C "<仓库新目录>" remote -v
git -C "<仓库新目录>" status --short
git -C "<仓库新目录>" worktree list
```

验证：

- 主检出位置正确；
- 中文目录已真实生效；
- 原始远端保持不变；
- 工作树有效；
- 未提交修改完整；
- Workspace 不追踪独立子仓源码；
- 技术路径与启动脚本可用；
- 不存在额外多层包装；
- 没有重复克隆冒充迁移成功。

### 3. 环境稳定性验收

- AVD 默认关闭；
- AVD 不自动复活；
- Edge 测试实例可控；
- 内存不持续失控；
- 没有新的已确认全局 OOM；
- 低负载下没有再次观察到 NVMe timeout；
- Git 和构建文件未出现新的 I/O 损坏迹象。

短暂运行正常不代表已证明硬件绝对可靠。

### 4. 游戏验收

Android/Web 按实际修改进行最小必要验证。

合格候选需具备真实证据：

- 新档推进；
- 阶段解锁；
- 自动购买器；
- 存档互通；
- 关键挑战；
- Reality 与天神；
- Pelle；
- 最终 Credits；
- 墙钟时间；
- 双端一致性。

缺失的运行验证标记 `NOT RUN`。

失败标记 `FAIL`，不能用历史成功结果替代。

### 5. 发布纪律

按最新长期规则，非峰时每四小时至少一次合规新版本交付是硬性频率要求，Stable Release 或 Pre-release 均计入同一份额；核实峰时可跳过且不补发，正式稳定版仍必须通过全部适用门禁。

条件不满足时不得为了赶节奏冒充稳定版。

Android 发布需要四渠道同一 APK 和 SHA-256：

- GitHub Releases；
- OneDrive；
- Google Drive；
- 本地 SSH。

不得擅自发布未通过游戏真实性和签名门禁的候选。

不伪造渠道成功结果。

---

## 十二、反馈和状态报告

必须及时向用户反馈真实进展。

每次有实质进展时报告：

| 项目 | 内容 |
|---|---|
| 当前任务 | R125 子任务编号 |
| Owner | Lead 或具体 Subagent |
| 实际产出 | 文件、Commit、PR 或测试 |
| 验证 | PASS / FAIL / NOT RUN |
| 阻断 | 原因与证据 |
| 下一动作 | 已确定的可执行动作 |
| 资源 | AVD、Gradle、浏览器、签名占用 |

实际执行状态统一采用：

- `RECOVERED`
- `MIGRATED`
- `PASS`
- `FAIL`
- `WAITING`
- `BLOCKED`
- `NOT RUN`

不得把“正在计划”“创建任务”“PR 已建立”“Kody 已跳过”写成完成。

工作记录和当前轮次证据写入 R125 专属任务目录，不修改 R124 的历史编号或覆盖旧结果。

有实质变化时更新 Workspace Issue #20，不刷重复评论。

## 十三、R125 完成条件

本轮完成必须同时具备以下证据：

1. 死机后的重要数据与未提交工作已保全。
2. Workspace 异常删除的历史文件已逐项查明并安全处理。
3. 必要 Git 工作树已经恢复或证实完整。
4. 全部已确认属于本项目的主仓库已集中至总根目录，并完成中文重命名。
5. 相关绝对路径、脚本与工程入口完成实际修复和验证。
6. AVD 自动启动和异常重启风险得到控制。
7. Edge/Playwright 实例泄漏得到实际治理或有明确、可复现的结论。
8. Android/Web 至少完成已授权、有价值的实际游戏修复或验证工作。
9. 适用的 GitHub PR 和交付门禁得到真实处理。
10. 真实 180 分钟及五阶段目标达到验收要求，或者明确列出尚未解决的阻断与对应证据，不伪称通关。

**R125 是实际执行任务，不是规则整理任务。**

**本版首要动作：核对已完成迁移/历史文件恢复没有回归，确保内存与 NVMe 安全，优先使用 AVD/Playwright 推进游戏 P0/P1；并行安全批量撤收冗余工作树、统一系统级工具链。不要重复搬迁五仓。**

不要等待额外确认，不要重复创建 `/goal`，不要把调查报告当作最终成果。

立即执行 R125。
---

## 十四、R125 大规模 Git 工作树与分支清理（当前明确执行授权）

**目标：实际净回收尽可能多的 100～120GB SSD 空间。** 这不是可破坏数据的硬 KPI，优先保护现有任务、Git 历史、未提交内容和唯一证据。用户此前统计的本地六仓（总仓+五个子仓）共 341 个本地分支、212 个登记 worktree，`工作树/` 占用约 137GB，其中安卓端 119GB、网页端 12GB、`experiments/` 约 5GB；远端七仓统计 390 个分支，**均须在执行时重新测量**。GitHub 连接器仅算远端历史对象，**不恢复已由用户删除的本机检出**。

**必须立即批量实际执行，不停留在清单：**
1. 逐仓核验 `git worktree list --porcelain`、`git branch -vv`、实际路径和 `origin`；对每个工作树记录大小、HEAD、当前分支、`git status --porcelain`、未跟踪内容、活跃 Agent Owner/进程、开放 PR、独有提交和唯一构建/测试证据。
2. 分类 `KEEP / REMOVE / BLOCKED`；主检出、R125 活跃任务、开放 PR 所需工作树、未保全改动、无法确认 Owner/数据、唯一测试存档/签名/构建证据一律保留。独有提交可以**单独保留可靠分支/完整引用而移除整棵工作树**，但先证实数据可恢复。
3. 安全候选按空间收益优先核实：`android/r115-p0-gate` 约 6GB、`r122-c9-break-settlement` 3.8GB、`r124-dilation-auto` 3.5GB、`r121-01` 3.3GB、`r109-build` 2.2GB 等。**旧名称和大体积不能直接证明允许删除。** 查清每个目录是否存在独有未提交代码和被 Agent 占用。
4. 已验证干净且可移除时调用所属主仓的 `git worktree remove <绝对路径>`（**不加 `--force`**）；每批检查其他工作树的 HEAD/status 和磁盘 `du`、`df`，记录实际释放空间，然后继续下一批。
5. 对剩余工作树仅删除真正可重建且无人占用的 `build/`、`node_modules/`、`dist/`、D8/R8 临时产物，保留必要的历史运行证据、共享依赖缓存和软/硬链接目标。
6. 最后再按实际合并/替代状态清理本地和远端过期分支。优先 `git branch -d`；squash/rebase merge 要核验补丁与 `main`，不能因祖先关系不明而 `-D`。远端分支保护默认分支、开放 PR、活跃 Agent、独有提交和部署引用；删除远端引用基本**不产生本地 SSD 节省**。
7. 建立极简 `CREATE → USE → VERIFY → HANDOFF → CLEANUP` 生命周期：每个新工作树登记任务/Owner，完成后及时评估删除，不造新的审计守护进程。尽量把留存工作树收缩至活跃必需量，不把 Android 5～10、Web 3～6、总仓/Wiki 2～4 的建议规模当硬限。

**严格禁止：** `git reset --hard`、`git clean -fdx`、`git worktree prune`、`git worktree remove --force`、`git branch -D`、`git push --force`、`rm -rf 工作树/` 和 `git gc --prune=now`。除非逐项核实，不以任何删除脚本取代必要的数据保护。若 NVMe I/O 新报错先停高负载写入、保全证据。本轮只有在 Owner、云端共享写入窗口、预算均允许时才改 GitHub 远端分支。

逐批报告“原目录/HEAD、删除理由、清理前后工作树数量、`du` 占用、`df -h` 可用空间的实际变化、保留与阻断原因”。不准把目录表观缩减直接冒充磁盘净回收。只要有可安全清理的对象就持续处理，清无可清时真实收口。

## 十五、R125 系统级工具链统一与重复安装清理

详细操作要求已保存于 [R125 工具链统一专项](../../tasks/R125-系统级工具链统一与重复安装清理.md)，本节与其合并作为**本轮必须实际执行的授权**；补充指令不可冲突于安全、权限和游戏验收门禁。

1. 先盘点 Kubuntu APT/用户目录/全部项目 worktree 中重复的 JDK、Android SDK/ADB/platform-tools/build-tools、AGP、Gradle、Kotlin、D8/R8、Node/npm/pnpm、Python、.NET、Git、GitHub CLI、Rust、rg、REA/JADX、Playwright 浏览器。记录所有位置、版本、`type -a`/`readlink -f`、`dpkg -S`、包管理器归属、磁盘大小、锁定版本和真实使用者。
2. **适合系统级共享的工具**优先采用 Kubuntu 官方 APT、可信官方包或受管 `/opt` 安装。系统级不是强行将全部内容搬入 `/usr/bin`。如 `~/Android/Sdk` 已是唯一可共享的 SDK，允许保留，不因 `/opt` 名称而重复复制 12GB。
3. **必须保留项目锁定项**：`gradlew`/Gradle Wrapper、AGP/Kotlin/D8/R8 兼容依赖、`package-lock`/`pnpm-lock`/`packageManager`、项目 venv、.NET `global.json`、Playwright 包与兼容浏览器版本。共享 `GRADLE_USER_HOME`、pnpm store 和受管浏览器缓存；不全局替换固定版 Wrapper，不直接删除实际需要的 NDK/build-tools。
4. Python 遵守 PEP 668，系统 Python 由 APT 维护，CLI 可用 pipx 等受管方案；不做 `sudo pip install` 或 `--break-system-packages`。JDK 21 或实际需要的 JDK 应验证 ABI/AGP 兼容，不盲改 `/usr/bin/java`；Node 多项目版本需求时优先安全管理多版本而非强推单一最新版本。
5. 执行 `INVENTORY → DEPENDENCY CHECK → SNAPSHOT → INSTALL → SWITCH → VERIFY → REMOVE DUPLICATE → MEASURE`。APT 安装前检查可信来源、包版本、依赖模拟和签名。对 `JAVA_HOME`、`ANDROID_HOME`、`ANDROID_SDK_ROOT`、PATH、`~/.zshrc`、非交互 shell、systemd --user、Gradle、Playwright 和项目脚本逐个核对真正生效，先最小验证再删除原路径。
6. 最小验证使用真实 `java/javac`、`adb`、`sdkmanager`（若可用）、`node/npm/pnpm`、`python` 版本及实际的 Android Kotlin/AGP/D8 构建入口与 Web/Wiki 定向测试；**版本号正确 ≠ 真实功能 PASS**。保持 Android Kotlin-only 与签名/安装兼容，不为节省空间做额外重型 Release。
7. 保护 Android AVD 用户镜像/状态、真实存档、Edge 配置、现存签名、唯一构建文件和历史反编译结果。JADX 使用 `jadx --deobf -d out_folder input.apk`，同一官方基线完整导出一次即可，后续按需增量复用，基线变更或真实证据不足再全量处理。
8. 只通过包管理器卸载其拥有的文件；`apt -s autoremove` 不确定时不执行。确认旧副本零引用后再清理，记录版本、原/新目录、受控回滚办法、`du`/`df` 实际收益。系统级写入仅在当前明确授权下用于必要软件，不进行无关全盘升级或其他系统改造。

**系统安全硬门禁：** 曾有三次 OOM 和 NVMe FLUSH timeout，AVD 服务保持 `inactive / disabled / Restart=no`，不同时运行大量 Gradle/AVD/Playwright/Edge 标签。事故 Core Dump 与受控快照仍有取证价值，不因清理空间盲删。

## 十六、用户新增的完整开发与行为约束（R125 常驻执行条件）

**职责、模型与目标。** ChatGPT 决策、唯一分配编号及 Prompt；Agent 负责源代码、GitHub/CI/CD、Pages 和四渠道交付。始终优先实际玩家体验、双端可见行为等价、真实 180 分钟最佳体验、合法挑战/结算、减少空等与切页，保留手动趣味。全程简体中文（回复、人工注释、分析摘要、文档），文本 LF。规则和实时项目状态在启动或恢复时从现行 `AGENTS.md`、`FACTS.md`、`任务/`、`reports/` 与最新源码/GitHub 查证，不能依赖旧聊天上下文。下次**用户主动开启新轮**才按用户最新指定的无空格完整 `/goal` 前缀提交；R125 中途不得再发 `/goal`。

**P0/P1 调试与定位。** 第一次实质游戏动作应在满足 OOM/AVD 独占条件后使用真实 APK + AVD/必要真机及 Playwright/Chromium 手机视口复现 Bug。P0：崩溃、无法启动、阶段提前解锁、存档损坏、核心失效；P1：180 分钟瓶颈、自动化失效、GUI 延迟、双端差异；P2：体验、工具迁移、非阻断债。Android 结合 logcat、DEX/ABI、Gradle、截图；Web 结合 console、DOM、Playwright、存档、浏览器行为；区分症状、根因、修复与定向回归，不得 GUI 遮挡或隐藏错误。原版阶段、GUI 或结算行为变更，按改动范围核对官方原版。

**Android 3.21.0 与工程。** Web 仍采用独立冻结上游，版本可异但 MOD 行为一致。Android 新增/修改业务一律 Kotlin，不新增 Java/Smali 业务、空壳或伪迁移；`67 语义化命名，混淆名称仅在必要 ABI 适配。渐进迁入标准 AGP，启用 R8，并以包名、资源、DEX、ABI、签名、安装及运行验证替换 apktool 旧环节；保持 `Kotlin → D8 → DEX → APK` 可验证，未达稳定前不损坏现有链。JDK/SDK/Gradle 离线优先，依赖真实缺失再联网；JADX 基线复用，Python 继续承担合理的编排/处理/测试职责，不额外无效依赖。

**手机远程 Agent。** 优先 `Codex CLI + DeepSeek + Twinny`；先独立实测 Steer、工具调用、Owner/会话隔离及恢复，再迁主力。保留 Codex CLI 与 OpenAI/DeepSeek 独立配置，不破坏现有任务。不得把纯 larksuite/cli 当作已具备 Twinny Goal/会话桥接能力而擅自替换。

**五阶段体验。**
| 真实墙钟时间 | 玩家体验 |
| --- | --- |
| 0～30 分钟 | 快速成长，建立玩法理解 |
| 30～75 分钟 | 无限与永恒体系逐步展开 |
| 75～130 分钟 | 现实系统与主要天神内容 |
| 130～165 分钟 | 后期挑战、Pelle 终局 |
| 165～180 分钟 | 最终突破、原版真实结算与收尾 |

不得按时钟强行发资源、解锁、改存档或写挑战完成位；所有挑战通过原版真实结算入口完成。既有阶段审查容差不是运行时解锁机制。自动购买器由调度器**独占管理**，开关关闭立即停止，间隔 1～60 秒、默认 10 秒，购买与调度同 tick；手动选择下一 tick 恢复调度器权威配置，不抢手动、不跨阶段、不伪造购买记录。Android/Web 均按现行授权移除商店和商店加成，保持原版存档双向兼容。

**GUI/教程。** UI 对资源、阶段、自动化、配置实时响应（Android 省电模式按原既定例外）。Android 原创页深色、教程按钮 `#0078D7`、顶栏“当前页面”、默认科学记数法；Web 关闭新闻，优先 Android Chrome 默认手机视口，不做无关桌面专项验收。双端教程完整简体中文、玩家视角、忠实保留原版信息，MOD 独有内容仅附录 F；不为玩法强迫无意义切页。

**测试真实性。** 修改范围内做最小必要验证，重要判断覆盖正反极性、边界及失败路径；挑战、存档、自动化、阶段门禁、大型工程迁移扩大对应验证，不进行无关全量。双端各维护 `savestates/`，样本写明版本/来源/用途/预期，不含敏感数据。`静态 PASS ≠ 构建 PASS ≠ 真正功能 PASS ≠ 可发布`。测试需调用真实生产行为，不写只复制常量的假测试。统一 `PASS / FAIL / BLOCKED / NOT RUN`，无运行证据时必须 `NOT RUN`。

**Kody、配额与 PR。** 优先核实项目现行 Oreki-Audit[Bot] 或有效配额脚本的**真实存在、权限与当前状态**，不能仅凭历史名字就认为已部署或擅自重新激活已退役 Bot。按有效机制判断 Kody Balanced 请求和用量；不使用 Heavy。Android/Web 自然日共享有效主动审查上限 100 次（80 次预警），Wiki 独立统计，全项目同时最多 3 个合法在途付费审查。Kody skipped 不等于 PASS；同 HEAD/配置不重复收费。Review Threads、Required Checks、正式 Ruleset 及定向真实验证均按有效规则收口，不能 CI 绿就硬合。不同任务 PR 单目标、中文 Commit，已授权合格成果应 Push；高风险走 PR，保护其他 Agent 分支，不强推。Wiki 注重准确内容/中文条目，不堆 Changelog。

**费用与运行窗口。** 周期预算达 80% 预警，100% 停止新增收费；DeepSeek 可用余额 < ¥10 全员暂停并释放 Subagent；未知余额/Provider/授权不得假定可付费。不重建 Key、不擅自充值。按现行规则处理本地 UTC+8 峰谷及云端 Issue/PR 07:00–08:50、12:00–13:50、18:00–19:50 Owner 交接，期间对共享写目标默认只读，除非完成明确无冲突交接。不要新增后台巡检/自动化来绕过峰谷限制。

**Lead 多 Agent。** 文件派发/文件汇报、独立 worktree 和 Owner；AVD、签名、最终 Release 与部署独占。Lead 接收到 Subagent 完成、失败或取消后即时核实 Commit/PR/测试、更新任务并动态重派有价值的独立任务。等待 AVD 长跑时继续推进不依赖设备的 Android/Web 修复；Android Engineering 已完成 #243 后可承接无冲突 AGP/R8/Kotlin/ABI；Web Game 继续 PACING/自动永恒/EC；Rule Governance 遇 WAITING 可记录并释放，不重复刷审查。Lead 保留跨端决策、高风险合并与正式发布；无安全任务正常释放，不造占位、不无限空唤醒。Agent 处理真实 Subagent 消息后不得静默结束，**每次正常可见回合必须给出有实质信息的中文正文**，列各 Agent 成果、阻断、下一任务与 Lead 独占资源。Subagent 完成、Lead 回合结束、Goal 完成不得混同。

**四小时双轨交付与实证。** 用户已将节奏改为合法非峰时发布窗口内每四小时**至少交付一份**真实新版本（硬性最低频率），合格稳定版与明确标记的 Pre-release 同等计入；峰时可跳过、不累计欠账或事后强制补发；非峰时到期仍无安全合规候选时明确 `BLOCKED`、记录频率未达标，不能冒充稳定版或为了凑数重复上传。用户已授权 Agent 自行组织正常发行节奏；Android 仅合格后同一 APK 和 SHA-256 发布 GitHub Releases、OneDrive、Google Drive、本地 SSH/SFTP，复用单次构建产物、本地 `cp + sha256sum`、远端最小必要回读，保留旧稳定签名和回滚。Web 验收后由 Agent 负责 `oreki.net` Pages 部署并核验线上 SHA、资源与关键行为。无合格新候选不准误发旧包。每轮无论成败均在合法 Owner/CI 门禁下提交真实成果与证据，完成当前 R125 后安全收口，不自启 R126。

## 十七、更新版任务队列、验证与交付

**已完成且仅需防回归：** Workspace 现场恢复、37 文件 Blob 验证/中文归档、五正式子仓中文集中迁移、worktree 链接修复、AVD 自动重启关闭、部分 Android 路径/单测和 Web 连续性测试。不得重复移动五仓或强制恢复连接器。

**继续实质执行的队列：**
- **游戏 P0/P1**：Web 首次 Eternity 排队与 PACING FAIL 新档复测、Android 错误解锁/Reality 后死锁/自动化与存档/挑战、双端同阶段对照，按需 AVD/Playwright 单实例验证；
- **磁盘空间**：全部历史 worktrees 完整盘点后按可安全删除批量回收，争取 `100～120GB`，验证其他分支/证据仍完整；远端废弃分支合规治理；
- **工具链**：使用本机系统包和共享 SDK 真正统一安装，修复 PATH/ABI/构建引用，验证后删除重复版本；
- **AGP/R8**：在不破坏 3.21 稳定 APK/签名/存档条件下推进渐进官方工程迁移；
- **CI/PR/发布**：处理已授权 Issues 和 PR，符合审查、CI、运行门禁才合并或稳定发布；
- **故障防复发**：持续限制 AVD/Gradle/浏览器资源并观察 OOM、NVMe 真实错误。

**按批次反馈**：每个 Agent 的 Owner、确切文件/提交、测试 `PASS/FAIL/BLOCKED/NOT RUN`、未解决问题、下一个任务与受限资源；清理报告加真实空间净回收、删除前后工作树数量和仍保留理由。原始证据、签名、重要存档、唯一 APK、备份不被清理任务误删。完整通关必须真实 Credits/五阶段/新候选墙钟证据；没跑就是 `NOT RUN`。源码 Push ≠ 稳定版；文档上 GitHub ≠ 本机实际安装、清理和游戏修复。

**立即继续现有 R125，优先真实游戏 Bug 和安全清理、系统级工具去重，边执行边验证边交付；不要再发送新的 `/goal`。**


---

> **2026-11-22 最新节奏覆盖旧条款**：本轮所有仍提到“两小时只算稳定版”的旧描述，统一以 Workspace `AGENTS.md` 最新四小时双轨交付规则为准：Stable Release 与 Pre-release 共同累计真实新版本发布次数；已核实峰时可跳过，不追补缺失时段，未达到各自最低发布门禁不强行凑数。

## 十八、R125 用户明确授权：立即构建 Android Release APK 并以 Pre-release 四渠道发布（2026-11-22）

**授权说明**：用户要求 Codex **构建一份 Android Release APK，以 GitHub `Pre-release`（预发布测试版）形式提供手机下载测试，同时同步 GitHub Releases、OneDrive、Google Drive、本地 SSH/SFTP 四个发布渠道**。该用户实测候选**不等于合格稳定版**；本次新增授权仅放宽“必须先完成完整 180 分钟 / 五阶段全绿才可给用户测试包”的要求，**不放宽签名、安全、真实构建、文件一致性、必要启动/存档保护、权限和 CI/CD 平台硬门禁**。它可以计入每四小时一次的**统一发布数量**，但绝不能计作合格稳定版或 Android/Web 正式 PACING/ENDGAME 验收 PASS；四渠道同一 APK 只计一份。

**立刻执行，优先级高于普通工具链迁移、历史分支治理、文档管理；** 在不损害未提交任务、独占构建/签名环境和当前 P0/P1 证据的前提下，先获取可供用户安装的真实测试包。Lead 独占候选选择、签名和最终 Release 构建，其他 Agent 继续无资源冲突的独立游戏修复，不为生成测试包强行合并不合格 PR。

### 构建与门禁

1. 根据本地 Android 活动工作树、最新 GitHub 及证据选取**当前真实最新且可构建**的 R125 候选，核对每项拟纳入修复的实际 HEAD、是否已合并、未提交文件和 Owner；不能从陈旧 `main` 或混合了未验证文件的工作树误取源码。若需包含尚未合并的合法修改，严格按现有分支/PR、Required Checks、独占文件和发布规则处理，不偷合并、不丢弃其他 Agent 的 WIP。
2. 使用受控、可追溯的 **Android Release** 链路构建一次真实 APK（不是 Debug 包、旧 APK 重命名、未签名包、虚构的构建结果）；Gradle 离线优先，缺少真实依赖再联网。检查真实包名、版本名、`versionCode` 升级兼容、签名证书指纹、签名有效性、DEX/ABI、资源和 AGP/R8 迁移兼容。不能为测试版更换导致旧版安装无法正常升级的签名，也不能关闭安全机制。
3. 在内存/NVMe 安全、AVD/真机独占条件下执行**最小必要实际安装与启动冒烟**：APK 签名/安装、冷启动、导航/当前阶段基础交互、自动购买器总开关、关键存档读取/写回或安全导出。发现崩溃、无法安装、严重存档损坏或签名不兼容等阻断发布的问题，先修复或如实 `BLOCKED`，不将坏包发布给用户。
4. **完整 180 分钟长跑、五阶段 PACING、Reality/Pelle/Credits 尚未 PASS 时可以发布本次 Pre-release，但必须在四渠道说明中明确标为 `NOT RUN`/`FAIL`，不能冒充稳定版。** 已知错误阶段解锁、游戏节奏、自动化或存档相关问题必须逐项列出真实风险；若会破坏现有玩家存档，先阻断发布并修复。给用户建议先备份正式存档、使用新档测试。
5. 遵循现有版本与发布规范，生成**唯一、清楚标识预发布测试属性的版本/Tag/文件名**，且不得覆盖现有稳定版或历史同名资产。GitHub Release 必须实际设置 `prerelease=true`，不是只在标题写“Pre-release”；`draft=false` 仅在发布动作真正完成后可公开访问。不要虚构版本号或旧候选 SHA。
6. 从**同一真实签名 APK 文件**计算 SHA-256，在本机保留一份权威产物。按现有四渠道脚本和真实凭据将**相同字节的 APK**发布至：① GitHub Releases（附件、中文变更说明、Pre-release 标志）；② OneDrive；③ Google Drive；④ 本地 SSH/SFTP 发布位置。每渠道核实实际文件存在和哈希一致性，优先复用已受信任的本地校验/远端最小校验，避免无意义重复构建、大文件来回下载。凭据/权限缺失则记 `BLOCKED`，严禁假装已传完四处或公开云盘私密令牌。
7. 发布说明使用简体中文，清楚列出：**“R125 手机实测预发布版本，非稳定版”**、源代码 Commit/分支、版本名和 `versionCode`、APK SHA-256、签名兼容性、真实已通过的最低测试、`FAIL/NOT RUN/BLOCKED` 项、已知风险、适合用户重点测试的阶段（首次 Infinity、Break、Eternity、Reality、自动化、存档往返）、回报 Bug 时需要的复现步骤与日志/截图。不得在用户未确认前将此次测试结论记录为正式 PASS。
8. 结束时给用户四渠道**实际下载链接或准确路径**、发布 Release Tag/URL、同一 SHA-256、版本信息与各渠道 `PASS/BLOCKED`，以及最小验证结果。只发链接不附 SHA/候选 HEAD 或把云端 GitHub 更新当本机 Release 构建均视为未完成。
9. 四平台全部成功才称“**四渠道 Pre-release 发布完成**”；部分成功则如实列出已发布渠道和阻断原因，保留可用的测试包并继续尝试合法可行的渠道。发布完成后回归 R125 PACING、Android/Web P0/P1 和系统工具链/磁盘安全清理，用户手机测试反馈优先进入下一轮定向修复。

**本节为 R125 中途追加执行授权，不创建新的 `/goal`、不改 R125 编号、不重置计时，也不把用户申请一份 Pre-release 解释成无条件允许稳定版发布。**

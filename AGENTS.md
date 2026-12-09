# AD Oreki Edition · Agent 长期规则

> 跨仓规则和唯一任务书以 [Workspace](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/pull/128) 为准。本仓 §3 规定统一架构；旧 Android 独立引擎资料按适用版本追溯。开始任务先读 §1、任务书和远端状态，修改、审查或发布前读取适用细则。最新用户授权、实际平台保护及安全门禁优先。根规则目标 ≤100 行、≤8 KiB；事实、流程、当前任务分别进入 FACTS、专项文档和唯一任务书。

## 1. 总则与授权

[授权与跨仓继承细则](docs/Agent规则/01-总则与授权.md)

### 1.1 统一规则来源与继承
- 六仓既有 PR 实质收口优先于新增 P0，新增业务优先于非阻断架构、规则和目录治理；实际 OPEN PR 合计 ≤5（含 Draft 和预留），ChatGPT 直接授权 PR 例外按 Workspace §4.1，其他 Agent 不得借用。
- 活跃会话恢复、每 60 分钟及关键动作前按 Workspace 规定刷新远端规则、HEAD、Owner、门禁。Lead 每三分钟实质汇报，Subagent 有安全独立任务即续派；等待 CI/Kody 不等于全局停工。

### 1.2 游戏优先与规则审查边界
- P0 游戏业务优先于非阻断架构迁移；规则/审查与测试不得代替真实游戏进展。

### 1.3 授权、预算与运行状态
- 用户暂停、权限、安全、预算及资源硬门禁优先；全天执行，无峰谷或固定余额停工。周期预算 80% 预警、100% 或将超额停新增收费，禁止换账号/Provider、擅自充值或绕过限制。
- Coreutils 优先（全局长期强制）：能以标准 Shell、Coreutils、find/grep/sed/awk/jq 可靠完成的不使用 Node.js；仅真实 JS 运行时/生态或可靠性、兼容性必要时例外。PATH 内直接调用命令名，Windows 使用 pwsh，不用 powershell.exe 或绝对可执行路径，除非 PATH 解析或版本冲突。
- 本机项目数据上限 80 GiB，遵循统一回收及资源锁；禁止删除唯一成果、凭据、有效回滚点或他人 WIP。fetch 不等于工作树已同步；仅干净主工作树可安全快进。

### 1.4 常驻任务书与 Goal
- AD MOD 不再创建 R 编号或分轮任务书；保留历史编号，活跃 Goal 不重复 /goal 或重置计时。以唯一常驻任务书管理任务，按事实证据验收。

## 2. 统一核心与玩法

[Web 游戏与技术细则](docs/Agent规则/02-Web技术与玩法.md)
### 2.1 Web 技术与游戏约束
- 上游冻结于 2026-07-17 的 5409e320；未经授权不整体升级。使用现有 JS/Node 与 Playwright 手机 Chromium 真实新档，证据绑定源码、部署、运行 ID。
- 跨平台唯一游戏核心、Web GUI、中文教程和策略保持一致；真实合法新档 ≤180 分钟，禁止伪造资源、进度、解锁、挑战、成就、存档和终局。五阶段 0–30、30–75、75–130、130–165、165–180 分钟，首 Reality 早于 70 分钟触发 PACING FAIL 审查，不按时钟强制解锁。节奏明显失败保存证据、停止无效长跑并修复。
- 调度器独占自动购买器与全局控制；开启托管时玩家修改下一有效 tick 按合法状态重算恢复；间隔 1–60 秒默认 10 秒，独立总开关关闭即停止且不擅自重开。不越级、误重置、重复调度或伪结算。
- STD/IAP 商店及商店/广告倍率退役（乘法 ×1、加法 0），保护历史购买字段；原版→MOD→原版真实往返，Android/Web 跨平台不推定可直接互读。GAMEPLAY LEGALITY、PACING、ENDGAME、POST-ENDGAME STABILITY、SAVE COMPATIBILITY 五项独立验收。
- oreki.net 由验证后的 Web 源码部署，Pages 不直接开发业务；详见 [DELIVERY_RULES](docs/DELIVERY_RULES.md)、[FACTS](docs/FACTS.md)。
### 2.2 商店退役与存档互通
- 保留原版存档结构和旧购买记录；商店 UI、支付请求及旧购买增益复活为回归，定向验证。

## 3. 多平台架构与兼容

- 以现有 JavaScript 游戏核心为迁移基线，逐模块迁至共享 Rust 核心；浏览器通过 WASM 调用，Tauri 2 客户端复用同一核心和 Web GUI。每个模块经等价验证后原子切换并清理被替代的生产实现；旧代码只作临时对照和可控回滚。浏览器保留静态部署，优先 Web、Android、Windows。
- Android 不再维护独立游戏引擎，取消独立业务 Kotlin 化、DEX 迁移和反编译源码化目标；保留旧 APK，保护原包名、签名、用户数据及覆盖安装能力，逐项实际验证旧存档迁移和生命周期。
- 正式 Android 包名 `net.oreki.antimatterdimensions`，Debug 后缀 `.debug`；保留 V3.0、V3.2、V4 签名目标、minSdk 32 和 arm64-v8a/x86_64 支持要求，真实覆盖安装及签名谱系以验证结果为准。
- Web、Android、Windows 分别运行验收，公共代码或某个平台的结果不能代替其他平台的验证。历史 Android 规则中与本节冲突的独立引擎要求不再适用。

## 4. 质量、审查与合并

[GitHub 质量与合并细则](docs/Agent规则/04-质量审查与合并.md)
### 4.1 GitHub 审查与质量门禁
- Kody 仅 Balanced；全项目付费在途 ≤3，Android/Web 共享每日 100 次主动审查、80 次预警，Wiki 独立；核实真实授权/Provider/预算，按 HEAD/配置去重。官方 skipped 不计额度、不等于 PASS。
- Kodus CLI 仅执行已确认不会额外收费的操作；费用不确定时先核实，不触发新审查。
- 必须满足实际 Required Checks、线程解决、审批、Ruleset、Owner 和安全门禁；不强推、不绕过平台保护。
- 已有 PR 优先实质收口；规则 PR 逐条继承、合并回读；具备审查条件及时 Ready，不长期 Draft 或重复触发付费。

#### 4.1.1 仅规则变更时的 Kody skipped 例外
- 纯 AGENTS.md 且 Kody 官方确认规则文件 skipped 按现行例外；其他文件不适用，强制门禁照常满足。

## 5. 工作方式与环境

[执行与环境细则](docs/Agent规则/05-工作方式与环境.md)
- 关键命令完整 stdout/stderr、退出码、HEAD 与日志落盘；失败先定位根因，最小验证，不重复无新假设的长跑、空轮询、无效审计。按 Owner 隔离工作树、AVD、签名及发布，保护未提交成果。
- 中文文档、Commit、汇报优先；禁止把内部审计、历史记录和任务流水账混入读者正文。新增长期约束先改旧条款；能在 CI 强制的规则尽量使用现有门禁。

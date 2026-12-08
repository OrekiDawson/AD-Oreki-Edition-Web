# Android 任务索引

本目录记录 **Android 端各轮任务**的生命周期与结论。任务编号格式 `R<轮次>`，如 `R82`。

## 状态说明

| 状态 | 含义 |
| --- | --- |
| 进行中 | 本轮正在执行 |
| 已完成 | 已交付并通过验收（或已如实标注未覆盖项） |
| 已作废 | 前提被推翻或结论错误，不得再引用 |

单 Agent 模式下不再有「领取 / 分派 / 队列」概念，任务由当前会话直接执行。

## 当前与近期任务

| 编号 | 标题 | 状态 | 文件 |
| --- | --- | --- | --- |
| R125 | 系统故障恢复、全仓集中迁移、中文重命名与双端开发恢复 | 进行中（Git 现场已保全，直属仓库迁移与工作树修复已实测；Android/Web 开发恢复与 GitHub 门禁收口进行中） | [R125-系统故障恢复与全仓集中迁移-完整Goal.md](R125/R125-系统故障恢复与全仓集中迁移-完整Goal.md) |
| R124 | Android/Web 真实进度修复、五阶段体验收敛与工程交付 | 进行中（Android #245 已合并并通过 C11/C12/首次永恒定向实测；Web PACING、终局与存档矩阵未完成） | [R124-双端真实进度与五阶段体验收敛-任务书.md](R124-双端真实进度与五阶段体验收敛-任务书.md) |
| R105-02 | Web 现实后增长与天神终局链路 | 进行中 | [R105-02.md](R105-02.md) |
| R105-03 | Android 现实/天神/莱特拉/佩勒终局自动化 | 进行中（EP 候选+组合跑次就绪；首次现实未达） | [R105-03.md](R105-03.md) |
| R105-04 | 双端验收、CI/CD、Pages 与四渠道 | 进行中（发布未达门禁） | [R105-04.md](R105-04.md) |
| R105-01 | Android 第二永恒与 Break/ID1 增长链路 | 已完成（第二永恒 1307.2 s 真实达成；现实/天神转 R105-03） | [R105-01.md](R105-01.md) |
| R95 | Linux 主开发环境纳入双端长期开发规范 | 已完成（规则、事实与三仓 README 已更新；未构建、未部署、未推送） | [R95-Linux平台.md](R95-Linux平台.md) |
| R84 | 3.21 原版基线更新与长期基线管理机制 | 部分完成（基线+工具+配置化已完成；3.21 MOD 迁移未完成，见任务单） | [R84-基线3.21.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R84-基线3.21.md) |
| R84 | 四仓库 README 长期质量规则建立与全面重写 | 已完成（规则 + 四份 README + 验收；未 push / 未部署 / 未构建） | [R84-说明文档规则.md](R84-说明文档规则.md) |
| R83 | IU15 守卫业务 Kotlin 迁移与冲刺状态机 | 已完成（设备运行验收未覆盖，见任务单） | [R83-IU15-终局入口.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R83-IU15-终局入口.md) |
| R82 | 首次永恒前 ID1 成长链与调度修复 | **已完成** | [R82-ID1-成长.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R82-ID1-成长.md) |
| R81 | 升级 3.20 基线并补齐永恒商店代购 | **已完成** | [R81-3.20-交付.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R81-3.20-交付.md) |
| R80 | 3.20 基线升级 | 已完成 | [R80-3.20-交付.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R80-3.20-交付.md) |
| R79 | 3.20 兼容层重建 | 已完成 | [R79-3.20-升级.md](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/main/tasks/R79-3.20-升级.md) |

## 历史任务（R50 及以前）

R50 及更早的任务单仍在 `任务/` 下按原文件名保留，**作为历史记录**，不再维护状态。
其中包含已废止的多 Agent 角色（`android-agent` / `web-agent` / `rea-agent` 等），
这些角色在当前单 Agent 模式下不存在，任务单里的「负责」字段只表示当时的执行者。

`R50-*.md` 中出现的「进行中 / 待领取」是当时的快照，**不代表当前状态**。
需要判断某个功能是否已实现，以当前代码与 `docs/FACTS.md` 为准。

## 维护约定

1. 每轮任务开单时在「当前与近期任务」加一行，完成后更新状态。
2. 状态必须与实际提交和验收证据一致，不得虚报。
3. 未覆盖的验收项在任务单里明确写「未验证」，不得写成已完成。
4. 历史任务单不追改；结论被推翻时在「已作废」登记原因。
5. `reports/` 存放实测证据，`docs/` 存放长期规则与事实，三者不互相复制。

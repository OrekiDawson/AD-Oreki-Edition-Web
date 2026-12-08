# R95 Linux 主开发环境纳入双端长期开发规范

- 任务编号：R95
- 开始：2026-11-08（Asia/Shanghai）
- 状态：**已完成（文档交付）**

## 目标

把 Linux 优先、Windows 兼容正式写入 Android、Web 和 frame-observer 的长期开发入口，记录当前 Linux 工具链真实状态，并保持 Android/Web 的既有 Kotlin-only、3.21 基线、离线构建和跨端等价规则不变。

## 核查结论

- Android、Web、frame-observer 的本地仓库均为 `main`，当前 HEAD 与 `origin/main` 一致；三者均存在任务开始前的未提交修改，已保留，未重置或清理。
- Pages 仓库 `OrekiDawson/OrekiDawson.github.io` 远端 `main` HEAD 为 `fca3628e…`；远端只有部署 README 和产物，没有 AGENTS/FACTS/RULES_INDEX/tasks，因此本轮没有需要同步的项目规则文件，也未修改、部署或推送 Pages。
- 当前系统实测为 KDE Plasma 6.6.6 桌面上的 Ubuntu 26.04.1 LTS，不把它误记为已核实的 Kubuntu 发行版。根分区为 `/dev/nvme0n1p6` ext4 515.5G；Windows NTFS 分区 `/dev/nvme0n1p3` 本轮未挂载。
- Linux 工具链、Android SDK、Emulator、KVM、Node/npm/pnpm/TypeScript、Rust、Python、Git/GitHub CLI、Edge、VS Code、RustDesk、Codex CLI、DeepSeek Harness 均已按命令实测并写入 `FACTS.md`。

## 修改清单

- `AGENTS.md` / `docs/AGENTS_GLOBAL.md`：增加 R95 规则入口。
- `RULES_INDEX.md`：登记 Linux 优先 / Windows 兼容规则路由。
- `docs/rules/CORE.md`、`docs/rules/TOOLCHAIN.md`：增加平台优先级、脚本兼容、ext4、挂载点、编码换行、权限/链接及工具链使用规则。
- `FACTS.md`：增加 R95 Linux 环境实测事实，包含版本、路径、SDK、Emulator/KVM 和辅助工具状态。
- Android README：增加 Linux 优先环境、系统 Gradle 与 Wrapper 区分、离线构建边界。
- Web README：增加 Linux 开发环境、Node/npm/pnpm/TypeScript 事实及 Windows 脚本兼容说明。
- frame-observer README：增加 Linux SDK 参数方式和跨平台路径边界。
- Pages：仅完成远端只读检查，无需规则同步。

## 未执行事项

- 未安装或升级工具链。
- 未修改游戏业务代码、Android Kotlin/Smali、Web 业务逻辑或构建脚本。
- 未构建 APK、运行模拟器、安装应用、上传产物或部署 Pages。
- 未提交或推送任何仓库；提交与 push 需在复核工作区已有修改、逐仓暂存本轮文件后另行执行。

## 后续建议

下一轮优先在 Linux 上对 Android 的 `verifyEnvironment --offline` 和 Web/frame-observer 的文档命令做定向可执行性核验，再决定是否需要单独修复脚本中的 Windows 绝对路径；不要把该核验与业务改动或正式 Release 构建混在一起。

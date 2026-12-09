---
title: "发布资格"
description: "解释 Android 版本身份、签名、安装升级、玩法门禁与渠道交付如何共同决定一个候选能否成为正式版本"
tags:
  - 发布
  - Android
  - 版本管理
aliases:
  - "/current/release-status"
---

两份 APK 可以有相同的文件名、相同的图标，甚至在游戏里显示同一个版本号，却完全不是同一份程序。对发布者而言，真正有意义的问题是：玩家下载的这一份文件，是否正是我们构建、签名、安装并测试过的那一份？

Android 的交付过程由此分成了几个彼此不能替代的环节。

统一客户端候选以仓库根目录的 `VERSION` 对照 Cargo 和 Tauri 配置。MOD 的 SemVer、Android `versionCode`、原版基线和存档版本各有用途。下文的版本值和 APK 哈希属于旧 Android 发行记录，统一候选的版本规则见[构建与交付](/developer/build/)。

## 版本号不是身份的全部

Android 用包名和签名识别应用，并根据版本码等条件判断升级关系。MOD 还需要区分自己的版本与原版游戏基线。

以源码配置 `release-gate-policy.json` 为例，2026 年 11 月 29 日核对的配置包含：

| 字段 | 值 | 用途 |
| --- | --- | --- |
| baselineVersion | 3.21.0 | 原版游戏基线 |
| package | `net.oreki.antimatterdimensions` | 应用标识 |
| versionCode | 30210003 | Android 升级顺序 |
| modVersion | 1.0.3 | MOD 版本 |
| modVersionState | development | 开发身份 |
| max_completion_seconds | 10800 | 新档真实通关目标上限 |

源码中的开发身份并不意味着 GitHub 上没有预发布；同样，版本号更大也不意味着它已经成为稳定版。稳定版资格来自真实验收，不是版本号自动授予的。

## 签名与升级

假设手头有两个 APK，内部代码差别不大，签名却分别来自两份不同证书。即使应用名称与包名相同，Android 也可能拒绝覆盖安装。这是在保护旧应用的数据和权限，防止另一份未经授权的程序取得它们。

因此，遇到升级失败时，不要急着卸载旧应用。先核对包名、证书指纹、版本码及签名方案。用实际产物执行 `apksigner verify --print-certs`，比查看构建配置里写着什么更能说明问题。

历史构建配置要求 `keys/oreki.jks` 和环境变量 `OREKI_KS_PASS`；隔离实验曾允许 `oreki.allowUnsignedReleaseExperiment=true`，但这种未签名产物不能进入发布渠道。具体配置应随候选源码核对，不要把历史构建方式当作永久不变的事实。参见 [APK 签名与升级兼容](/developer/build/apk-signing)。

## 从源码到玩家手机

一份可交付的 APK 需要回答四个不同的问题：

1. **构建出来的是什么？** 将源码 Commit、构建输入、工具链与 APK 的 SHA-256 绑定起来。输入没有变化时，重复构建不应制造更多难以区分的候选。
2. **它能在设备上工作吗？** 安装、覆盖升级、冷启动及前台 Activity 的正常运行，证明产物可以在相应设备环境工作。
3. **游戏真的能玩下去吗？** 需要观察阶段门禁、自动购买器、存档导入、GUI、真实挑战和终局；进入游戏主界面并不等于完成游戏。
4. **玩家得到的还是同一份吗？** GitHub Releases、OneDrive、Google Drive、小米云盘和本地 SSH/SFTP 使用同一 APK、SHA-256 和适用的 `.idsig` 签名文件。

想象一个特别令人头疼的故障：测试人员说存档可以读取，玩家下载后却回到了新档。如果两份 APK 的哈希不同，甚至还不必讨论存档解析算法，首先得弄清到底测试了哪个文件。这也是为什么发布链要从第一步就记住产物身份。

<span id="现在可以下载哪些版本"></span>

## 旧版发行记录

表中保留 2026 年 11 月 29 日核对的正式版与预发布记录。最新可下载版本见 [Android Releases](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/releases)。

| 项目 | [正式 Release](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/releases/tag/android-update-3.21.0-a12b5cd6) | [MOD 1.0.3 预发布](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/releases/tag/android-prerelease-3.21.0-32e5553f) |
| --- | --- | --- |
| 游戏版本 | 3.21.0 | 3.21.0 |
| 发布标识 | a12b5cd6 | 32e5553f |
| 用途 | 日常游玩 | 测试与反馈 |
| 本轮节奏 | 不以旧版代替新候选验收 | PACING FAIL |

正式版 APK 的 SHA-256：

`a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87`

预发布 APK 的 SHA-256：

`32e5553f0562a8d4c9d6bdea3ead3fa1384faf2c9643bf452a1cdd8a9c579a91`

后者大小为 81,771,919 字节，源码 Commit 为 `bf53e4bcfd2431d7a3b894fcef19251fb900b6db`。发布说明记载受保护的完整 Release 构建、独立验签、API 37 覆盖安装及旧档保留，签名沿用历史证书的 V3.0。

不过，本 APK 的 EC8 完整结算及后续挑战、终局、终局后稳定性、原版存档往返还没有完整验收。后来开发版虽然完成了继承档 EC1–EC12 各五次结算和首次现实重置，但它不是这个 APK，也不能提供新档的完整耗时。

## 发布故障排查

先保留实际 APK 和存档，不要急着重打包。确认文件哈希与版本身份，验签，再复现安装和启动。若程序能正常运行却无法推进游戏，则去检查重置、阶段判据和调度器；若只有某个下载渠道出现故障，则优先对照渠道文件，而不是修改游戏代码。

完整节奏与双端运行结论见[双端项目状态](/developer/current/project-status)，玩家安装步骤见 [Android 下载与升级](/player/download-and-version/android)。

## 源码与参考资料

- Android 仓库 Commit `b0a8bcee487e78bbd59847feefafc75edfd40c5f`，路径 `scripts/release-gate-policy.json`。
- 历史构建配置与预算脚本：Android 仓库 Commit `b0e0881b5eadabf40e2eb35ef8547e5aa56d40ae`，路径 `app/build.gradle.kts`、`scripts/release_budget.py`。
- [AGP 构建管线](/developer/build/agp) · [CI/CD 与受保护门禁](/developer/build/ci-cd) · [从脚本补丁到 AGP](/developer/build/build-mod-retirement) · [存档兼容排查](/developer/troubleshooting/save-compatibility)。

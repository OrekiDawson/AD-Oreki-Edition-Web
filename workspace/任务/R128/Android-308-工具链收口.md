# Android #308 工具链收口

> 状态：已完成并合并。PR #308 对应工具链接口已进入 Android main；
> 后续工具链工作分别转入 #309/#310 或当前主线，不再重复执行本文件。

## Owner

`android_308_toolchain`，继承 R128。

## 目标

推进 Android PR #308：官方 Android 工具链、Gradle 裸命令、AGP/R8 与旧链退役。只处理该 PR 的直接阻断，不接管教程 PR #306、全 APK 源码恢复或生产发布。

## 工作边界

- 优先复用 `工作树/agents/r127-build-toolchain`，分支 `ci/modern-android-toolchain-20261124`。
- 该工作树不存在时，先核对远端分支和开放 PR，再按工作树规范创建并登记；不得创建重复分支或 worktree。
- 不修改教程工作树、源码恢复工作树、签名工作树。
- 不触发正式 Release、生产签名、四渠道发布或线上部署。
- 重型 Gradle/R8/JADX/浏览器任务统一经 `/usr/local/bin/ad-oreki-heavy`，禁止与 AVD 或其他重型任务并发。

## 执行

1. 读取 Workspace/Android 最新 `AGENTS.md`、R128 任务书、PR #308 最新 HEAD、Diff、CI、Review Threads。
2. 先复现真实阻断；修复最小根因，不重复无关全量构建。
3. 可安全闭环时提交中文 Commit 并 Push 到现有 PR 分支；不手动触发 Kody，不合并。
4. 无法安全继续时记录准确 HEAD、失败命令、退出码、已排除原因和下一动作。

## 结果

写入 `reports/R128/agents/android-308-toolchain.md`，必须分列：

- 实际修改和 Commit/PR HEAD；
- 构建/测试命令、PASS/FAIL/BLOCKED/NOT RUN；
- CI/Review Threads 状态；
- 未提交或不可安全清理的资源；
- 下一最小动作。

---
title: "构建与交付"
description: "理解共享核心、平台安装、统一版本与旧 APK 构建维护"
tags:
  - 构建
  - 导航
aliases:
  - "/build"
---

一次候选构建应当能回答两件事：哪些资源来自这次提交，哪个设备实际运行了这些字节。Web、Android、桌面和 Wiki 按各自依赖验证。游戏的共享核心变化需要复核受影响的平台，Wiki 内容改动只需要站点自己的构建与浏览器检查。

## 统一候选的版本和产物

候选仓根目录的 `VERSION` 记录 MOD 的 SemVer，版本检查脚本核对 Rust 清单、锁文件与 Tauri 配置。`MAJOR.MINOR.PATCH` 描述不兼容改动、兼容新增能力与兼容修复。预发布可使用 `-alpha.N`、`-beta.N` 或 `-rc.N`。原版基线、存档格式与 Android 单调递增的 `versionCode` 独立管理。早期候选的版本值并未替代已发行的版本标签。

Web 可由 GitHub Pages 提供静态文件。Tauri 候选把 Web 界面和共享核心编入平台产物，安装、启动、升级与存档分别验证。稳定版还要有[真实新档与游戏验收](/developer/current/project-status)的证据。Wiki 继续使用 Quartz 和独立的 Pages 部署。

<span id="先判断你卡在哪一步"></span>

## 旧 APK 维护

### 输入与编译

先读 [AGP 构建管线](/developer/build/agp)，再结合 [Android 架构](/developer/architecture/android)确认官方 DEX、资源、新增 Kotlin 和构建逻辑分别从哪里进入。需要修改混淆代码边界时，先看 [DEX 与 ABI 语义恢复](/developer/reverse-engineering/dex-abi)，不要把反编译结果直接当成可编译源码。

### 优化与产物

[R8 分层策略](/developer/build/r8)解释 Release 优化为何有边界；[build_mod.py 退役](/developer/build/build-mod-retirement)说明旧补丁链怎样让位给标准 AGP 工程。这里关注的是输入和设计取舍，而不是某次构建的 PASS/FAIL 清单。

[构建可追溯性](/developer/build/artifact-provenance)解释如何用输入指纹、私有资源摘要和 APK provenance 把交付产物绑定回确定的源码；当“同一提交”生成的文件不一致时，从这里开始排查。

### 安装与升级

[APK 签名与升级兼容](/developer/build/apk-signing)回答“为什么同一个包名仍然不能覆盖安装”：证书、`versionCode`、签名方案和 Android 版本共同决定升级是否成立。涉及泛型字段恢复时，再看 [Signature 回填与 Gson 存档](/developer/build/signature-backfill)。

### CI、交付与回滚

[CI/CD 与受保护门禁](/developer/build/ci-cd)解释工作流、Required Checks 和交付渠道各自负责什么；[发布状态](/developer/current/release-status)用于核对当前候选产物及其证据。发布之后的双端判断进入[当前资料导航](/developer/current/)，不要把旧运行记录当作现状。

<span id="一条可复用的构建路线"></span>

### 旧版构建路线

```text
确认版本与输入 → 组合源码/DEX/资源 → 编译与打包 → 签名与升级检查 → 行为验证 → 受保护交付
```

每一步都有不同的成功含义：能生成文件不代表能安装，能安装不代表游戏行为正确，行为正确也不代表满足发布渠道和回滚要求。遇到问题时，沿[故障排查](/developer/troubleshooting/)回到具体输入或边界。

## 相关入口

- [架构与运行时](/developer/architecture/)：确认构建输入从哪里来。
- [源码索引](/developer/references/source-index)：查固定源码入口和版本边界。
- [证据库](/developer/evidence/)：区分实现、产物、行为和历史证据。
- [发布状态](/developer/current/release-status)：查可交付候选，不替代发布机制说明。

历史构建事件保留在源码仓库或内部证据目录，[AI Summary](/developer/ai-summaries/) 仅作为已审核正文的附属速览；两者都不替代本页列出的操作指南和原理文章。

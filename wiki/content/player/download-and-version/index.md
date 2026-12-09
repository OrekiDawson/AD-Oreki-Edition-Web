---
title: "下载与版本"
description: "从 Android Release 和 Web 入口进入 MOD，并在更新前保护存档"
tags:
  - 玩家
  - 下载
  - 版本
aliases:
  - "/download-and-version"
---

下载前先决定平台，再确认来源和版本状态。一个能安装的 APK 不一定是当前稳定版本；一个能打开的网页也不一定来自最新部署。先找到正确入口，再处理平台各自的安装、缓存和升级问题，通常比事后抢救存档省事。

## 选择平台

- [Android：Release、安装与升级](/player/download-and-version/android)
- [Web：入口、缓存与版本识别](/player/download-and-version/web)

无论选择哪一端，更新前都先[导出并备份存档](/player/gameplay/saves)。不要在唯一主档上直接试用预发布版，也不要把转发的安装包或旧网页缓存当作官方当前版本。

## 提交问题时写清楚版本

统一版本体系采用 SemVer，计划由同一个版本源生成各平台的版本标识。候选版可以带 `alpha`、`beta` 或 `rc` 后缀。已发布的旧 Android 安装包保留原有版本记录，升级仍以正式包名、签名谱系和 Android 的 `versionCode` 为准。版本号不会自动保证覆盖安装或存档互读。实施与验证边界见[构建与交付](/developer/build/)。

至少记录平台、Android Release 标签或 Web 页面版本信息、存档是新建还是导入，以及能稳定复现的操作顺序。不要用“昨天下载的”代替版本号，也不要把另一个平台的表现当作当前平台证据。

继续阅读：[玩家常见问题](/player/faq/) · [原版与 MOD 的区别](/player/gameplay/original-vs-mod) · [存档安全](/player/gameplay/saves)

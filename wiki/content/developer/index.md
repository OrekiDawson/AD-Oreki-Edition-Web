---
title: "开发者专区"
description: "从 Web 游戏入口到共享核心、平台验收和旧 Android 维护的开发者路线"
aliases:
  - "/history"
  - "/developer/history"
  - "/developer/history/index"
tags:
  - 开发者
  - 导航
---

想读懂一次购买、复现一个存档故障，或者构建一个可安装的候选？先沿同一条游戏路径定位问题。Web 界面承载玩家输入，现有 JavaScript 执行尚未迁移的业务。候选构建通过 WASM 使用已迁移的 Rust 模块，原生候选通过 Tauri 2 复用游戏界面与资源。

<span id="最小开发路径"></span>

## 第一次参与开发

从[第一次参与开发](/developer/first-contribution)开始。用本地 HTTP 服务打开 Web 游戏，沿 `index.html`、`src/main.js` 和 `src/game.js` 找到初始化，再观察一次可确认的状态更新。先在浏览器复现，可以避开混入平台安装、签名和真实用户存档的问题。涉及后台、休眠或升级时，再到相应客户端验证。

<span id="按主题进入"></span><span id="面向玩家的内容在哪里"></span><span id="两套代码在哪里"></span><span id="完成判据"></span><span id="附属资料与历史证据"></span>

## 按问题查找

| 想解决的问题 | 阅读入口 |
| --- | --- |
| 共享核心如何接入，各平台做到哪一步 | [项目概览](/developer/project-overview) · [架构与机制](/developer/architecture/) |
| 一帧如何计算资源，自动购买器何时被调度 | [Web 架构](/developer/architecture/web) · [自动化](/player/gameplay/automation) |
| 如何判断新档节奏、终局和存档是否通过 | [长跑与验收](/developer/current/project-status) · [存档兼容](/developer/troubleshooting/save-compatibility) |
| 如何构建、辨认并验证一个可发布的产物 | [构建与交付](/developer/build/) · [发布资格](/developer/current/release-status) |
| 如何维护旧 Android APK、定位反射和 ABI 故障 | [旧 Android 架构](/developer/architecture/android) · [源码与逆向](/developer/reverse-engineering/) |
| 如何找到当前调用入口或历史源码 | [源码索引](/developer/references/source-index) · [运行证据](/developer/evidence/) |

若一条回归只在 Android 休眠后出现，先检查 WebView 有没有恢复、存档是否加载、离线结算有没有执行。若两个平台在同一阶段都出现同样的错误购买，回到共享的游戏入口核对条件和扣费。这样可以缩小验证范围，又能保留平台差异的证据。

[玩家专区](/player/)解释解锁、机制和游戏内操作。[已审核 AI 摘要](/developer/ai-summaries/)可用于查阅附属资料。

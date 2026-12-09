---
title: "MOD 项目地图"
description: "共享 Rust 核心、Web 界面、Tauri 客户端与旧 Android 资料的项目地图"
tags:
  - 开发入门
  - Android
  - Web
  - 架构
aliases:
  - "/getting-started/project-overview"
---

浏览器和原生客户端可以展示同一场游戏，却有不同的退出、休眠和存储方式。共享核心解决的是前一部分：同样的资源、阶段和玩家设置，应该得到相同的购买资格、重置结果和存档数据。平台适配层负责回答后一部分：应用什么时候离开前台，存在哪里，以及用户怎样升级。

## 从入口跟到游戏规则

| 层次 | 从哪里读 | 职责 |
| --- | --- | --- |
| Web 界面 | `index.html`、`src/main.js`、`src/components/` | 显示游戏状态，接收点击与触控，加载游戏入口 |
| 现有游戏逻辑 | `src/game.js`、`src/core/` | 在 JavaScript 中执行尚未迁移的生产、购买、结算、存档和阶段判定 |
| 共享核心候选 | `crates/oreki-core/` | 在 Rust 中实现已迁移模块，向浏览器和打包客户端提供 WASM |
| 客户端候选 | `src-tauri/`、`scripts/prepare_tauri_assets.py` | 将 Web 界面与游戏资源打包进 Tauri 2，处理原生平台入口和生命周期 |

一个已经实现的迁移模块是**托管调度节拍**。调用方传入单调时间、启停状态和周期，Rust 实例判断本次是否到拍。购买什么仍由游戏策略决定，扣费和重置仍走正式游戏逻辑。这样可以先对照同一段输入在 JavaScript 与 WASM 中是否得到相同节拍，再逐个迁移其它有明确边界的规则。普通浏览器版可以独立运行，正式网页由静态文件提供。

## 开发到哪一步

- **已合并到 Web 主分支**：现有 JavaScript 游戏、自动化与存档路径继续工作。佩勒终局已恢复原版判据，并包含超大数值存档失败恢复。[Web PR #165](https://github.com/OrekiDawson/AD-Oreki-Edition-Web/pull/165)
- **候选已验证**：共享 WASM 托管节拍通过浏览器开局和输入序列对照。Tauri 的 Android 双 ABI Debug APK 在托管 API 37 模拟器通过新装、冷启动和回到前台。[Android 候选验收](https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/runs/48291610795)
- **开发及计划**：JavaScript 游戏业务逐模块迁往共享 Rust 核心。Web、Android 和 Windows 优先，后续再验证 Linux 与 macOS，预留 iOS 扩展。生产环境的 WASM 切换、正式 Android 覆盖升级和旧档迁移都需要各自验证。

## 代码和资料在哪里

[Web 仓库](https://github.com/OrekiDawson/AD-Oreki-Edition-Web)是统一项目的迁移基础。[Workspace](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace) 维护跨仓任务与验收口径。[旧 Android 仓库](https://github.com/OrekiDawson/AD-Oreki-Edition-Android)保留原先的 Kotlin 适配、APK 和兼容资料。构建旧包或排查旧存档时，从[旧 Android 架构](/developer/architecture/android)进入。中文百科仍由 [Wiki 仓库](https://github.com/OrekiDawson/AD-Oreki-Wiki)独立部署。

继续阅读：[架构与机制](/developer/architecture/) · [Web 游戏循环](/developer/architecture/web) · [长跑与验收](/developer/current/project-status) · [构建与交付](/developer/build/)

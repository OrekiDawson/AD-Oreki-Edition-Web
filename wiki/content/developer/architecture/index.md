---
title: "架构"
description: "从共享游戏核心、Web 界面与旧 Android 维护资料理解系统边界"
tags:
  - 架构
  - 导航
aliases:
  - "/architecture"
---

现在有两条阅读路线。新开发从 Web 游戏入口、共享 Rust 模块和各平台宿主之间的边界读起。维护已发布的旧 Android APK 时，再沿 Kotlin、原版 DEX 和构建输入查找。

<span id="双端共通机制"></span><span id="web"></span>

## 统一核心与 Web 界面

[项目概览](/developer/project-overview)介绍各层的职责以及实际迁移进度。[Web 架构](/developer/architecture/web)从一帧游戏循环解释资源生产、界面和自动化之间的关系。浏览器独立运行，Tauri 2 候选将同一套界面和游戏资源打包给客户端。

| 想了解什么 | 阅读入口 |
| --- | --- |
| 如何比较同一规则在不同平台的结果 | [行为一致性](/developer/architecture/parity) · [长跑与验收](/developer/current/project-status) |
| 如何处理极大数值和存档进度 | [超大数值](/developer/architecture/numeric-model) · [存档进度比较](/developer/architecture/save-progress-comparator) |
| 倍率、派生状态与缓存如何组织 | [效果模型](/developer/architecture/effect-model) · [派生状态](/developer/architecture/derived-state-invalidation) |
| 如何选动作、恢复受管配置 | [智能自动购买器](/player/gameplay/automation) · [调度器状态机](/developer/architecture/scheduler-state-machine) |
| 如何显示资源变化和结算离线收益 | [Web 界面响应](/developer/architecture/web-ui-reactivity) · [Web 离线进度](/developer/architecture/web-offline-simulation) |
| 天神机制和教程如何落地 | [天神实现](/developer/architecture/celestial-implementation) · [教程内容管线](/developer/architecture/tutorial-content-pipeline) |

<span id="android"></span><span id="延伸阅读"></span>

## 旧 Android 维护参考

[旧 Android 架构](/developer/architecture/android)记录官方基线、GameApi 与 Kotlin 层如何协作。维护旧 APK 时，可对照 [Kotlin 混合运行时](/developer/architecture/kotlin-runtime)、[目录迁移](/developer/architecture/directory-migration)、[旧版阶段门禁](/developer/architecture/gui-stage-gates)和[界面同步](/developer/architecture/android-gui-sync)定位历史实现。涉及字节码时，可查[源码与逆向](/developer/reverse-engineering/)。新客户端的编排与旧版保留项见[构建与交付](/developer/build/)。

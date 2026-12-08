---
title: "阶段解锁"
description: "区分页面可见、按钮可用与真实结算，排查阶段提前出现、按钮灰掉和重置后的变化"
tags:
  - 玩法
  - 阶段
aliases:
  - "/gameplay/stage-gates"
  - "/gameplay/stage-gate-troubleshooting"
  - "/player/faq/progression"
  - "/faq/progression"
---

《反物质维度》的界面会随着进度展开，但“看见一个页面”并不等于“已经完成了这个阶段”。导览入口、可操作按钮和实际结算各有一把锁：页面可能提前出现，按钮可能仍在等待条件，而真正的重置才会把进度写入后续层级。

## 先确认自己到了哪一层

按成长顺序理解阶段时，可以阅读[阶段进度：从新档到天神](/player/gameplay/stage-progression)。判断当前阶段时，优先观察已经完成的重置、实际获得的长期资源和按钮给出的条件，不要因为一个新标签页出现，就跳过它前面的机制。

如果你还不熟悉新档的基本节奏，可先看[新手入门](/player/getting-started/)。阶段解锁和自动化相互影响时，再结合[自动购买器](/player/gameplay/automation)与[存档安全](/player/gameplay/saves)判断问题是在进度、资源还是存档状态。

第一次游玩不必提前记住所有后期机制；先从[开始游玩](/player/getting-started/)理解购买、提升、星系及重置。第一次大坍缩只进入[无限](/player/gameplay/infinity)，还要发展无限升级和无限维度才能走向[永恒](/player/gameplay/eternity)。

## 页面显示与进度

如果第一次大坍缩后就看到了明显属于永恒、现实或天神的页面，先不要把它当成解锁证明。测试版本或 MOD 可能把导航入口提前渲染出来；真正的阶段仍应由对应重置的完成结果和保留资源确认。

可以这样核对：

1. 记下平台、版本和 MOD 版本，截图保存页面与当前资源。
2. 查看存档里实际完成过的重置，不要只看当前侧栏。
3. 检查第一次大坍缩后是否只有无限点数，还是已经出现了永恒或现实重置留下的长期资源。
4. 重新打开对应按钮，阅读它当前列出的条件；不要根据页面标题猜条件。

## 按钮看得到，却按不了

按钮不可用通常意味着条件未满足，而不是页面损坏。常见情况包括：打破无限仍缺少准备升级，永恒挑战缺少指定的时间研究或资源，现实研究缺少时间膨胀路径、EP 或成就，天神挑战则有自己的现实条件。

永恒挑战还需同时满足[时间研究](/player/gameplay/time-studies)路径与入场条件，具体结算见[挑战](/player/gameplay/challenges)。

逐项检查按钮旁的提示，把“缺什么”与“页面为什么存在”分开记录。自动购买器只会按调度规则购买或重置，不能越过阶段门禁；它出现 no-op 也可能只是当前没有合法动作，不等于阶段已经解锁。

## 重置后页面变少了

永恒或现实会清掉较低层资源、研究或临时能力，因此重置后出现较少页面可能是设计的一部分。先确认重置类型，再检查相应的 EP、现实机器、符文或其他长期保留项是否存在；不要只用“刚才看见过什么”判断存档是否回退。

需要警惕的是另一种情况：已经完成的高层重置被重新当成从未完成，长期资源也消失，或者满足条件后按钮始终不响应。这时先停止继续重置，备份存档，再按[存档安全](/player/gameplay/saves)的步骤保留现场。

## 什么时候应当报告问题

只有在排除版本差异、未满足前置和正常重置行为后，才适合报告疑似阶段门禁问题。报告应包含：

- 平台、游戏版本和 MOD 版本；
- 最近一次重置类型及其前后的关键资源；
- 页面何时出现、按钮显示了什么、点击后发生了什么；
- 是否使用自动购买器、导入过存档或切换过设备；
- 可复现的操作顺序和不含敏感信息的截图。

不要直接编辑存档里的解锁标志，也不要为了验证入口而反复执行高层重置。这样可能把真正的条件问题变成存档损坏。仍无法判断时，可先查[常见问题](/player/faq/)和[挑战](/player/gameplay/challenges)，再对照[原版与 MOD 的差异](/player/gameplay/original-vs-mod)确认自己看的是否是同一套规则。

开发者若需要追查界面为何提前显示，可阅读 [GUI 阶段门禁](/developer/architecture/gui-stage-gates)；玩家判断仍应以当前可观察到的行为为主，不必把内部实现当成解锁条件。

## 相关条目

[阶段进度](/player/gameplay/stage-progression) · [自动购买器](/player/gameplay/automation) · [存档安全](/player/gameplay/saves) · [玩家常见问题](/player/faq/)

原版阶段条件可参阅 [Antimatter Dimensions Wiki（修订 3325）](https://antimatterdimensions.wiki.gg/index.php?title=Antimatter_Dimensions&oldid=3325)；具体门槛以当前版本为准。

阶段关系的原版固定修订：[Infinity](https://antimatterdimensions.wiki.gg/wiki/Infinity?oldid=3113)、[Eternity](https://antimatterdimensions.wiki.gg/wiki/Eternity?oldid=3118)、[Reality](https://antimatterdimensions.wiki.gg/wiki/Reality?oldid=3235)。

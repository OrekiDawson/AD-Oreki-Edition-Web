---
title: "现实"
description: "现实研究、重置范围、现实机器、符文与现实更新。"
tags:
  - 玩法
  - 现实
  - 重置
aliases:
  - "/gameplay/reality"
---

<table class="infobox">
<caption>现实 · 原版机制速查</caption>
<tbody>
<tr><th scope="row">英文名称</th><td>Reality</td></tr>
<tr><th scope="row">重置层级</th><td>第三层</td></tr>
<tr><th scope="row">基础门槛</th><td>1e4000 EP，并满足现实研究前置</td></tr>
<tr><th scope="row">主要奖励</th><td>现实机器（RM）、符文、复兴点</td></tr>
<tr><th scope="row">后续内容</th><td><a class="internal" href="/player/gameplay/celestials">天神</a></td></tr>
</tbody>
</table>

如果你在现实更新发布前游玩《反物质维度》，永恒就是最后的主要重置层。2022 年 12 月 17 日，经历约四年半开发的现实更新与 Steam 版同步推出；Android 玩家则在 2024 年 4 月 1 日迎来这一层。

现实（Reality）改变了游戏的终点，也改变了玩家对“重新开始”的理解。以前的重置大多换取新的点数，现在则会得到现实机器、符文和复兴点，连游戏时间也将逐渐成为可以管理的资源。现实的核心不是把前几层再加一个倍率，而是让每次重置都同时决定长期配装、时间安排和自动化能力。

## 四千个零

原版前两个主要重置的门槛都约为 1.80e308；第三次却不再使用它。时间研究树最下方的现实研究要求本次现实达到 1e4000 EP、购买第八时间维度，并满足前十三行成就等前置。

花费时间之理解锁入口之后，玩家便可执行现实。永恒及以下的大部分资源、时间研究、永恒挑战完成次数乃至前十三行成就都将重置；通用统计与最佳挑战用时通常保留。真正需要在按钮前确认的，不是“能不能继续变强”，而是哪些长期资源已经值得换取这次重置，以及下一轮是否能更快恢复被清掉的研究与挑战进度。

## 一枚不会忘记的符文

第一次现实没有普通的随机符文选择。原版给予固定 20% 稀有度、只带反物质维度威力效果的威力符文，以及一枚同伴符文（Companion Glyph）。

同伴符文记下第一次现实的永恒点数。后来获取的装备或许强大得多，这枚最初的纪念品却记录着一个不会再次发生的时刻。连“皇家同花顺”成就（148）的配装规则也将它与基础符文区别对待：该成就要求装备各一种基础符文，同伴符文不计入种类数。换句话说，它不是一件可以随意替换的普通掉落，而是第一次现实留下的永久纪念。

此后的新现实可以选择获得的符文，并累积现实机器和复兴点。「重新开始当前现实」是另一项操作，它不结算正常现实奖励，也不重新抽取已经确定的符文。

不妨在第一次现实前留意一下 EP 的数量级。它很快会变成一个旧数字，但同伴符文仍会保存它的记忆。若有意收藏第一轮的纪念品，可以将同伴符文保存在保护槽中，避免被背包整理误删。

## 第一次现实要等多久

现实机器（RM）的基础收益由本次现实最高 EP 与即将获得的 EP 决定。令 $L=\log_{10}(EP)$，不计额外倍率和首次现实的特殊折减，原版低段公式为

$$RM=\left\lfloor\frac{27L}{4000}-26\right\rfloor.$$

当基础指数式收益达到 10 RM 后，采用

$$RM=\left\lfloor1000^{L/4000-1}\right\rfloor.$$

首次现实的规则尤其值得留意：原始 $L$ 最高只计到 8000，超过 6000 的部分按四分之一计算。因此原始指数为 8000 时，有效指数只有 6500；这不是一般现实的换算曲线。

| EP | 首次现实基础 RM |
| ---: | ---: |
| 1e4000 | 1 |
| 1e5000 | 7 |
| 1e6000 | 31 |
| 1e7000 | 48 |
| 1e8000 | 74 |
| 1e9000 | 74 |

![首次现实与后续现实的基础 RM 收益曲线，首次曲线在 1e8000 EP 后封顶](/static/首次现实收益曲线.svg)

*图：依据固定原版 machines.js 计算的理论曲线，不含额外 RM 倍率；纵轴为取整后的基础 RM，采用对数刻度。横轴是参与结算的 EP 十进制指数，而非时间。*

原版第一次现实即使远远超过 1e8000 EP，也不能靠继续堆基础 EP 无限制地提高 RM。这使「立刻开始下一轮」和「先把收益做高」成为真实的选择。上表不包含后来可能获得的额外 RM 倍率，具体定义见现实机器源码（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/machines.js）。

### 多等一千个零

从 1e6000 EP 涨到 1e7000 EP，反物质维度玩家习惯了这种看似普通的指数变化；实际上 EP 已经增加了 1000 个数量级。第一次现实的基础 RM 却只从 31 增到 48。再到 1e8000 时变成 74，之后即使 EP 又增加 1000 个数量级，这项基础奖励也不再增长。

因此，等待的价值不能只看 EP 增加了多少，还要看符文等级等其他收益，以及下一轮重新开始所需要的时间。首次 RM 封顶不等于所有现实奖励同时封顶。

## 符文、黑洞与自动机

符文把成长从单纯提高货币变成选择组合：不同等级、效果和稀有度会改变不同游戏机制。复兴点用于开放能够减少早期重复操作的能力。黑洞则周期性加速游戏时间，自动机允许通过脚本编排操作。

### 四个属性，不是一条战力

一枚符文由类型、等级、稀有度、效果共同决定。类型限制可能出现的效果；等级受本轮资源影响；稀有度是影响效果强度的品质百分比；具体效果决定它究竟强化哪条生产链。等级和稀有度高，不意味着它必然适合当前目标。

| 当前目标 | 选符文时优先检查 |
| --- | --- |
| 缩短下一轮早期恢复 | 是否强化正在拖慢恢复的维度或相关资源 |
| 提高现实奖励 | 是否增加当前现实的瓶颈资源，或直接强化 RM 收益 |
| 满足特殊挑战 | 效果是否被挑战限制，装备是否妨碍入场条件 |

原版桌面界面可双击或拖动符文到空槽，立即生效；将符文替换到已经占用的槽会重新开始当前现实，不能当成没有代价的临时换装。整理背包前应确认想保留的符文放入保护槽；尚未解锁献祭时，删除符文不会产生献祭收益。实际 Android 操作方式以对应版本界面为准。

原版游戏内帮助还提醒了一条很容易被装备游戏的经验误导的规则：相同符文效果通常按其显示的加法或乘法方式叠加。例如假设两个同类乘数分别为 ×2 和 ×3，按普通乘法叠加得到 ×6，而不是把两个乘数相加得到 ×5；具体特殊效果仍以实际说明为准。与其单独看一枚符文的稀有度，不如观察装备后整个效果列表发生了怎样的变化。

### 先买便利还是先买倍率

原版每次正常现实获得一个复兴点，复兴研究每项花费一个点，须与已购买的节点相邻；现实机器则用于现实升级和黑洞。不要把两种货币混成一个预算。优先减少每轮重新操作的时间，或增加当前瓶颈的生产能力，取决于这轮现实的目标。具体效果见[原版复兴](/player/original/ow-perks)和[原版现实升级](/player/original/ow-reality-upgrades)。

这些内容会在第一次现实结算后逐步开放，随后甚至出现能储存和释放时间的天神。现实机器负责把重置转成长期购买力，符文负责组合效果，黑洞和天神则把“等待多久、何时释放”本身变成资源管理问题；它们并不是三个互不相干的奖励栏。

Infinity Points、Eternity Points，下一层却不叫 Reality Points，而叫 Reality Machines。原版社区 Wiki 还记录过一个可能的命名线索：官方 Discord 在 2017 年 12 月已有 Reality Dimension 身份组，早于更新内容公布。两者之间的实际因果关系尚无确定依据。

接下来见[天神](/player/gameplay/celestials)。首次现实的前置详见[时间研究](/player/gameplay/time-studies)，本 MOD 的条件变动见[原版与 MOD](/player/gameplay/original-vs-mod)。

<nav class="navbox" aria-label="成长阶段">
<p class="navbox-title">成长阶段</p>
<p><a class="internal" href="/player/gameplay/stage-progression">成长路线</a> · <a class="internal" href="/player/gameplay/infinity">无限</a> · <a class="internal" href="/player/gameplay/eternity">永恒</a> · <strong aria-current="page">现实</strong> · <a class="internal" href="/player/gameplay/celestials">天神</a></p>
</nav>

## 资料来源
- [Reality](https://antimatterdimensions.wiki.gg/index.php?title=Reality&oldid=3235)、现实机器换算（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/machines.js）。
- [Time Studies](https://antimatterdimensions.wiki.gg/index.php?title=Time_Studies&oldid=3343)、[原版现实升级](/player/original/ow-reality-upgrades)、[原版黑洞](/player/original/ow-black-hole)。
- 原版符文、复兴及自动机说明（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/secret-formula/h2p.js）。
- [原版成就表](https://antimatterdimensions.wiki.gg/index.php?title=Achievements&oldid=3363)：成就 148。

本文依据原版社区 Wiki 的资料独立编写，涉及其内容的改编按  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)  共享；原文贡献者见各固定修订的页面历史。

---
title: "无限"
description: "大坍缩、无限点数、打破无限、无限维度及复制器。"
tags:
  - 玩法
  - 无限
aliases:
  - "/gameplay/infinity"
---

<table class="infobox">
<caption>无限 · 原版机制速查</caption>
<tbody>
<tr><th scope="row">英文名称</th><td>Infinity</td></tr>
<tr><th scope="row">重置层级</th><td>第一层</td></tr>
<tr><th scope="row">基础门槛</th><td>约 1.80e308 反物质</td></tr>
<tr><th scope="row">主要资源</th><td>无限点数（IP）</td></tr>
<tr><th scope="row">首次奖励</th><td>1 IP、1 次无限</td></tr>
<tr><th scope="row">后续阶段</th><td><a class="internal" href="/player/gameplay/eternity">永恒</a></td></tr>
</tbody>
</table>

反物质一路涨到约 1.80e308，数字忽然不动了。是维度买少了，还是游戏卡住了？如果「大坍缩」已经亮起，答案是：你撞到了无限。再买维度也冲不过这道上限；点一下「大坍缩」，把这一轮的生产换成第一笔无限点数（IP）。

第一次无限开的是新账本，不是新上限。这篇的数值和路线以原版为基准；如果你在玩本 MOD，留意下面单独标出的自动购买器差异。

## 为什么偏偏是 308

JavaScript 普通双精度数值的最大有限值是 $(2-2^{-52})\times2^{1023}$，约为 1.7976931348623157e308。超过普通浮点数的表示范围，结果可能成为 Infinity。作为最初在浏览器运行的游戏，反物质维度把这个数做成了自己的玩法边界。

后来游戏用能够存储尾数与指数的大数表示来处理更大的数字。社区 Wiki 记录的相关库名叫 Break Infinity，恰好也是游戏里的「打破无限」。不过，获得这个升级不会改变计算机浮点数的极限，只是让游戏跨过自己设定的第一道门槛。

## 大坍缩换来什么

第一次大坍缩（Big Crunch）会清除反物质、反物质维度、计数频率、维度提升与星系。换来的是 1 无限点数（IP）、1 次无限，以及无限升级和普通挑战。

新的两种数字看起来很像，却各有用途。IP 可以花掉，累计无限次数则会参与长期升级的计算。成就与通用统计不会被大坍缩清除；解锁无限维度后，其购买记录通常保留，但由生产所得的数量仍会重置。于是第一次大坍缩之后，目标不再只是“再攒一次反物质”，而是判断哪些永久收益值得牺牲当前进度。

最初一次大坍缩只有 1 基础 IP。买齐原版十六项不可重复无限升级后，会开放每级将 IP 收益乘以 2 的重复升级。因此，原先艰难的一次无限，逐渐成为可以不断重复的循环。

## 从 1 IP 到打破无限

第一次大坍缩后，先看自己卡在哪里，而不是把刚赚到的 IP 全花掉：

1. **下一次大坍缩还很慢。** 先用无限升级缩短重跑时间，再去完成普通挑战。如果你想开大坍缩自动购买器，别只盯着 IP 余额：原版要等**累计 16 次无限**才开放普通挑战 12，打赢这关才解锁自动购买器。挑战入口没开时，先手动多跑几次大坍缩；已经看见入口，再去打挑战。其他购买器的条件见[挑战](/player/gameplay/challenges)。
2. **自动购买器已能用，打破无限却还是灰的。** 看的是大坍缩自动购买器的**间隔升级**，不是设定的触发条件，也不是你上次跑了多久。用 IP 把间隔升到 0.1 秒，才可以点击「打破无限」。原版必须先完成普通挑战 12；本 MOD 的 Web 实现可以在首次大坍缩后就运行这个自动购买器，但要升级间隔，仍要完成普通挑战 12。Android 不按 Web 的条件推断，直接看游戏里的挑战奖励和升级按钮。
3. **已打破无限，却总在 1.80e308 左右重来。** 打破无限移除的是普通流程的反物质上限，不会阻止自动购买器提前大坍缩。若想冲更高的 IP 或无限维度的反物质门槛，先留出一轮不急着重置的时间。原版可暂时关掉大坍缩自动购买器；本 MOD 中受调度器管理的设置可能被重新应用，先按[自动化](/player/gameplay/automation)检查接管状态。

打破无限前，多等一会儿并不能把同一轮的基础奖励从 1 IP 变成 2 IP；打破无限后，「见按钮就按」反而可能错过更高的结算。不过也不用每轮都等到停滞：如果眼下就差一点 IP 能买到关键升级，先结算也有价值。

无特殊修正时，IP 换算为

$$IP=\left\lfloor M\,10^{\log_{10}(AM_{max})/308-0.75}\right\rfloor.$$

$M$ 是 IP 倍率，$AM_{max}$ 是本次无限达到过的最高反物质。成就 103 与时间研究 111 可以缩小公式分母。无额外修正时，反物质每增加 308 个数量级，取整前的 IP 只提高十倍。指数已经大得惊人，新货币的增长却仍然需要认真经营。

与此同时，价格也在反击。无限后计数频率的成本可以沿 1e308、1e309、1e311、1e314……增长；不仅价格越来越大，连指数每次增加的幅度也越来越大。降低成本增长的打破无限升级由此变得格外重要。

## 第二条生产链

你已经熟悉了八级反物质维度。现在游戏再给你八级无限维度，以 IP 成批购买，每次十个。第一无限维度不生产反物质，而是生产无限之力；它通过基础倍率 $\max(1,Power^7)$ 强化反物质维度。这里的七次方很关键：无限之力从 10 增到 11 时，基础倍率从 $10^7$ 变成 $11^7$，并不是简单增加 10%。高阶维度带来的数量会沿着生产链继续放大，因此购买顺序和能否触发下一次重置，比单看当前按钮上的倍率更重要。

只要 10 点无限之力，便对应 $10^7$ 的基础倍率。这一层新的生产链，把原有八级生产系统的成长推向完全不同的规模：若第 2 至第 8 无限维度都已形成稳定供应，新增一个高阶维度会同时影响它以下的多级产出，而不只是给某一个按钮增加一项孤立加成。

| 维度 | 解锁反物质 | 首次购买 IP |
| ---: | ---: | ---: |
| 1 | 1e1100 | 1e8 |
| 2 | 1e1900 | 1e9 |
| 3 | 1e2400 | 1e10 |
| 4 | 1e10500 | 1e20 |
| 5 | 1e30000 | 1e140 |
| 6 | 1e45000 | 1e200 |
| 7 | 1e54000 | 1e250 |
| 8 | 1e60000 | 1e280 |

上表为原版的基础需求及成本；首次永恒前，第一无限维度还涉及 1e8 IP 的条件。

## 复制与挑战

[复制器](/player/original/ow-replicanti)提供了与八级维度不同的成长方式。它可以自行复制，为无限维度提供倍率；复制器星系又会增强计数频率。几种机制彼此关联，使早期单独追求反物质产量的玩法逐步变得丰富。

普通挑战提供自动购买器资格与升级，打破无限后的八个无限挑战又增加新的长期强化。例如 IC2 改变维度献祭并开放献祭自动购买器，IC5 强化星系且降低部分重置需求。详见[挑战](/player/gameplay/challenges)。

终于，当 IP 本身达到约 1.80e308，并满足第八无限维度等前置条件，第一次[永恒](/player/gameplay/eternity)便在眼前。你曾经用来衡量终点的那个数字再度出现了，只是这次单位变成了无限点数。

本 MOD 的实际数值和自动化差异见[原版与 MOD](/player/gameplay/original-vs-mod) 及[智能自动购买器](/player/gameplay/automation)。

<nav class="navbox" aria-label="成长阶段">
<p class="navbox-title">成长阶段</p>
<p><a class="internal" href="/player/gameplay/stage-progression">成长路线</a> · <strong aria-current="page">无限</strong> · <a class="internal" href="/player/gameplay/eternity">永恒</a> · <a class="internal" href="/player/gameplay/reality">现实</a> · <a class="internal" href="/player/gameplay/celestials">天神</a></p>
</nav>

## 资料来源
- [Infinity](https://antimatterdimensions.wiki.gg/index.php?title=Infinity&oldid=3113)、[Break Infinity](https://antimatterdimensions.wiki.gg/index.php?title=Break_Infinity&oldid=3349)。
- [Infinity Dimensions](https://antimatterdimensions.wiki.gg/index.php?title=Infinity_Dimensions&oldid=3344)、[Infinity Challenges](https://antimatterdimensions.wiki.gg/index.php?title=Infinity_Challenges&oldid=3359)。
- [Eternity](https://antimatterdimensions.wiki.gg/index.php?title=Eternity&oldid=3118)；大坍缩奖励及入口（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/big-crunch.js）、玩家重置条件（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/player.js）。
- 普通挑战 12 的开放与奖励：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca，src/core/normal-challenges.js 的 `isUnlocked` 与 src/core/secret-formula/challenges/normal-challenges.js 中的 `id: 12`。

本文依据原版社区 Wiki 的资料独立编写，涉及其内容的改编按  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)  共享；原文贡献者见各固定修订的页面历史。

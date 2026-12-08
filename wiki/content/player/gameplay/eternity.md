---
title: "永恒"
description: "永恒点数、时间维度、里程碑及研究与现实的关系。"
tags:
  - 玩法
  - 永恒
  - 时间研究
aliases:
  - "/gameplay/eternity"
---

<table class="infobox">
<caption>永恒 · 原版机制速查</caption>
<tbody>
<tr><th scope="row">英文名称</th><td>Eternity</td></tr>
<tr><th scope="row">重置层级</th><td>第二层</td></tr>
<tr><th scope="row">首次门槛</th><td>解锁第八无限维度后达到约 1.80e308 IP</td></tr>
<tr><th scope="row">主要资源</th><td>永恒点数（EP）、永恒次数</td></tr>
<tr><th scope="row">新系统</th><td>时间研究、永恒升级、里程碑</td></tr>
<tr><th scope="row">后续阶段</th><td><a class="internal" href="/player/gameplay/reality">现实</a></td></tr>
</tbody>
</table>

第一次无限时，1.80e308 是反物质的门槛；到了永恒之前，游戏要求你用无限阶段积累出同数量级的无限点数。这个重复不是把旧阶段原样再玩一遍：IP 已经从一次结算奖励变成下一层的生产预算，永恒会把预算和新的生产链连接起来。

永恒（Eternity）是第二个主要重置层。你即将失去大半个无限阶段，却会拿到永恒点数（EP）与永恒次数。无限不再是最高层的成就，而成了永恒中的一段普通过程。

## 再从一开始

原版第八无限维度的反物质解锁需求为 1e60000，首次购买需要 1e280 IP。解锁后，原先用于提示无限维度的按钮会转而显示永恒条件，直到达到约 1.80e308 IP。

第一次永恒开放时间研究、永恒升级与里程碑。之后，原版普通永恒的资源保留关系大致如下：

| 项目 | 普通永恒的结果 |
| --- | --- |
| 反物质、维度、星系 | 重置 |
| 无限点数、无限维度 | 重置 |
| 复制器及其升级 | 重置 |
| 普通及无限挑战 | 初期重置；后续里程碑改变保留方式 |
| 永恒点数与永恒次数 | 累积 |
| 时间之理、研究与时间维度 | 通常保留，研究重置是独立选项 |
| 成就与通用统计 | 保留 |

EP 的价值不在于让你保存更多旧数字，而在于让这些旧数字变得越来越容易获得。第一次永恒之后，判断一轮是否值得结束，通常要同时看 EP、永恒次数、里程碑以及能否买到下一项时间维度；只盯着某一项货币，容易在重置层级之间失去节奏。

## 五倍的规律

永恒点数的基础计算式为

$$EP=\left\lfloor M\,5^{\log_{10}(IP_{max})/308-0.7}\right\rfloor.$$

$M$ 是 EP 倍率，$IP_{max}$ 是本轮永恒达到过的最高 IP。基础情况下，首次门槛的取整前收益约为 1.62；IP 每多 308 个数量级，取整前 EP 增至五倍。

永恒次数则另行累计。它不负责购物，而会影响升级与里程碑，也是某些永恒挑战的入场条件。所以即使两轮永恒获得的 EP 相同，累积次数仍可能有不同的价值。

单看 EP 公式可以理解为什么过早追求单轮大额结算不一定划算。假定 EP 倍率为 1，不考虑其他效果：

| 本轮最高 IP | 取整前 EP（约） | 取整后 EP |
| ---: | ---: | ---: |
| 1.80e308 | 1.62 | 1 |
| 1.80e616 | 8.11 | 8 |
| 1.80e924 | 40.57 | 40 |

这是公式演算，不是游戏实测记录。若下一次永恒可以迅速完成，比较单位时间获得的 EP，而不是单轮 EP；若目标是里程碑或挑战，永恒次数本身也有价值。

### 次数为何值得刷

原版永恒里程碑不消耗永恒次数。最早的几个里程碑直接减少每轮重新购买的工作：

| 累计永恒次数 | 具体变化 |
| ---: | --- |
| 1 | 解锁 IP 乘数自动购买器 |
| 2 | 新一轮开始时已完成普通挑战、保留常规自动购买器，并已打破无限 |
| 3 | 解锁复制器星系自动购买器 |
| 7 | 无限挑战解锁后立即完成，并保留维度献祭自动购买器 |
| 11–18 | 依次解锁八个无限维度的自动购买器 |
| 100 | 解锁永恒自动购买器 |

这就是早期可以考虑快速永恒的原因：相同的 1 EP，第二次永恒还可能带来减少以后每轮恢复成本的里程碑。上表仅为原版部分里程碑；移动端离线效果和 MOD 调度行为另有区别。完整奖励见[原版永恒里程碑](/player/original/ow-eternity-milestones)。

### 一场昂贵的懒觉

在原版，第 6 次永恒解锁一项离线收益：在适用条件下，每分钟获得过去最佳 EP 每分钟收益的 25%。例如历史最佳速度为每分钟 40 EP，离线 10 分钟的理论收益就是 100 EP；其他离线里程碑生效或离线进度关闭时，这一计算不适用。

这里有一个容易忽略的区别：这不是把最后一轮生产简单地继续十分钟，而是用过去的最佳效率计算另一种收入。第 200 次（桌面版）及第 1,000 次永恒的离线里程碑则分别可以提供永恒次数和无限次数，三种离线奖励不能同时领取。移动版的门槛与条件有区别，详见[原版永恒里程碑](/player/original/ow-eternity-milestones)。

## 让时间参与生产

第三组维度登场了。时间维度使用 EP 购买，第一时间维度生产时间碎片，高阶维度照例生产低一阶。时间碎片会带来计数频率升级，于是原本遥远的永恒层又回头作用于最早的反物质维度。

![永恒阶段的资源循环：EP 购买时间维度，时间碎片提供计数频率，反物质经大坍缩变为 IP，再由永恒结算获得 EP](/static/永恒资源循环.svg)

*图：永恒阶段跨越三层资源的反馈关系；购买、生产、奖励和结算是不同的动作。省略无限维度、复制器和其他升级，非完整资源流图。*

这时候回想开局，会发现三个层次其实连成了一个循环：时间维度强化反物质生产，反物质换成 IP，IP 换成 EP，EP 再买更多时间维度。若某轮永恒只多拿到少量 EP，却足以买下新的时间维度或关键里程碑，它的价值可能高于继续等待同一轮的短期倍率。前四个与后四个时间维度的开放方式不同，后者需等膨胀研究。

[时间研究](/player/gameplay/time-studies)进一步让玩家在不同分叉之间选择，研究配置可以重置并返还投入的 TT。十二个永恒挑战各可完成五次，EC1 要求永恒次数，EC4 则要求无限次数；它们的奖励又会反过来改变这些成长循环。

### 一轮永恒究竟要追什么

首次永恒之后，如果目标是让下一轮更快恢复，先观察距离下一个里程碑还有几次；如果目标是时间维度，核对 EP 是否达到实际购买价格；如果目标是永恒挑战，检查研究树、TT 与额外条件，而不是只等待 EP 增长。结算前确认奖励预览、结算后检查 EP 和次数确实增加，再决定购买还是继续。上述判断是原版机制的操作思路，不保证 MOD 自动调度采用相同策略。

## 银行存的不是钱

无限次数虽然不能花，却可以存进银行。原版时间研究 191（400 TT）要求完成一次 EC10 并拥有研究 181；其效果是永恒时将 5% 的无限次数存入银行，向下取整。

银行有个很小的整数门槛：本轮有 19 次可计入的无限，一次也存不下；20 次便能存下 1 次。如果当前有 10,000 次可计入的无限次数，便能保存其中 500 次。这里的“可计入”很重要：它不是把所有历史无限次数无条件复制一份，而是按研究效果从本轮结算时可用的次数中取 5%，并向下取整。于是本来会随重置消失的一部分统计数字，也有了长期积累的意义。这个机制与 EP 的消费逻辑完全不同，见[原版时间研究](/player/original/ow-time-studies)。

<details>
<summary>银行里的 19 次无限去了哪里？</summary>
<p>研究 191 的基础效果是取本轮无限次数的 5% 并向下取整。19 × 0.05 = 0.95，取整为零；20 × 0.05 = 1，才会为银行增加一次无限。这不是银行扣掉了 19 次已有存款，而是本次结算没有产生新的存入量。</p>
</details>

## 把指数压扁

在普通永恒里，$10^{16}$ 倍是一个很大的倍率。进入时间膨胀之后，它可能变成 $10^8$ 倍。膨胀并非把整个倍率除以某个固定数，而是对指数进行压缩：

$$10^x\longmapsto10^{x^{0.75}}.$$

原版首次开放膨胀通常要求累计 12,900 TT，完成 EC11、EC12 各五次，并支付 5,000 TT。膨胀永恒产生超光速粒子，粒子生产膨胀时间，再用于膨胀升级。粒子的数量取决于最高反物质和倍率，所以原地反复完成同样水平的膨胀永恒并不会持续产生新的粒子。

最后几个时间维度在这条路上开放。永恒之后还有一个新的名字：[现实](/player/gameplay/reality)；而时间研究的互斥分叉与挑战入口，集中见[时间研究](/player/gameplay/time-studies)。

<nav class="navbox" aria-label="成长阶段">
<p class="navbox-title">成长阶段</p>
<p><a class="internal" href="/player/gameplay/stage-progression">成长路线</a> · <a class="internal" href="/player/gameplay/infinity">无限</a> · <strong aria-current="page">永恒</strong> · <a class="internal" href="/player/gameplay/reality">现实</a> · <a class="internal" href="/player/gameplay/celestials">天神</a></p>
</nav>

## 资料来源
- [Eternity](https://antimatterdimensions.wiki.gg/index.php?title=Eternity&oldid=3118)、永恒奖励与重置（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/eternity.js）。
- 永恒里程碑定义（[固定原版提交](https://github.com/IvarK/AntimatterDimensionsSourceCode/commit/5409e320cecef96a917cca1dfb68f1f183e499ca)；源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/secret-formula/eternity/eternity-milestones.js）。
- [Infinity Dimensions](https://antimatterdimensions.wiki.gg/index.php?title=Infinity_Dimensions&oldid=3344)、[Time Studies](https://antimatterdimensions.wiki.gg/index.php?title=Time_Studies&oldid=3343)、[Eternity Challenges](https://antimatterdimensions.wiki.gg/index.php?title=Eternity_Challenges&oldid=3347)。
- [原版时间维度](/player/original/ow-time-dimensions) · [原版永恒里程碑](/player/original/ow-eternity-milestones) · [原版时间膨胀](/player/original/ow-dilation)。

本文依据原版社区 Wiki 的资料独立编写，涉及其内容的改编按  [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)  共享；原文贡献者见各固定修订的页面历史。

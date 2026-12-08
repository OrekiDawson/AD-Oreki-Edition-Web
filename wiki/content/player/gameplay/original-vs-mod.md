---
title: "原版与 MOD"
description: "集中解释原版与 MOD 的数值、解锁、自动化和真实结算差异"
tags:
  - 玩法
  - 原版
  - MOD
aliases:
  - "/gameplay/original-vs-mod"
  - "/gameplay/mod-changes"
  - "/player/gameplay/mod-changes"
---

从原版切换到 本 MOD，最容易困惑的不是按钮换了位置，而是同一个数字可能已经不再回答同一个问题：原版的门槛、MOD 的缩放和 Android/Web 的具体实现并不总是相同。

可以把原版想成负责记账和裁决的裁判，把 MOD 想成更熟悉流程的操作员。操作员可以安排先后、减少等待、调整部分门槛，但不能把尚未发生的真实结算直接写进账本。读到具体攻略时，先判断它属于哪一层，再决定能否套用。

## 历史机制差异示例

下表保留原有资料记录的代表性差异。这些 MOD 数值没有在本次条目合并中按最新双端源码重新核验，不是当前发行版本的统一参数；实际条件以对应版本为准：

| 机制                | 原版                        | MOD                   | 玩家应该怎样理解                                 |
| ------------------- | --------------------------- | ------------------------------- | ------------------------------------------------ |
| V 解锁所需现实次数  | 10000                       | 60                              | MOD 缩短准备期，但仍需满足当前页面列出的其他条件 |
| V 解锁所需膨胀时间  | $10^{320}$                  | $10^{30}$                       | 数字变小不等于可以跳过 V 的特殊目标              |
| V 解锁所需复制体    | $10^{320000}$               | $10^{20000}$                    | 仍应以当前版本实际条件为准                       |
| IU15 反物质指数门槛 | $1.5 \times 10^{12}$        | $10^8$                          | 这是门槛缩放，不是直接赠送虚幻升级               |
| IU25 成本           | $1.6 \times 10^{15}$        | $5 \times 10^9$                 | 购买仍需经过真实升级入口                         |
| 莱特拉熵速率除数    | $10^{11}$                   | $2 \times 10^7$                 | 熵增长节奏改变，具体效果取决于当前实现           |
| 全局自动化节拍      | 各自动购买器自己的间隔/批量 | 统一调度层 1～60 秒，默认 10 秒 | 调度器重新判断策略，不把所有购买器锁成 10 秒     |

原版常量可从固定上游源码（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/）核对，MOD 侧则应查看当前 Android/Web 实现。表中的数字是帮助玩家建立方向感，不应替代当前版本的游戏内说明。

## 哪些规则没有改变

原版的合法购买、挑战和重置结算仍是进度依据。调度器可以安排购买与重置，不能替玩家写入挑战完成记录、资源或阶段解锁。自动购买器的配置与调度说明集中在[自动化](/player/gameplay/automation)，页面可见与真实解锁的区别见[阶段解锁](/player/gameplay/stage-gates)。

## Android 与 Web

两个平台的基线、实现和发布状态可能不同。查阅[平台差异](/player/gameplay/platform-differences)以及对应版本的说明，不要把一个平台的测试结果套用到另一个平台。换设备或版本前先按[存档](/player/gameplay/saves)保留备份。

本 MOD 的体验时间是设计目标或特定条件下的实测结果，不保证所有设备、版本和玩家都能达到。读到具体攻略时，应先确认原版或 MOD、适用版本，再区分页面显示、策略建议与真实结算。

## 参考来源

- V 原版门槛（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/secret-formula/celestials/v.js）
- 虚构升级原版门槛（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/secret-formula/reality/imaginary-upgrades.js）
- 莱特拉原版实现（源码定位：IvarK/AntimatterDimensionsSourceCode@5409e320cecef96a917cca1dfb68f1f183e499ca/src/core/celestials/laitela/laitela.js）
- [原版社区 Wiki](https://antimatterdimensions.wiki.gg/wiki/Antimatter_Dimensions)

继续阅读：[Android 与 Web：版本和行为差异](/player/gameplay/platform-differences) · [天神系统](/player/gameplay/celestials) · [原版玩法译文](/player/original/)

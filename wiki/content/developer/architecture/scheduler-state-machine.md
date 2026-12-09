---
title: "调度器状态机"
description: "从 Android 与 Web 源码理解自动化如何选择动作、确认结果，并避免在重置后陷入无效循环"
tags:
  - 架构
  - 自动化
  - 状态机
  - 故障排查
aliases:
  - "/current/known-issues"
  - "/developer/current/known-issues"
---

共享核心候选通过 WASM 判断托管节拍。策略和正式的购买、挑战、重置仍走游戏入口。本文的 Kotlin 调用链供旧 APK 维护参考，当前托管行为见[智能自动购买器](/player/gameplay/automation)。

自动化最危险的故障，通常不是“程序没有运行”，而是程序一直运行，却一直没有改变正确的状态：它反复检查同一个条件，反复尝试一个当前不合法的购买，或者在一次重置后把已经完成的进度看成从未开始。日志里能看到心跳，玩家却看不到进展，这就是典型的**进度死锁**。

本文把 Android 和 Web 的自动化实现抽象成一个可读、可验证的状态机。重点不是某个轮次修过什么，而是回答三个开发问题：一次购买决策经过哪些门；重置怎样保持合法；如何区分资源不足、调度器空转和真正的进度死锁。源码坐标固定在 Android `1ec0c9cadd803f8f4e0e1c0e743c3557ab15a545` 与 Web `e1c93caa758de6c39cf814582123d4a35319eb25`。

## 自动化状态

不要把一个布尔值 `enabled` 当成完整的自动化状态。一个可排查的调度周期至少有四步：

<figure class="navbox">
<figcaption class="navbox-title">一次调度周期（概念模型）</figcaption>
<ol>
<li><strong>读取快照</strong>：阶段、资源、历史和受管状态。</li>
<li><strong>产生候选</strong>：依据目标选择可能的操作。</li>
<li><strong>合法性检查</strong>：通过资源、阶段、挑战及策略门。</li>
<li><strong>执行与确认</strong>：调用游戏入口，核对真实状态变化并记录结果。</li>
</ol>
<p>↻ 状态变化或重置后，回到第一步重新读取；被门禁挡住的候选不执行。</p>
</figure>

候选动作只是“现在可能值得尝试”的想法，不是已经获得许可。比如“购买维度”“执行无限”“恢复自动器配置”都可能进入候选集合，但还要通过当前阶段、资源、挑战规则、自动化开关和动作冷却等条件。执行后也不能只记“调用过”：结果至少应区分：

<table class="wikitable">
<caption>调度结果与判定边界</caption>
<thead><tr><th scope="col">结果</th><th scope="col">判定</th><th scope="col">含义</th></tr></thead>
<tbody>
<tr><th scope="row"><code>acted</code></th><td>预期状态真实改变</td><td>完成有效动作</td></tr>
<tr><th scope="row"><code>no-op</code></th><td>合法调用，但状态未改变</td><td>不是进度</td></tr>
<tr><th scope="row"><code>fail</code></th><td>异常或适配边界拒绝</td><td>需要诊断</td></tr>
<tr><th scope="row"><code>blocked</code></th><td>执行前未通过门禁</td><td>不调用游戏操作</td></tr>
</tbody>
</table>

这四种结果的后续节拍不同。把 `no-op` 当成成功，会让调度器以为自己在推进；把 `blocked` 当成异常，会把正常等待误报成崩溃；把 `fail` 当成资源不足，又会掩盖 ABI 或调用链问题。

## Android 动作名额

Android 的自动化入口是 `OrekiStageAuto.onAutoBuyerTick()`（源码定位：OrekiDawson/AD-Oreki-Edition-Android@1ec0c9cadd803f8f4e0e1c0e743c3557ab15a545/app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiStageAuto.kt）。它先开启一帧，再同步必要的游戏与界面状态，随后把受管任务交给 `OrekiAutomationScheduler`（源码定位：OrekiDawson/AD-Oreki-Edition-Android@1ec0c9cadd803f8f4e0e1c0e743c3557ab15a545/app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiAutomationScheduler.kt）。可以把这条链理解为：

```text
onAutoBuyerTick
  ├─ beginFrame：清除上一帧的动作占位
  ├─ allow(task)：检查开关、任务、间隔与冷却
  ├─ action()：调用 GameApi 或原版重置入口
  └─ noteActed / noteNoop / noteFail：记录这一拍的真实结果
```

`beginFrame()` 不是“开始购买”，而是建立本帧的记账边界。`allow()` 通过后，动作仍可能因为资源、挑战或原版规则返回 `false`。在这一实现中，成功动作由 `noteActed()` 推进全局节拍并占用本帧名额；`noteNoop()` 不推进全局节拍，并保留无操作重试；`noteFail()` 进入独立的失败冷却。这个设计避免一个失败任务永久占住所有后续任务，也避免空操作被误认为进度。

调度器的任务顺序也不是任意排序。任务 ID 列表承担了兼容性职责，新增任务应追加而不是重排旧编号；否则保存的任务配置或诊断信息可能指向另一项操作。遇到某项任务长期抢不到机会时，应查看紧急任务与全局节拍，而不是简单把所有间隔调到最小。

## Web 策略与执行

Web 的主循环在 `src/game.js`（源码定位：OrekiDawson/AD-Oreki-Edition-Web@e1c93caa758de6c39cf814582123d4a35319eb25/src/game.js）。它先按游戏时间运行原版生产和自动购买器，再进入 MOD 的策略与执行层。这个顺序很重要：MOD 应该在原版状态已经推进后作决定，而不是另起一条生产循环，与原版同时争夺资源。

在 `oreki-smart-executor.js`（源码定位：OrekiDawson/AD-Oreki-Edition-Web@e1c93caa758de6c39cf814582123d4a35319eb25/src/core/oreki-smart-executor.js） 中，策略数据提供候选路线，执行器负责间隔、阶段门、手动让路窗口和动作结果。一个健康的职责分界是：

```text
策略层：当前阶段的目标是什么？
执行层：这个候选现在能执行吗？
原版入口：执行后怎样真正改变游戏状态？
```

因此，修购买顺序时先查阶段策略及其输入，修节拍时查执行器，修重置语义时追到原版的 `bigCrunch`、`eternity` 或 `reality` 入口。不要在策略层直接写 `player` 字段来“补上”缺少的资源；那会让界面、存档和真实结算产生三份互相矛盾的事实。

## 购买决策不是“能买就买”

一个可迁移的购买决策模型可以写成：

```text
candidate = choose(stage, goal, history)
if !unlocked(candidate)       → blocked("stage")
if !allowedByChallenge(...)    → blocked("challenge")
if !hasCost(...)               → blocked("resource")
result = invokeOriginalEntry(candidate)
if result.changedState         → acted
if result.validButUnchanged     → no-op
otherwise                      → fail
```

这里的 `history` 不能被 `current resource` 替代。无限点数、永恒点数或当前挑战资源可能在重置后清零；“曾经完成过无限”应由完成次数、解锁升级或更高层结算留下的单调证据表达。否则调度器会在现实重置后重新选择“等待首次无限”，而玩家实际上已经进入恢复阶段。

判断购买是否成功也不能只看函数是否返回或按钮是否被调用。更可靠的成功判据是检查与动作对应的状态变化：货币减少且购买数增加，或重置次数增加且上一层资源按规则清零。没有变化的合法调用是 `no-op`，应回到下一轮重新读取，而不是推进历史标记。

## 合法重置

重置是状态机中最容易被“快捷修复”破坏的一步。合法流程应由游戏原有入口完成：

1. 调度器确认阶段和资源条件满足；
2. 调用原版或适配层提供的重置操作；
3. 等待原版结算清理当前资源、发放奖励并更新历史记录；
4. 下一轮重新读取状态，再选择恢复、再积累或下一阶段动作。

不要在自动化层直接把 `infinityCount`、货币或阶段字段写成目标值。这样虽然可能让页面暂时出现“已解锁”，却跳过了奖励、升级、挑战完成和存档序列化之间的约束。Android 的原版对象访问集中在 `GameApi.kt`（源码定位：OrekiDawson/AD-Oreki-Edition-Android@1ec0c9cadd803f8f4e0e1c0e743c3557ab15a545/app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/GameApi.kt）；Web 则应沿主循环和阶段模块调用的原版入口追踪。两端的实现名称可以不同，但“请求重置—由游戏结算—重新读状态”的边界必须相同。

## 进度死锁与普通等待的区别

“资源还没攒够”不是死锁。只要资源、目标或历史进度在可预期地变化，调度器处于等待状态。死锁通常满足以下特征：

| 现象 | 更可能的含义 | 首先核对 |
| --- | --- | --- |
| 每轮都是同一个候选，当前资源也不变 | 状态输入或阶段判据没有更新 | 快照来源、重置后的历史字段 |
| 某任务一直 `no-op`，其他任务也不再执行 | 空操作错误地占用了全局节拍 | `noteNoop` 与动作名额记账 |
| 任务不断被跳过，但手动操作可继续 | 调度器门与真实解锁状态不一致 | `allow` 的阶段、挑战和开关条件 |
| 重置后回到首次进度分支 | 用当前资源代替了历史证据 | 重置前后计数和升级记录 |
| 调度器显示成功，资源和次数都没有变化 | 成功判据只看调用，没有看状态 | 原版入口返回值与前后快照 |

还要区分**饥饿**与**死锁**：饥饿是某个低优先级任务长期得不到动作名额，系统仍在推进；死锁是没有任何相关状态能向目标方向移动。前者应检查优先级、全局间隔和紧急任务，后者应检查状态转换图是否存在可达出口。

## Android 重置案例

以下案例沿用 [Android 固定提交 a1617a9](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/tree/a1617a9e0d652a16ba050be25bb3f5b1a5ef1c43) 的历史实现说明，不代表当前 APK 仍存在这些故障。

### 挑战结算后清零

挑战完成可能伴随当前无限、IP 和 Break 被清空。若调度器随后只检查这些字段，便会把“已完成挑战、等待恢复”误判为“尚未完成首次无限”。表面上看是自动购买器停了，实际是一个历史事件被当前快照遮住了。

排查顺序应当是：先确认挑战结算事件，再确认字段清零，最后确认调度分支改变。三者时间顺序对不上，就不能把故障归因给调度器；可能是结算未提交、存档读取落后，或另一个自动化层覆盖了状态。

### 首次现实后的回退

现实重置会让上一层的多个当前资源同时回到初始值。若阶段判据没有把现实次数作为历史证据，调度器会再次回到“等待首次无限”的入口。这个错误说明一个可迁移的原则：**每个重置层都要有自己的进度证据，不能用上一层的当前资源代替历史事实。**

不要为每一种重置写一个孤立特判。更稳妥的做法是把阶段判据写成有顺序的状态迁移，并为每条迁移列出：触发条件、允许的副作用、成功后的历史标记以及下一次读取点。这样新增终局阶段时，才不会把旧阶段的默认分支重新带回来。

## 排查方法

先为一个调度周期保存最小快照，而不是把整份存档打印出来：当前阶段、目标任务、重置历史、相关资源、自动化开关、上一次动作及其结果。例如 Android 快照应包含当前无限次数、IP、Break 状态、永恒与现实计数、挑战完成度及当前分支。分别记录结算前、结算后、分支切换三个时点；若存在崩溃栈或 ABI 异常，先核对 [Kotlin 混合运行时](/developer/architecture/kotlin-runtime) 与安装产物。手动操作能够继续，不意味着自动化原判据已正确。然后按下面顺序缩小范围：

1. **确认读到的是谁的状态。** 对照游戏核心、调度器缓存和界面显示；三者不一致时先修数据边界。
2. **确认状态是否可达。** 为当前阶段画出“等待资源—购买—重置—结算—恢复”的出口，找出没有后继的节点。
3. **确认动作结果。** 将 `acted`、`no-op`、`fail` 和 `blocked` 分开统计；连续 `no-op` 需要解释原因。
4. **确认重置是否完成。** 检查当前资源清零、奖励发放和历史计数更新是否来自同一次合法结算。
5. **确认下一轮重新读取。** 若动作后继续使用旧快照，修复任何节拍参数都只是把错误延迟几秒。

一个好的回归用例不是“循环运行十分钟”，而是从固定存档跨过一个会清空当前资源的重置，然后验证：旧阶段的当前资源确实清零，历史进度仍然存在，调度器进入恢复分支，资源不足时返回等待，满足条件后才执行下一次合法购买。这样既能覆盖进度死锁，也能避免把“线程还活着”当成自动化通过。

验证 Android 修复时固定 APK SHA-256、存档起点、设备环境和是否清空应用数据，覆盖挑战结算及现实重置。区分源码修改、定向测试和真实 APK 行为，不用历史样本代替当前候选。发布边界见[发布资格](/developer/current/release-status)，源码调查见[源码索引](/developer/references/source-index)。

## 延伸阅读

- [Android 架构](/developer/architecture/android)：查看 `OrekiStageAuto`、`OrekiAutomationScheduler` 与 `GameApi` 的入口关系。
- [Web 端架构](/developer/architecture/web)：查看 `gameLoop`、原版自动购买器和 `OrekiSmartExecutor` 的执行顺序。
- [自动化所有权](/developer/architecture/automation-ownership)：托管配置、玩家意图和写入权限。
- [玩家自动化](/player/gameplay/automation)与[阶段解锁](/player/gameplay/stage-gates)：玩家侧的合法行为边界。
- [双端行为一致性](/developer/architecture/parity)：检查两端在时间、状态和重置边界上的契约。

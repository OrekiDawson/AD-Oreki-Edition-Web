# R116-02 轮次报告（更新至 Round 55，2026-11-17 07:45）

## 一、本轮已完成的真实修复

### 1. 接管 Infinity.j() 即时坍缩短路（R116-02-01，P0）
- 根因：原版 `CrunchAutobuyerState.q()` 的 `if (Infinity.j() || mode判断)` 在 `imaginaryMachines=false` 时恒真，autobuyer 每 tick 立即坍缩，mode/interval/amount 全部失效。
- 修复：`GameApi.infinityAutoCrunchShortcut()` + `OrekiStageAuto` 接管（暂停 autobuyer、按窗口调用 `bigCrunchReset()`）。
- 效果：`infinities` 从 **1.5 亿（908 秒）** 降到 **1256 万（3400 秒）**；Reality 后 IP 从「301 秒完全停滞」变为 **e2 → e85** 持续增长。
- Commits：`433dfb26` → `2f237d2a` → `a0b064d3` → `f2f2dc42` → `4fbd7d28` → `4b0a4260`。

### 2. 迭代中自查并修复的 4 个回归（均有 logcat/存档证据）
| 问题 | 修复 |
| 接管过早阻断首无限（t=305 infinities=0） | 加 `hasInfinity()` |
| 新 Reality 沿用旧窗口，空等 600s | 重置 `lastManagedCrunchAtMs` |
| 接管被 `allow=false` 挡住，完全不 crunch | 移除 `allow` 前置 |
| 接管 return 跳过购买器托管，AM 不增长 | 补 `applyManagedAutomanagerStates(true)` |

## 二、Kody 审查处理（R116-02-06）
- 读取了 **评论区** 与 **review threads** 两类来源（不只线程）。
- 意见 1「旧版混淆映射 f91.r.w()」：用官方 3.21 **smali 原文** 证明 `EternityAutobuyerState.g()` 真实字节码就是 `f91.r` + `y81.w()`，按误报处理并附证据。
- 意见 2「Android/Web 行为等价性」：说明 Web 侧无对应自动化层（用 `hostingTick`），触发点不同但目标一致。
- 意见 3「注释以实测读数把未核对绑定的修复当已验证」：正确，已改为证据分级，并补 smali（`prestige/e.smali:1335`）+ logcat（`auto-crunch-shortcut` 3 次）+ 构建 SHA。
- 当前 HEAD `4b0a4260`，Kody 需重审；未解决线程按规则保持 OPEN。

## 三、180 分钟长跑（R116-02-05）
`run-180-buyer` **FAIL_EARLY**，实际 61 分钟：
| t(s) | IP | 增速（数量级/分钟） |
|---|---|---|
| 1531 | e47 | — |
| 1892 | e66.5 | 2.8 |
| 2194 | e73.1 | 1.3 |
| 2495 | e77.2 | 0.82 |
| 2796 | e80.2 | 0.6 |
| 3098 | e82.96 | 0.55 |
| 3369 | e84.85 | 0.42 |
证据：`reports/R116-01/avd-evidence/run-180-buyer/FAIL_EARLY.md`。

## 四、新发现的结构性瓶颈（OPEN）
原版 `Infinity.d()`（`prestige/e.java:92`）：
```java
if (Player.a.m()) {  // imaginaryMachines
    // IP = 10^(log10(maxAM)/308 - 0.75)
} else {
    bigDoubleDivide = fw.X0.Divide(d);  // 固定分支
}
```
存档实证：`maxAM=e1.6e9`、`ip=e85`、`imaginaryMachines=None`、`realityUpgradeBits=None`。
**结论**：Reality 后未解锁想象机器 ⇒ IP 走固定分支 ⇒ 无法在 180 分钟内达标。
已登记 Issue #163（comment 6932683024），解锁路径待运行时验证。

## 五、交付状态
| 项 | 状态 |
|---|---|
| PR #169 | `4b0a4260`，WAITING_KODY |
| PR #170 | `ead8045b`，Kody pending |
| Web | 已上线 `56e6cf21`（PR #57 已合并） |
| Android 稳定版 | **BLOCKED**（Kody + 180 分钟未通过） |
| 余额 | ¥96.00 |

## 六、下一里程碑
1. 找到并购买「想象机器」对应的 Reality 升级（运行时验证优先）。
2. 验证 `imaginaryMachines=true` 后 IP 是否出现数量级跳变。
3. 若确认可爆发，再启动完整 180 分钟长跑。
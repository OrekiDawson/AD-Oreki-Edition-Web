# R117-01-02b：Reality 后 IP 停滞与 RM 经济链根因分析（只读）

- 所属 Goal：R117-01
- 负责人：reality-econ
- 工作树：只读 `/home/oreki/AD-Oreki-Edition/工作树/android/r115-p0-gate`（**不得修改任何文件**）
- 优先级：P0（180 分钟通关与 Reality 后成长的结构性瓶颈）
- 独占资源：无（不占 AVD、不构建）

## 背景（已核实）
- PR #169（R116）已修复「接管坍缩限流」后，Reality 后 IP 从 301 秒零进展变为 e2→e85（两次真新档）。
- 但 R116-02 记录的结构性瓶颈仍 OPEN：
  存档实证 `maxAM=e1.6e9`、`ip=e85`、`imaginaryMachines=None`、`realityMachines=0`、`maxRM=1.49e2`。
  原版 `Infinity.d()` 分两支：`if (Player.a.m())`（imaginaryMachines）才走 `10^(log10(maxAM)/308-0.75)`，否则固定分支
  ⇒ 未解锁想象机器时 IP 不随 maxAM 增长。
- R116-03 解出 RM 收益公式（Issue #163 comment 6938244553）：
  `RM = fh2.g(x).clampMax(fh2.d()).multiply(prestige.f.g()).divide(max(thisReality.<m>.g(), 1/60000))`
- `OrekiRealityPacing.shouldReset` 当前实现：`realities==0` 分支**完全不看 RM 收益**，只要永恒链（eternities>=100）建立就放行首次现实；
  `realities>0` 分支的 RM 门槛是 `gain >= have*GAIN_FRACTION`，当 `have=0` 时阈值为 0 ⇒ 任何收益（含 0）都放行。

## 任务（全部只读分析，产出可复核结论）
1. 用冻结基线反编译物（`/home/oreki/AD-Oreki-Edition/Android/work/base_decoded_321/` smali 或既有 JADX 导出）核实：
   - `fh2.g(BigDouble)`、`fh2.d()`、`prestige.f.g()` 的真实实现与常量（给出 smali 文件:行 或 jadx 导出路径:行）；
   - `thisReality.<m>.g()` 到底是哪个字段/方法（`ThisReality.j()` 等），分母语义是什么；
   - 达到「首次现实收益 ≥ 1 RM」所需的 min(maxEP) 与乘数条件（给出数值）；
   - `Infinity.d()` 两个分支的完整公式，以及未解锁想象机器时 IP 增长的实际上限来源。
2. 解释观察矛盾：`realityMachines=0` 而 `maxRM=1.49e2` —— `maxRM` 到底记录什么（本现实最大 RM？历史最大？）；RM 在什么时候写入。
3. 给出「首次现实应该等到什么条件」的可执行判据（例如 gain>=1 或 maxEP>=某阈值），并说明它是否会与 DS6（maxEP>=4000）冲突。
4. 判断：在不改原版公式的前提下，MOD 端最小、合法的改动是什么（自动化时机/门槛/日志/GUI 提示），能恢复 Reality 后 IP 的指数增长；如果结论是「必须更长真实时间」，给出量化证据与预计耗时。

## 禁止
- 不修改任何源码/文档/存档；不占 AVD；不建 PR；不合并。
- 不得把读码推断写成「已实测」；证据分级：读码 / 反编译原文 / 运行时观察。

## 交付
`/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/reality-econ.md`：
公式原文摘录（含路径:行）、推导、数值结论、与观察数据的对照、建议的最小改动、仍不确定项；状态 PASS/FAIL/BLOCKED/NOT RUN。

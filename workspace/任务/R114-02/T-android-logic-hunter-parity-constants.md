# T-android-logic-hunter-parity-constants

- Goal：R114-02（双端一致性 P1，解 UNKNOWN）
- Subagent：android-logic-hunter（复用）
- 优先级：P1（只读，不占 AVD/adb/构建）

## 背景
- web-parity 一致性矩阵（reports/R114-01/web/consistency-matrix.md）中 1 项 **UNKNOWN**：IU25、EC 除数、V 阈值等常量 Android 侧是否与 Web 同值。
- 已知 Web 值需以 Web 源码为准（web/AD-Oreki-Edition，冻结 fffd66f）。

## 任务（只读静态取证）
1. 从 Web 源码列出 IU25 判定、EC 完成数/除数、V（永恒挑战阈值）等常量的**精确值与使用位置**（file:line）。
2. 从 Android 侧取证：优先 Kotlin（app/src/main/kotlin/** 与 Oreki* 实现），必要时 DEX/反混淆映射（docs/deobfuscation/data/**、dexdump/aapt 只读），给出 Android 实际值及 file:line/类名证据。
3. 逐项判定 EQUIVALENT / DIFF / UNKNOWN（证据不足就 UNKNOWN，不猜），差异给出最小修复建议（不改代码）。
4. 结果写 `reports/R114-02/agents/android-logic-hunter-parity-constants.md`；reply ≤10 行。
## 禁止
- 不改任何代码/存档；不占 AVD/adb；不重新全量反编译（复用现有导出/映射）。
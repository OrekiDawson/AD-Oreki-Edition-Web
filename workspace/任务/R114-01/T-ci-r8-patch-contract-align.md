# T-ci-r8-patch-contract-align

- Goal：R114-01（发布链路 C2）
- Subagent：ci-r8（CI/契约脚本；不改游戏业务代码）
- 优先级：P1

## 已确认事实
- PR #108 已合并（AGP provenance/v3 签名/候选构建入口）。
- 上一报告 B10 判定 `verify_patch_contract.py` 4 项失败均为**契约过时**（证据：AGP 产物与旧链 fix5 APK 在这 4 处 smali 逐字一致）：EC12 限时补丁目标不唯一；`public final b(DLoreki/shadow/kotlin/coroutines/jvm/internal/ContinuationImpl;)...` 未找到；1 项空 detail；1 项未找到。
- 现 candidate-unified 在 verify 步骤会 fail-closed 停在 patch-contract（预期正确），需按证据对齐契约。

## 允许改动
- `scripts/verify_patch_contract.py`（或等价契约定义文件）、`baseline/version-config.json`、`scripts/tests/**` 相关单测；不改游戏代码/规则集/环境。
## 禁止
- 不得放宽语义（不能仅删检查制造 PASS）；每条对齐必须附「AGP 与旧链一致」或「该补丁已由 Kotlin 接管」的证据与影响面；不得占用 AVD。

## 实施要求
1. 对 4 项逐条给出：真缺陷 or 契约过时、证据（文件:行/smali 片段/DEX）、最小对齐方式（更新期望/改为可选/删除并注明由谁接管）。
2. 实现修复并加/改单测覆盖这 4 项（正例+反例）。
3. 用本地真实 APK（`build/r114-final/ab/r8off/app-release.apk` 或 combo2）跑 `verify_patch_contract.py` 验证 17/17，贴命令与输出。
4. push → PR（base main，不合并）；报告 `reports/R114-01/agents/ci-r8-patch-contract.md`；回复 ≤10 行。
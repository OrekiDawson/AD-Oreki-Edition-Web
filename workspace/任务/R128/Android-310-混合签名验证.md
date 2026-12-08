# Android #310 混合签名验证

## Owner

`android_310_hybrid_signing`，继承 R128。

## 目标

推进 Android PR #310：V3.0 + V3.2 经典/PQC 混合签名与 V4 idsig 的隔离验证。仅使用临时测试密钥，不接触生产签名、已发布资产或线上渠道。

## 工作边界

- 使用 `/home/oreki/AD-Oreki-Edition/工作树/android/r127-hybrid-signing-fix`，分支 `p0/apk-v3-only-20261124`。
- 不改教程工作树、源码恢复工作树或工具链工作树。
- 不生成正式 Release，不调用生产密钥，不发布 APK/idsig。
- 重型构建、签名、APK 分析统一经 `/usr/local/bin/ad-oreki-heavy`；禁止与 AVD 并发。

## 执行

1. 读取 Workspace/Android 最新规则、R128 任务书、Android #309/#310、PR 最新 HEAD、CI 和 Review Threads。
2. 若官方 Build Tools 37 不支持目标组合，给出真实命令、stderr、退出码和官方工具能力证据，不得自行实现密码学或手工拼接签名块。
3. 可安全修复时提交中文 Commit 并 Push；不手动触发 Kody，不合并。
4. 保持真实状态：临时密钥验证、工具不支持、生产签名未运行必须分别标识。

## 结果

写入 `reports/R128/agents/android-310-hybrid-signing.md`，包含 Commit/PR、签名命令、验签结果、API/SDK 限制、BLOCKED/NOT RUN 和下一动作。

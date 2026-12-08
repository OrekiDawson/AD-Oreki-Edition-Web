# T-facts-split-release-facts-2

- Goal：R114-01（事实库 P2）
- Subagent：facts-split（复用）
- 优先级：P2（不占 AVD）

## 需补事实（带证据）
1. **签名测量口径**（build 主题，CONFIRMED）：`apksigner verify` 必须带 `--min-sdk-version 24` 才会正确报告 v2；对 minSdk=32 的 APK 直接 verify 会误报 v2=false（36.0.0/37.0.0 均实测）。当前 release 政策要求 v2+v3。
2. **versionCode 单一来源**（build/ci，CONFIRMED）：AGP 构建期从 `scripts/release-gate-policy.json` 读取 versionCode/versionName；bump 只需改 policy（#116），但所有依赖方（pull_stable_release、verify_release、verify_patch_contract、acceptance fixture）必须从 policy 派生（#116/#117 已修），否则 fail-closed。
3. **candidate 链路现状**（ci，CONFIRMED）：30210001 candidate run 43735315296 + verify 43735739171 PASS；产物 SHA `a12b5cd6…`；仍需 AVD acceptance.json 才能进 release-gate。
4. 检查上述与既有条目是否重复，遵守更正纪律（SUPERSEDED 不静默删）。
## 验证
跑 `scripts/check_facts_governance.py` + 单测；push → PR（不合并）；报告 `reports/R114-01/agents/facts-split-release-facts-2.md`；reply ≤8 行。
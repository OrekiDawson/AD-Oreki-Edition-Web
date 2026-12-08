# T-ci-r8-merge-frozen-prs

- Goal：R114-02（发布已完成，收口架构 PR）
- Subagent：ci-r8（复用）
- 优先级：P1

## 背景
- 四渠道稳定版已发布成功：release run 43761268754 SUCCESS，tag android-update-3.21.0-a12b5cd6（指向 e200ec02），APK a12b5cd6…，本地 pull 回执一致。
- 发布窗口冻结的 PR 现可合并：#126（AGP C2+CRLF）、#129（buildmod C4b）、#131（C4c）、#130（AGP C3 docs）、#132（buildmod roadmap docs）。另 #128 为 r8-on 的 draft（nomerge 实验），保持 draft 不合并。

## 任务
1. 按顺序合并：**#126 → #129 → #131 → #130 → #132**（buildmod 要求 #129 先于 #131；#131 若合并后仍含 C4b 重复内容，按 origin/main 重建分支再合，内容等价）。
2. 每个 PR 合并前：若 BEHIND，sync 分支（merge origin/main，禁强推）→ 等 Required Checks 全绿 → 合并；合并后记录 merge commit。
3. 合并后必须验证 main 仍可构建前置检查：至少 `python3 scripts/verify_build_contracts.py --selftest`、`python3 scripts/check_facts_governance.py`、相关单测（buildmod/agp 相关）本地跑通，或说明依赖的 CI 结果。
4. 结果写 `reports/R114-02/agents/ci-r8-merge-frozen-prs.md`（逐 PR：状态/merge commit/checks/验证）；reply ≤10 行。
## 禁止
- 不合并 #128（draft）、不改游戏代码/候选/签名/发布状态、不重跑已完成的发布。
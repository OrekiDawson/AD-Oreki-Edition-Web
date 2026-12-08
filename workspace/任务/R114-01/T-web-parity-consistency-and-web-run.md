# T-web-parity-consistency-and-web-run

- Goal：R114-02（双端一致性 P0 + 发布所需 Web completion 证据）
- Subagent：web-parity（复用）
- 优先级：P0

## 已确认事实
- Web 冻结上游 `5409e320`；candidate web_ref=`1bf34c373d6f21d188651acfb250abd7b3ca2229`（以实际 workflow 校验为准）。
- 发布门禁 `verify_completion_evidence.py` 要求 completion_runs 含 1 个 Web 真新档 ≤10800s、fresh_save/game_end=true、证据在 pinned commit 的 `reports/R104/web/` 下；现有 `run-20261113-064442-pass9/summary.json` 缺这些字段 ⇒ 大概率需新跑。
- Android AVD 长跑至 01:04:55 结束；**Web 跑次请在 01:05 之后启动**，避免与 AVD 抢 CPU（两者都重负载）。

## 任务（两段）
A. 双端一致性矩阵（现在可做，只读）：按 R114-02 十项（新档初始/自动购买器解锁、阶段、挑战、资源价格、时间研究、自动购买器开关与间隔、自动重置/永恒/现实、存档、门禁、GUI）建立矩阵；用代码对照（web `src/core/**` vs Android Kotlin/smali 事实）标 EQUIVALENT/DIFF/UNKNOWN，给 file:line 证据；输出 `reports/R114-01/web/consistency-matrix.md`。
B. Web 180 分钟真新档跑次（01:05 后启动）：Playwright/Chromium 移动视口 412×915，真新档、不改时钟/不注入资源、每 5 分钟采样、记录里程碑与 credits；产出符合门禁字段的 evidence JSON（web_ref/started_at/finished_at/elapsed_seconds/fresh_save/game_end/source_sha/evidence 列表），落 `reports/R104/web/<run>/`；跑次中若发现双端差异，记录但不改代码（先报告）。
## 禁止
- 不伪造字段/进度；不占 AVD；未授权不改 Web 生产代码（发现缺陷先报告，修复需 Lead 批准）。
## 交付
- 报告 `reports/R114-01/agents/web-parity-consistency-web-run.md`（矩阵结果、差异清单、Web 跑次证据与字段、PASS/FAIL/NOT RUN）；reply ≤12 行。
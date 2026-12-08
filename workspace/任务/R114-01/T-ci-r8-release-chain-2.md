# T-ci-r8-release-chain-2

- Goal：R114-02（正式交付链路 P0）
- Subagent：ci-r8（CI/发布；复用）
- 优先级：P0

## 已确认事实
- 30210001 candidate 端到端 PASS：run 43735315296、verify 43735739171、APK `a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87`。
- 你的 PR #119（build_acceptance_json.py）CI SUCCESS，但现 BEHIND main；需 sync 后由 Lead 合并。
- 你发现：`verify_completion_evidence.py:44-46` 要求 Android completion 的 `evidence_commit_sha` == pinned acceptance commit ⇒ 内容寻址自引用不可满足。
- 我刚核对：`reports/R104/web/run-20261113-064442-pass9/summary.json` 不含 web_ref/timestamps/fresh_save/game_end 字段 ⇒ 现有 Web 证据很可能不满足 completion 门禁；candidate web_ref=`1bf34c373d6f21d188651acfb250abd7b3ca2229`。

## 任务
1. sync #119 分支到最新 main 并回报 CLEAN（不要合）。
2. **解决 completion 证据自引用**（真实门禁缺陷）：设计最小、可审计的两提交模型——acceptance.json 在 commit A；completion_runs.evidence_commit_sha 指向 commit B（含 AVD/Web 证据文件），要求 B 是 A 的祖先且证据路径在 B 中存在；source_sha/时长/fresh_save/game_end 等检查**不放宽**。给 PR（脚本+测试），并在 PR 说明为何原实现不可能满足。
3. **Web completion 证据规范**：读 release-gate-unified / verify_completion_evidence 的 web 分支（PREFIXES['web']=reports/R104/web/、web_sha 来源），输出精确 required 字段与文件清单、以及「现有证据能否复用」的判定；若必须新跑，给出 180 分钟 Web 真新档采集与落盘脚本要求（交给 web-parity 执行）。
4. 更新报告 `reports/R114-01/agents/ci-r8-release-chain-2.md`；reply ≤12 行（#119 状态、自引用修复方案、web 证据判定、下一步）。
## 禁止
- 不发布、不占 AVD、不改游戏代码/证书。
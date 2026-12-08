# T-ci-r8-four-channel-preflight

- Goal：R114-01（发布 P1）
- Subagent：ci-r8（CI/发布；复用）
- 优先级：P1（发布前必须确认四渠道可用，不占 AVD）

## 已确认事实
- 30210001 candidate 已端到端 PASS：run 43735315296（APK `a12b5cd620280465805ec844ea9a8554277e51d87d769dde4120fa5db842da87`）、verify 43735739171；`delivery_tool_sha=db64a94e`。
- 还差 AVD acceptance.json（Lead 正在等长跑结束后执行）。

## 任务
1. 只读检查四渠道发布链路的**真实可达性与凭据状态**：GitHub Releases（token 权限）、OneDrive（rclone/graph 配置）、Google Drive、本地 SSH/SFTP（`publish_four_channels.py` / `pull_stable_release.py` 的期望配置）。
2. 明确哪些是「真实凭据缺失」、哪些是「CI 环境限制」；给出每渠道最小可执行验证命令（不实际上传、不改变远端状态），或说明为何不能在本机验证。
3. 检查 `release-unified` 的 dispatch 输入与前置条件（candidate/verify/acceptance pin/delivery_tool_sha/versionCode），列出 Lead 执行 release-gate 与 release 的精确命令序列。
4. 报告 `reports/R114-01/agents/ci-r8-four-channel-preflight.md`；reply ≤10 行（每渠道 PASS/BLOCKED+原因、命令序列）。
## 禁止
- 不发布、不上传、不改远端内容、不改游戏代码/环境/规则集、不占 AVD。
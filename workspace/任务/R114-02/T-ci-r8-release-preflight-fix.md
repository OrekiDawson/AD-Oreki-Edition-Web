# T-ci-r8-release-preflight-fix

- Goal：R114-02（发布 P0，修复正式发布链路）
- Subagent：ci-r8（复用）
- 优先级：P0

## 真实失败（release run 43758650223，publish job step 9 Prove real remote write and delete access）
- `publish_four_channels.py --preflight-write --channels github,onedrive,gdrive` 返回 2：
  1. **gdrive**：`rclone copyto ... gdrive:AD-Oreki-Edition/.oreki-write-probe-*.txt` → `googleapi: Error 403: Quota exceeded ... RATE_LIMIT_EXCEEDED`，consumer `projects/202264815644`（rclone 共享 client_id，且日志提示共享 client_id 2026 年内退役）。
  2. **github**：`gh api repos/$repo --jq .permissions.push` 返回非 true（GITHUB_TOKEN 安装令牌的 .permissions.push 常为 false，即使授予 contents:write）→ 误判“无 push 权限”。
- 步骤 1-8（rclone 安装、云凭据、候选下载、provenance、manifest 身份）均 PASS；候选/验收/签名链路无问题。

## 任务（最小、保持 fail-closed，不放宽门禁）
1. **GitHub 权限探针改为真实无害写探针**：用 `gh api -X POST repos/$repo/git/refs` 创建唯一临时 tag/ref（如 `refs/tags/oreki-preflight-<uuid>`，指向当前提交），成功后立即 `DELETE` 该 ref；失败即 PREFLIGHT FAIL。保留 `gh auth status` 检查。不得触碰 release tags/latest/历史。
2. **gdrive 写入探针加退避重试**：对 403 RATE_LIMIT_EXCEEDED（共享 client_id 配额）做 3 次尝试（间隔 15s/45s），仍失败才 FAIL 并如实报告该外部配额原因；同样在 `rclone_publish` 的 gdrive 上传路径对 RATE_LIMIT 做有限重试（保持“上传后回读远端大小”校验）。
3. 更新 `scripts/tests/test_delivery_preflight.py` 等测试（mock 新探针；覆盖 github 探针成功/失败、gdrive 重试后成功/仍失败），本机跑通；不修改门禁策略/验收/候选。
4. 中文 commit + PR + Required Checks；报告 `reports/R114-02/agents/ci-r8-release-preflight-fix.md`；reply ≤10 行。
## 禁止
- 不发布、不占 AVD、不改 acceptance/candidate/签名、不放宽 Required Checks、不手工旁路。
## 追加（04:53 Lead 实测）：gdrive 仍被共享 client_id 配额阻塞，需区分瞬时限流与真实权限错误
- 最新 release run 43759779738 仅在 step 9 preflight 失败：`gdrive: RATE_LIMIT/共享 client_id 配额限制（已退避重试 3 次）`；GitHub 探针已 PASS，其他步骤全 PASS。
- 本机同一 remote（无自定义 client_id，也是 rclone 共享 client_id）唯一名探针 **rc=0 成功** ⇒ 该 403 是**瞬时限流**，不是凭据/权限问题。
- 修复要求（保持发布最终 fail-closed，不绕过门禁）：
  1. preflight 的 gdrive：把「RATE_LIMIT/Quota」与「认证/权限」分开——前者重试 5 次（15/45/90/120/180s，约 7.5 分钟）后若仍限流，记录 **WARN（外部瞬时限流）并继续**，但**不得**跳过后续上传校验；后者（401/403 auth/insufficient permissions 等）仍立即 FAIL。
  2. 上传路径 gdrive：RATE_LIMIT 重试 6 次（15/45/90/120/180s），仍失败则 FAIL 并如实报「共享 client_id 配额」；上传成功仍需回读远端大小校验。
  3. 测试覆盖：限流 3 次后成功、限流耗尽→WARN、认证错误→FAIL、上传限流重试成功/耗尽。
  4. 更新报告；PR 由 Lead 合并后立即重跑 release（delivery_tool_sha 用修复后的新 main）。
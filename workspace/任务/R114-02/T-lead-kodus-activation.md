# R114-02 Kodus/Kody 备用代码审查系统接入

## Goal

完成三个 OrekiDawson 仓库的 Kodus/Kody 实际接入验证，保持自动审查关闭，确认手动审查与自定义规则的可用性。

## Scope

- `OrekiDawson/AD-Oreki-Edition-Android`
- `OrekiDawson/AD-Oreki-Edition-Web`
- `OrekiDawson/AD-Oreki-Knowledge`
- Kodus 官方文档、Kodus Workspace、GitHub App、BYOK 配置检查

## Constraints

- 不重复创建已合并 PR，不覆盖其他 Agent 工作树。
- 不修改 Android Candidate、AVD、180 分钟长跑、签名、发布或 Required Checks。
- 默认保持 automated review、Draft PR review、自动批准和自动 Request Changes 关闭。
- 不读取、记录或传播 API Key；凭证只能由用户在 Kodus 安全输入界面填写。
- 高峰时段不发起真实 AI Review；未满足余额阈值时不发起模型调用。

## Acceptance

- 官方配置格式与现有 `kodus-config.yml`、`.kody/rules/*.md` 已核对。
- 三个仓库的 App/Workspace/配置覆盖/规则/自动审查状态分别记录。
- 首次真实审查按时段与余额条件记录 PASS 或 NOT RUN。
- 结果落盘至 `reports/R114-02/agents/lead-kodus-activation.md`。

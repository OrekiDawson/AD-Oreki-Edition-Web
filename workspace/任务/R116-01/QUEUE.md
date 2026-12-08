# R116-01 任务队列（Lead 维护）

更新时间：2026-11-16 19:45（UTC+8）

| 任务 | 责任 | 状态 | 关键路径 | 备注 |
| --- | --- | --- | --- | --- |
| R115-01 180 分钟 verdict | Lead | DONE | reports/R115-01/avd-evidence/run-180min-fixed/ | FAIL：realities 卡 1 达 170 分钟，无崩溃 |
| Android P0 修复 | Lead | DONE | PR #158 已合并，main 386fd09b | crunch 误判 + 首现实门禁 + Bot 意见 |
| 真新档定向回归 | Lead | PASS（部分） | reports/R116-01/fix-verify/ | 首永恒 400.6s；首现实 641.7s；reality 后 IP 增速约 30 倍 |
| candidate 构建 | CI | DONE | run 43857877145 | 构建/签名成功，artifact ad-oreki-candidate 60.6MB |
| candidate APK 下载 | Lead | RUNNING | reports/R116-01/candidate/ | 网络慢，约 60MB |
| 180 分钟真新档长跑 | Lead（AVD 独占） | READY | reports/R116-01/scripts/run_180min.py | candidate APK 到位后立即启动 |
| AVD 阶段门禁验收 | Lead | READY（长跑前/后） | 需提交 acceptance.json | 用于 Release Gate |
| Web PR #47 | web-ci | DONE（已合并） | Web main bf912d40 | Node checks PASS |
| Web 首永恒对齐 | web-parity | DONE（已合并） | PR #49，Web main 10d7ec44 | Node 146 + Playwright 定向 PASS |
| Web 生产部署 | Lead | BLOCKED | run 43859310405 | web-production 环境缺 PAGES_DEPLOY_TOKEN（用户侧一次性设置） |
| Web Audit 首次真实触发 | — | NOT RUN | — | PR #49 合并后未触发新的 pull_request_target（main 已含 workflow，下次 PR 验证） |
| Release Gate + 四渠道 | Lead | BLOCKED | 需 180 分钟 PASS + verify + acceptance | — |

## 阻塞与设置项

- Web 部署：`web-production` 环境需要 secret `PAGES_DEPLOY_TOKEN`（GitHub App token，具 Pages Actions:write 与 Pages:write）。Lead 无该凭据，需仓库所有者一次性设置。
- Android 发布：需要 180 分钟真新档 PASS + 独立 verify + acceptance.json（pinned commit）。

## 余额与时段

- 2026-11-16 18:43 实测 CNY 91.08（>¥10）。
- 当前为周一 19:45，低谷窗口，可继续。
# R116-01 动态任务队列（Lead 唯一写入）

更新时间：2026-11-16 22:46（UTC+8）

| ID | 优先级 | 状态 | 负责人 | 文件归属 | 依赖 | 独占资源 | 最近结果 / 下一步 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A-P0-R115-VERDICT | P0 | DONE | Lead | reports/R115-01 | — | AVD | FAIL |
| A-P0-FIX-CHAIN | P0 | DONE | Lead | OrekiCrunchPolicy/RealityPacing | — | 构建 | PR #158/#160/#161/#162 已合并 main f178a21e |
| A-P0-CANDIDATE | P0 | DONE | CI | run 43874504725 | — | 签名 | APK SHA 60e0b5ae…（30210002） |
| A-P0-RUN-180MIN | P0 | **FAIL_EARLY** | Lead | reports/R116-01/avd-evidence/run-180min-30210002/ | — | AVD | 运行 3060s 后按证据终止；verdict.json=FAIL_EARLY |
| A-P0-ISSUE-163 | P0 | OPEN | Lead | GitHub Issue #163 | — | — | 记录「不受控高频坍缩 + 自动永恒未解锁」根因与证据 |
| A-P0-NEXT-FIX | P0 | READY（下轮） | 待派发 | OrekiCrunchPolicy / OrekiStageAuto | Issue #163 | 构建/AVD | 定位 resume 一帧内 autobuyer 追补；自动永恒升级购买 |
| A-P0-RELEASE | P0 | BLOCKED | Lead | — | 180 分钟 PASS | 发布 | 本轮不发布 |
| W-P1-ALL | P1 | DONE | web-ci/web-parity | web 仓 | — | — | PR #47/#49/#50 已合并；oreki.net 已部署 8bac6b9c 并核对 |
| R-RULES | P1 | DONE | Lead | AGENTS.md / .agent-runtime | — | — | 第 21-27 节 + MULTI_AGENT_RULES 第十二至十八节 |
| F-P2-FACTS | P2 | DONE | facts-agent | docs/facts | — | — | PR #161 |

## 阻塞
- Android 180 分钟未达标（Issue #163），发布 BLOCKED。
- Kody 无稳定 Required Check（Agent 流程约束）。

## 下一步（下轮）
1. 定位 resume 帧内 autobuyer 追补导致的高频坍缩（Issue #163）。
2. 首次永恒阶段购买自动永恒升级 / reality 后托管恢复。
3. 定向验证 IP 增速（10 分钟窗口）→ 通过后重建 candidate → 180 分钟长跑。
4. 长跑 PASS 后走 acceptance/verify/release gate/四渠道。

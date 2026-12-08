# T-web-parity-pages-deploy

- Goal：R114-02（Web 部署与线上验收 P1）
- Subagent：web-parity（复用）
- 优先级：P1（不占 AVD，不影响 Android 发布链）

## 已确认事实
- Web main = fffd66fb4569068c52dc2f9ac60624c83c6cc1d1（含 R114 #42 门禁修复）；Web 发布级 180 分钟真新档已 PASS（32.2 分钟，evidence commit 48c81dd0 已为 main 祖先）。
- oreki.net 现为既有 Pages 部署（`web/_deploy/site/` 为部署副本，不作为源码入口）。

## 任务
1. 按现有 Pages 流程把 Web main（fffd66f）部署到 oreki.net（使用仓库既有部署脚本/流程；不动 Android AVD/长跑）。
2. 线上验收：Chromium 手机视口 412×915 打开 https://oreki.net，确认（a）线上 commit/资源版本对应 fffd66f，（b）游戏可加载、开始新档、关键页面可达，（c）console 无新增错误（记录既有 gtag/CSP 告警为已知）。
3. 记录部署前后 commit、资源 URL、截图和 SHA/ETag；发现真实差异或部署失败如实标 FAIL/BLOCKED，不伪造。
4. 结果写 `reports/R114-02/agents/web-parity-pages-deploy.md`；reply ≤10 行。
## 禁止
- 不改游戏源码（除非发现部署阻断级缺陷，需先报告 Lead）；不改 Android 仓库；不占 AVD/签名/发布环境；不做桌面专用验收。
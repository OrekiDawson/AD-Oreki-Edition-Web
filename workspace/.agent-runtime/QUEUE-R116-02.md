# R116-02 动态任务队列（Lead 唯一写入）

更新时间：2026-11-17 02:50（UTC+8）

| ID | 优先级 | 状态 | 负责人 | 结果 |
| --- | --- | --- | --- | --- |
| R116-02-01 | P0 | BLOCKED（待 3.21 语义核对） | Lead | PR #169 head 6471fcf3；Kody 20+ 条意见（含自我修正）全部处理、0 线程；新包 8d1c51ac 真新档首现实后 600s IP 仅 e77.7；诊断：break-empty 覆盖 600s→1s、mode=AMOUNT/amount=10^2.3e8、hold 判据读值异常。下一步需在官方 3.21 包核对 infinityPoints 读取、bigCrunch mode/amount/time、breakUpgradeBits |
| R116-02-02 | P1 | DONE（Web）/ PARTIAL | web-parity | PR #57 已合并（Web main 56e6cf21）并部署（deployment.json=56e6cf21，线上脚本含 hostingTick）；Node 16/13/25 + Playwright 3+5 全过；未托管 mode/数量、Android 未同步、180min NOT RUN |
| R116-02-06 | P0 | DONE（核查） | web-ci | Kody 不能作可靠 Required Check（skipped 视为通过、15/21 skipped、不保证最新 HEAD 有 Check、success 不代表无 critical）；已写入 #165 并给自建门禁方案 |
| FACTS-R116-02 | P2 | WAITING_KODY | Lead | PR #170 head ead8045b：2 条 Kody 文档意见已修并 resolve（0 线程）、治理 PASS、CI/Kody pending |
| LONG-RUN-SCRIPT | P0 | DONE | Lead | 修复 3 bug（不装 APK、install 走 sh、返回值类型），现记录 install 与 lastUpdateTime |
| WEB-DEPLOY | P1 | DONE | Lead | run 43929462178 success；oreki.net deployment.json=56e6cf21；smart-executor 含 hostingTick |

## 关键事实
- Web 生产：56e6cf21（已上线验证）。
- Android 公开最新：30210001（未变）。
- 余额：¥105.99。

## 下一步
1. 等 Kody 对 PR #170 ead8045b 审查完成后合并。
2. Android：先在官方 3.21 包逐字段核对三项语义，再改代码；避免继续凭推断迭代。
3. 核对完成后重跑真新档定向验证 → 180 分钟长跑。
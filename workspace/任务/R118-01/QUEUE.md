# R118-01 动态任务队列（收口状态）

- Goal：R118-01
- 启动：2026-11-19 01:16（Asia/Singapore）
- 收口复核：2026-11-19 04:52

| 编号 | 任务 | 负责人 | 状态 |
|---|---|---|---|
| R118-01-01a | Android PR #179 坍缩所有权、冷启动与同 Tick 暂停回归修复 | Lead | DONE：MERGED `1526a8be0`；最终 HEAD `c2669c4f8` CI 全绿；单测 9/9 PASS；AVD NOT RUN |
| R118-01-02a | Web 手机 Chromium 新档阶段门禁、GA 移除与首现实 | Lead | DONE：PR #68/#70/#72/#73 全部 MERGED；全新存档首现实 PASS（首永恒 86s、首现实 6m17s、9 项门禁全 PASS）；线上 `b87cfe18` 完整路径 PASS（6m41s） |
| R118-01-03a | Android CI、Kody 与合并门禁 | Lead | DONE：Kody BYOK SKIPPED=NOT RUN；规则 PR #8 已合并，替代门禁生效 |
| R118-01-04a | AGP 9.5.1/R8 增量核验 | Lead | PARTIAL：r8off AGP 构建 PASS；R8 ON 全量验收未做 |
| R118-01-05a | 新档 180 分钟真实墙钟通关 | Lead | **NOT RUN**：无 Web 全流程长跑 harness；首现实 6m17s 作为下一轮基线 |
| R118-01-06a | Android 四渠道稳定版交付 | Lead | **BLOCKED**：无合格 AVD/真机验收；APK 候选已核实但未安装运行 |
| R118-01-07a | Android PR #179 定向复核（替代 Kody） | Lead | DONE：报告 `reports/R118-01/agents/android-independent-review.md`；两次独立 Subagent 被环境终止，已记录“非第三方独立”限制 |
| R118-01-08a | Kody 付费审查暂停与替代门禁规则修订 | Lead | DONE：Workspace PR #8 MERGED `db038aa` |
| R118-01-09a | Android 仓同步替代合并门禁 | Lead | DONE：PR #182 MERGED `f131fe2` |
| R118-01-10a | Web 仓同步替代合并门禁 | Lead | DONE：PR #67 MERGED `344a065` |
| R118-01-11a | 陈旧规则 PR 清理 | Lead | DONE：Android #177/#178、Web #63/#64 已注明原因关闭 |
| R118-01-12a | Web GA 接线移除 | Lead | DONE：PR #68 MERGED `d247371`；CI 含 Mobile Chromium smoke 全绿 |
| R118-01-13a | Web 读档后自动永恒所有权/EC 死锁修复（#69） | Lead | DONE：PR #70 MERGED `2d8fc86`；载入例外实测 et 5→113、EC 恢复推进 |
| R118-01-14a | Web 线上部署验证（GA + 阶段门禁 + EC 修复） | Lead | DONE：`b87cfe18` 已部署；线上全新存档到首现实 PASS（6m41s、错误 0） |
| R118-01-15a | Web 首现实阻塞定位与修复 | Lead | DONE：PR #73 MERGED `b87cfe18`（自动永恒 EC 入口 hold + 维度自动器逐层启用）；失败存档首现实 PASS；PR #71 已关闭（被取代） |
| R118-01-16a | Web P0 回归：`userClosed` 误判导致 et 恒 5 | Lead | DONE：PR #72 MERGED `dd6725f`；174 项检查 PASS；线上验证 PASS |

## 当前真实状态（2026-11-19 04:52 +08）

- **费用/门禁**：DeepSeek 余额 CNY 71.24；未新增付费审查。Kody 付费审查暂停；所有 Kody 结果记为 `KODY NOT RUN`，未冒充 PASS。
- **Android**：PR #179 MERGED `1526a8be0`（最终 HEAD `c2669c4f8`）；CI 全绿；单测 9/9；构建契约 5 项 + selftest 15 条 PASS。最新 main APK 候选 `2aad9a64…11b33`（versionCode `30210002`、证书 `95960bce…3197`、DEX 含 P1 标记）已独立核实；**安装/AVD NOT RUN**，四渠道发布 BLOCKED。
- **Web 已合并**：GA 移除 #68（`d247371`）、读档所有权 #70（`2d8fc86`）、`userClosed` hotfix #72（`dd6725f`）、EC 入口 hold + 维度逐层托管 #73（`b87cfe18`）。PR #71 已关闭（被 #73 取代）。
- **Web 真实运行**：
  - 本地全新存档：首永恒 86s、首现实 **6m17s**，9 项门禁全 PASS、12 EC ×5、膨胀研究全买、`realities=5`/`glyphs`、错误 0。
  - 线上 `oreki.net @ b87cfe18`：首永恒 111s、首现实 **6m41s**，9 项门禁全 PASS、错误 0。
  - 修复前失败存档：PR #73 后 EC3/首现实 PASS（`realities=5`）。
- **未完成**：
  - **180 分钟完整通关 NOT RUN**；需要 Web 全流程长跑 harness 与真实新档完整跑次。
  - Android AVD/真机 BLOCKED（宿主无 `/dev/kvm`）。
- **证据索引**：`reports/R118-01/R118-01-report.md`、`reports/R118-01/evidence/`（web、web-fix2、web-prefix/2/3、web-ec3*、web-cont4、web-fresh-fixed、web-online、web-online-full 等）。

# R133 Web：速度模式整合与首次现实后诊断

## 结论

本分支从 R132 已验证玩法基线 `6b1bb9f` 建立，只移植 Web 游戏速度双模式，不重新引入旧玩法树。阶段自动保留 R132 实测的 `48× → 500× → 70× → 7× → 3000×` 顺序；手动固定可在 `1×～100000×` 内保存并跨刷新保持。动态停滞升档已退役。

首次现实后的长耗时已有证据定位，但本轮没有提交缺少收益证明的玩法修复。真实运行不是永久死锁，第二次现实、EC8 和持续资源增长均发生。当前主要代价是 Reality 会按原版规则清空 EC、时间研究、Break/EP/永恒层，随后自动化真实重建研究、EC1–EC12、DS1/DS6 链。现有直接证据不足以证明可安全跳过其中任一真实结算。

## 代码变化

- `src/core/speed-config.js`：新增互斥的 `stage` / `manual` 模式、旧键迁移、阶段跟随、手动值持久化和模拟冻结语义。
- `OptionsGameplayTab.js`、`oreki.css`：设置页增加「阶段自动」与「手动固定」两个显式按钮，显示当前模式。
- 游戏内教程源 JSON 与生成物：序言和附录 F 改为真实五阶段双模式说明。
- `web-smoke.spec.mjs`：覆盖阶段常量、刷新、恢复默认、旧配置迁移、存档导入不覆盖速度设置。
- `check_speed_stage.mjs`、`check_game_pace.mjs`：固定五阶段、双模式和教程一致性。

## R132 实测基线

来源：`网页端-r132-integration@6b1bb9f` 的 `reports/R132/web-full-7x/`。

| 里程碑 | 真实墙钟 |
|---|---:|
| 首次无限 | 192.4 s |
| Break | 864.0 s |
| 首次永恒 | 1876.5 s |
| 首次现实 | 4413.9 s |
| 第二次现实 | 7533.7 s |

该次完整跑次最终为 `RUNTIME-ERROR`，原因是 Chromium 先关闭、`page.evaluate` 无法读取最终状态，不能作为五项门禁通过证据。五项正式门禁均为 `NOT RUN`。

## 首次现实后证据

来源：`网页端-r132/reports/R132/post-reality-root-cause/`，以及同目录下只读的 `live-7x-samples.jsonl`、真实首次现实后存档和 EC 观测。

- 首次现实后 45 分钟仍为 `realities=1`，第二次现实在 `7533.7s`，间隔约 `3119.8s`（52 分钟）。
- 隔离真实存档中 EC1 从 0 推进到 4，时间研究从 0 推进到 22，`eternity` 持续返回真实购买/EC 动作。
- 全程没有 page/console error 或连续性断点。
- `celestial stage=1` 是 Effarig 的 Infinity 阶段标签，`holdReality=false`；executor 的 `reality` 空返回是前置未满足时的合法 no-op。
- 在 89 分钟截图里 EC1 已完成 5/5；在 112 分钟截图里 EC9 为 2/5；127.5 分钟第二次现实后 EC1 再次从 0 重打。这证明进度在 EC 链中移动，同时 Reality 会清空并重建该链。

## 已排除或不可直接采用的方向

- 外层 `break=false` 时继续 eternity：R132 已做真实存档 A/B，240 秒内 Eternity、EP、EC 与基线无可测差异，已撤回。
- 在 `shouldReality()` 里增加「EC 未完成就等待」：历史真实 A/B 显示会形成 60～100 秒的现实间隔并把 RM 增长砍半，已有文档明确禁止再次采用。
- 简单放大倍率：会压缩挑战和阶段内容，不能作为有证据的根因修复。

## 关键测量修正

R132 的首次现实后采样从 `3000×` 很快升到 `6000×`。这是当时仍存在的动态停滞控制器每次 ×2 的结果，不是 `3000×` 阶段值本身。R133 双模式会保持 `3000×`。因此，R132 现实后 52 分钟不能直接当成 R133 同条件耗时；必须先做相同真实存档的 A/B 短程比较，再决定是否调整阶段速度或自动化。

## 实际验证

通过：

- `node scripts/check_speed_stage.mjs`
- `node scripts/check_game_pace.mjs`
- `node scripts/check_stage_gate.mjs`（18 项）
- `node scripts/check_eternity_gate.mjs`（252 项）
- `node scripts/check_managed_autobuyer_state.mjs`（29 PASS）
- `node scripts/validate_tutorial.mjs --stats`（2142/2142）
- `node --test scripts/tests/test_web_full_run_policy.mjs`

浏览器测试受阻：

- `node serve.mjs 8080`：`listen EPERM 127.0.0.1:8080`。
- Playwright Chromium 启动：`sandbox_host_linux.cc` 报 `shutdown: 不允许的操作`。
- 因此 `.github/tests/web-smoke.spec.mjs` 已更新但本沙箱未执行，需要主 Agent 在有监听与 Chromium 权限的外部运行器执行。

## 下一步

1. 主 Agent 运行移动 Chromium `web-smoke`，核对双模式 UI、刷新、迁移和存档导入。
2. 用同一真实首次现实后存档，对 `6b1bb9f`（动态 `3000→6000×`）与本分支（固定 `3000×`）做至少 10 分钟只读 A/B，比较 EC 完成、时间研究和 executor 真实动作。
3. 只有 A/B 显示明确瓶颈且修复不绕过原版挑战/结算时，再做定向代码修改并重启完整真实新档。

# R134 Web 首次 Reality 后天神链停滞修复

## 根因

R133 新档 `web-fresh-c8917cc` 在首次 Reality 后到达 8 次 Reality、EC 全零、RM 已到
`1e1300` 硬上限，随后长期只在原缺口径的挑战循环里推进。检查点加载当前源码后，RU17/RU19
可由已有修复达到，并能解锁成就 147 与特蕾莎；真正的新阻塞发生在特蕾莎之后：

- `OrekiCelestialAutomation` 仍按逐帧模式的 `100ms` 上限积分浇注时间，而统一调度器约每
  10 秒才调用一次 `celestial`，导致每拍只累计 0.1 秒，合法浇注慢约 100 倍。
- 同时 `priorityHint` 固定排在全部饥饿任务之前。`eternity` / `eternityReset` 交替成为
  hint 时不会触发“同一任务不得连续两拍优先”，会持续抢占唯一真实动作名额，`celestial`
  长期得不到服务。

## 修复

- 特蕾莎浇注改为读取实际经过的真实时间，正常调度间隔完整计入；单次最多 60 秒，
  防止后台暂停后补算离线时间。
- 调度排序中加入严重饥饿层：连续 4 个尝试序号未得到机会的任务先于 `priorityHint`
  轮转；普通 hint 的结算及时性保持不变。
- 定向回归覆盖 10 秒调度下的真实浇注积分，以及交替 hint 不再永久饿死 `celestial`。

## 验证

- 修复前 HEAD：`fb3112a57f1a8bb36f746e02c6e7b8be71263ebe`。
- `node scripts/test-scheduler-beat.mjs`：28 项检查，0 失败，退出码 0。
- `node scripts/test-scheduler-period.mjs`：19 项检查，0 失败，退出码 0。
- `node scripts/tests/test_executor_priority.mjs`：1 项测试，0 失败，退出码 0。
- 两个修改的业务模块 `node --check` 与 `git diff --check`：退出码 0。
- 无头 Chromium 加载 R133 `38-运行结束` 检查点：
  - 40 秒：`allRU=true`、`a147=true`、特蕾莎解锁。
  - 60 秒：首次真实浇注 `100300225`，`celestial` 已服务 2 次。
  - 140 秒：浇注达到 `1e24`，`TeresaUnlocks.effarig=true`。
  - 全程 `pageErrors=[]`，自动化 `_lastError=""`。

完整状态序列见 `browser-closure.json`，逐命令完整 stdout/stderr、退出码与 HEAD
见 `scheduler-beat.log`、`scheduler-period.log`、`executor-priority.log`、
`syntax-celestial.log`、`syntax-executor.log`、`diff-check.log`。

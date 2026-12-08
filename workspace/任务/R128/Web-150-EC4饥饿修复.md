# Web #150 EC4 资源饥饿修复

> 状态：已结束，不再执行。PR #150 经真实源码复核确认“目标优先”与旧 1→12
> 遍历等价，且新增提前返回会破坏已满关 respec，因此按 `SUPERSEDED` 关闭；
> 后续必须先用真实 EC 状态复现具体入口阻塞，再提交带失败旧代码回归的新任务。

## Owner

`web_150_ec_starvation`，继承 R128。

## 目标

推进 Web #150 / EC4 资源门槛与目标饥饿修复，保持真实生产逻辑、合法资源与存档，不使用墙钟解锁或伪造结算。

## 工作边界

- 使用 `/home/oreki/AD-Oreki-Edition/工作树/web/r127-ec4-fallback`，分支 `r127/web-ec4-fallback`。
- 不修改 Android 工作树、Wiki、Pages 或线上部署。
- 仅执行 Web 定向测试；Playwright/Chromium 长跑经 `/usr/local/bin/ad-oreki-heavy`，禁止与 AVD 并发。
- 发布冻结继续有效，不部署 Web。

## 执行

1. 读取 Workspace/Web 最新规则、R128 任务书、Web #150、对应 PR 当前 HEAD、CI、Review Threads。
2. 复现 EC4 目标或资源饥饿，定位生产调用链，做最小 Kotlin/JS 业务修复；不得直接写完成位。
3. 运行定向 Node/Playwright 测试，记录真实结果；可安全闭环时提交中文 Commit 并 Push。不手动触发 Kody，不合并。
4. 若现有 `r126/web-ec4-deadlock` 的冲突探针仍是必要条件，只读取证据，不抢占该脏工作树。

## 结果

写入 `reports/R128/agents/web-150-ec4-starvation.md`，包含修改、Commit/PR、测试、资源/存档证据、PASS/FAIL/BLOCKED/NOT RUN 和下一动作。

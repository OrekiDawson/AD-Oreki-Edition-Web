# T-econ-analyst-ec-tree-verify

- Goal：R114-01（P0 经济链/终局）
- Subagent：econ-analyst（游戏经济与终局链路分析；Kotlin 业务在独立 worktree）
- 优先级：P0

## 已确认事实
- 首阻塞：EC10/11/12 永不完成（树每永恒清空+无备树期暂停）；PR #107 已实现备树状态机（编译 PASS，AVD NOT RUN）。
- 最终 180 分钟跑次于 22:04:55 开始，预计 01:04:55 结束，AVD 独占，期间禁止 adb/安装。

## 允许改动
- 仅 `worktrees/android/ec-tree`（分支 r114-01/ec-tree）内 Kotlin 文件；禁止改其它工作树/生产 main/AVD。
## 禁止改动
- 禁止 adb/AVD 操作；禁止改 Smali/Java 业务；禁止写存档字段或伪造资源。

## 实施要求
1. 长跑结束后与 Lead 一起做 AVD 单变量验证：全新档 20–30 分钟，观察 `OREKI_EC_AUTO` 备树期日志、`OREKI_DIL_STUDIES` DS1 分项、`OREKI_ET_GATE` reason；记录是否出现 EC10 进入/完成。
2. 若验证失败：依据日志最小修正（不改设计方向），重新编译 + 重新验证。
3. 通过后由 Lead 合并 PR #107 并重建候选 APK。

## 最小验证
kotlinc + `scripts/build_kotlin.py --verify-abi` + AVD 真跑日志（PASS/FAIL/NOT RUN 明确）。
## 交付物与完成标准
报告 `reports/R114-01/agents/econ-analyst-ec-tree-verify.md`（日志片段、判定、剩余风险）；Lead 验收后决定合并。
## 追加（22:45，Lead 复核你的基线发现后）
你指出 EC10/11/12 本来就能进入（START 23/23/12）、DS1 本来就能买（BUY id=1 ×12），因此 #107 的前提被证伪。
请在同一 worktree/分支上继续回答并给出最小修正（仍只读+独立分支，不碰 AVD）：
1. 从旧跑次日志精确重建一次 EC10 生命周期：`START id=10` 之后依次出现什么（是否 `OREKI_EC_AUTO` 进入、是否被 eternity/reality 打断、是否 timeout、是否 `SETTLE`/`RESPEC` 反复、最终为什么 completions 不 +1）。给出连续日志片段（时间序）。
2. 判定真实首阻塞：是 (a) EC 运行中被打断（auto-eternity/reality 抢先）、(b) EC 完成条件所需的资源/树不满足导致跑不完、(c) 完成判定/计数写入路径未绑定，还是 (d) 其它。用日志与 smali 证据分级 CONFIRMED/INFERRED。
3. 评估 PR #107 现有机制（备树期暂停真实永恒 + 批量买 + respec）是否**实际**能解决该阻塞：若不能，说明应改的设计（例如 EC 运行期暂停自动 Reality/自动永恒、或完成判定补绑定），给出最小 diff 方案；若需要改 Smali 则明确不可行并给 Kotlin 替代。
4. 结论写入同一报告文件（`reports/R114-01/agents/econ-analyst-ec-tree-verify.md` 追加 §A），并在 reply 中给：真实首阻塞类别、关键日志行号、#107 是否仍有效、建议下一步。

## §B 追加（22:50，Lead 决策：实施真正首阻塞修复）
依据你的 §A 结论（首阻塞 = Reality 清零 EC 完成数 + DS6 与 IU25 之间的 Reality 结算窗口竞争），Lead 决策：
1. **保留 #107 作为前置效率改动**（不改其范围），但不得标为 credits 修复。
2. **新增实现（同 worktree/branch r114-01/ec-tree，Kotlin only）**：
   - `OrekiRealityPacing` 增加 `addHold/removeHold` **多 hold 组合**（当前单槽位会被 Laitela 覆盖）。
   - 新 `ds1-window` hold：条件 =（EC11 与 EC12 各满 5 次）或（DS6 已买且 IU25 未买）；触发时压住自动 Reality；释放条件 = IU25 买到 / 条件消失 / **180s 硬上限**；释放必须移除自己的 hold，不误清其它 hold。
   - 日志：`OREKI_REALITY_HOLD ds1-window start/end reason=`（限频），并可被 `ec_tree_verify_scan.py` 的 C9/C10 判读。
3. 约束：不写存档字段、不伪造资源/解锁、不改变原版 Reality 结算语义；异常 fail-open 释放。
4. 验证：kotlinc 全量编译 EXIT=0 + `scripts/build_kotlin.py --verify-abi` EXIT=0 + 单测/诊断；AVD 真跑仍 NOT RUN（等 01:05 长跑结束、构建含改动的 APK 后由 Lead 统一验证）。
5. 交付：push 到 `r114-01/ec-tree`（或拆分 PR，由你判断更清晰的方式并在 PR 描述说明），更新报告 `reports/R114-01/agents/econ-analyst-ec-tree-verify.md` §B；reply ≤10 行。

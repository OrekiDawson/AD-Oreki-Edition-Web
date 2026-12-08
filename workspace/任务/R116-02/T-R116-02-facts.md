# T-R116-02-facts（R116-02 事实记录）

- Goal：R116-02；任务：事实归档
- Subagent：facts-agent（复用）

## 目标
把 R116-02-01 的已确认根因与验证数据写入 Android 事实库（`docs/facts/`），遵循事实库治理（结论+证据等级+出处，不写过程日志）。

## 必读
- `docs/FACTS.md` 索引与 `docs/facts/` 现有主题。
- Issue #163 最新评论（根因三条、修复、验证数据表）。
- PR #169 描述与评论（Kody critical 处理）。

## 写入内容（建议位置：`docs/facts/game/reality.md` 或 `eternity.md`，按现有结构）
1. Reality 后坍缩节奏根因：TIME 模式 vs R114 AMOUNT 模式；hold/ip-ready 300ms 抖动；60s 窗口 maxAM≈e1050。
2. 修复项与 commit（8306afc9）。
3. 验证数据表（真新档首现实后 IP 曲线）。
4. 标注 `[实测]`/`[读码]`/`推断`，并给 Issue/PR 链接。

## 禁止
- 不改游戏代码、不占 AVD、不写过程日志或原始 logcat。
- 不新建第二事实文件；更新现有主题并保持索引可达。

## 交付
- 分支 + PR（引用 #163）。
- 报告：`reports/R116-02/agents/facts-agent.md`。
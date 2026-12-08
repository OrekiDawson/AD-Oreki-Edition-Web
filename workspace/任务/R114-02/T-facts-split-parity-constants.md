# T-facts-split-parity-constants

- Goal：R114-02（FACTS 治理 P2，不占 AVD）
- Subagent：facts-split（复用）
- 优先级：P2

## 输入（必读）
- `reports/R114-02/agents/android-logic-hunter-parity-constants.md`（14 项常量对账，file:line 证据）。
- 更新后矩阵：`reports/R114-01/web/consistency-matrix.md`（§1 第 4 行 DIFF（仅 V 阈值））。

## 任务
1. 新增/更新事实（release/game 相关主题）：
   - **V 阈值 DIFF（CONFIRMED）**：Web 60/1e30/1e20000 vs Android 10000/1e320/1e320000；Android 补丁 `build_mod.py:7094-7112` shape 不匹配、`build.log:165` 暂缓，APK 级实测见 R114-01 报告。
   - **IU25 成本 5e9 EQUIVALENT**、**EC 门槛除数 100 EQUIVALENT**（含生效窗口）等 8 项 EQUIVALENT 结论（合并为一条「双端常量对账」事实，附证据文件）。
   - **UNKNOWN 2 项**：EC12 限时口径（变速累计 vs 倍率反推）、RU 一次性成本 /1000（Android 未见实现、base 成本未逐字段取证）——标 UNKNOWN 不得写 PASS。
2. **修正陈旧文档/事实**：`docs/facts/game/reality.md` 的 V 阈值描述若与实测不符→更正并标 SUPERSEDED 链接；`OrekiImCapScale.kt:15`/`build.log:168` 注释 ×300 与实测 3000 不符属代码注释陈旧，仅在事实库记录不得改代码（代码注释由后续闭包处理）。
3. 遵守 Facts 治理：根索引 ≤400 行、主题 ≤1200、ID 唯一、LF；跑 `scripts/check_facts_governance.py` 与相关单测。
4. 交付：分支+中文 commit+PR（不合并）+报告 `reports/R114-02/agents/facts-split-parity-constants.md`；reply ≤8 行。
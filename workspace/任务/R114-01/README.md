# R114-01 任务派发文件（文件交接规范）

每个 Subagent 任务必须先落盘为 `tasks/R114-01/T-<agent>-<slug>.md`，再由 Lead 用 send_message 只发路径；
执行结果写到 `reports/R114-01/agents/<agent>-<slug>.md`（或任务文件指定的路径）。

字段：所属 Goal/编号、Subagent 与职责、目标与优先级、已确认事实、必读资料、允许/禁止改动、资源边界、实施要求、最小验证、交付物、完成标准、结果路径。
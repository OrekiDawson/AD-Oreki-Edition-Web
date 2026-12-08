# R117-01-04b：R8 ON 路径可复现化 + 构建并发安全 + 准备 AVD 验收

- 所属 Goal：R117-01
- 负责人：agp-r8（复用）
- 工作树：`/home/oreki/AD-Oreki-Edition/工作树/android/r117-agp`（分支 `r117-01/agp-r8`）
- 优先级：P2（构建链），但与 P0/P1 并行、不抢 AVD
- AVD：**当前由 android-fix 占用**；需要时向 Lead 申请

## 你上一任务的已确认结论（不要重复验证）
- AGP R8 OFF 可构建（修好 work/keys 链接后）；APK 6e07d432…，81,586,755 B。
- R8 ON 用原 pinned jar 必然失败：22 个 `android/**` 平台同名桩类导致 `Library class ... implements program class` 类错误；用既有 `r109_filter_program_jar.py` 过滤后构建 PASS（APK 75,293,153 B，1 DEX，mapping 存在）。
- 并发构建会互杀：`r109_build_ab.sh` 清理“本次新出现守护进程”的逻辑会终止其它构建的 Gradle daemon。

## 任务
1. **并发安全（先做，风险最低）**：修 `scripts/agp/r109_build_ab.sh` 的 daemon 清理逻辑，使之只回收本次调用自己创建的守护进程（例如用独立 `GRADLE_USER_HOME` 或记录 PID 精确回收），不得误杀其它并发构建。给出修改前后对照证据（两个并发构建均成功的日志）。
2. **R8 ON 可复现**：把“过滤 22 个平台桩类”的步骤固化为脚本选项/独立脚本（复用 `r109_filter_program_jar.py`，保留输入/输出 SHA 与过滤报告），使 `--variant on` 能从 pinned jar 一步得到可构建输入；不改变 R8 OFF 正式路径，不把 R8 ON 设为默认。
3. **新鲜工作树自举**：新增最小脚本（如 `scripts/agp/link_local_inputs.sh`）把 `work/`、`keys/` 链接到本机共享资产，并在缺失时 fail-closed 提示；不得复制 404 MB 解码树，不得把 keys 入库。
4. **AVD 验收计划**：写清 R8 ON APK 上 AVD 的最小运行验收清单（安装/冷启动/首无限/读档/自动化），等 Lead 放行 AVD 后执行；本轮若拿不到 AVD，状态记 NOT RUN。

## 边界
- 只改构建脚本/工具；不改业务 Kotlin；不合并 PR；不占 AVD（未放行前）。
- 构建串行执行：同一时间本机只跑一个 Gradle 构建（已有 AVD 占用时注意负载）。
- commit 用简体中文，push 到 `r117-01/agp-r8`，**不开 PR**（由 Lead 决定）。

## 交付
更新 `/home/oreki/AD-Oreki-Edition/reports/R117-01/agents/agp-r8.md`（或新增 -b 段）：改动、并发对照日志、R8 ON 一键命令与产物 SHA、自举脚本用法、AVD 验收清单、PASS/FAIL/BLOCKED/NOT RUN。

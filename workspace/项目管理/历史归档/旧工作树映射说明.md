# Worktree 与根目录映射（R110-01 目录整理）

> 本表记录 2026-11-14 目录整理前后的事实路径。历史报告/交接中的旧路径属于当时事实，不改写；以本表为准。

## 1. 根目录变化

整理前根目录（节选）：大量 _wt_* 开发工作树（21 个，约 13 GB）、build/、test-results/、work/、environment/、shared/、docs/、tasks/、reports/、handoff/、archive/、skills/、.agents/、.codex-attachments/、.workbuddy/、.tmp/、package.json、各规则与事实文件、正式工程目录 android/、web/、frame-observer/。

整理后根目录：android/、web/、frame-observer/、worktrees/（android、web、pages）、docs/、tasks/、reports/、handoff/、archive/、scripts/、shared/、environment/、work/、build/、test-results/、skills/、.agents/、.codex-attachments/、.workbuddy/、.tmp/、skills-lock.json、package.json、AGENTS.md、FACTS.md、README.md、RULES_INDEX.md、PROJECT_PAUSED.md、WEB_ANDROID_DIFFERENCES.md；根目录不再有 _wt_* 目录。

## 2. Git Worktree 迁移清单

### Android 仓库（android/AD_Oreki_Edition_Android）

| 旧路径 | 新路径 | 分支 | HEAD | 迁移前脏文件 |
| --- | --- | --- | --- | --- |
| _wt_android_actions | worktrees/android/actions | ci/r108-android-actions-vnext | 541412d6 | 0 |
| _wt_android_ci | worktrees/android/ci | ci/r108-android-p0-fix | 61e0b407 | 0 |
| _wt_android_mainfix | worktrees/android/mainfix | ci/r108-android-main-p0 | efa11d33 | 0 |
| _wt_android_r8 | worktrees/android/r8 | experiment/r108-r8-android | b5e24b25 | 0 |
| _wt_android_r8_avd_evidence | worktrees/android/r8-avd-evidence | experiment/r108-r8-avd-evidence | 4b7300f0 | 0 |
| _wt_android_r8_followup | worktrees/android/r8-followup | experiment/r108-r8-evidence | d0b50024 | 0 |
| _wt_android_r8_fullgame | worktrees/android/r8-fullgame | experiment/r108-r8-fullgame | d3b58fe2 | 3（已保留） |
| _wt_android_zh | worktrees/android/zh | ci/r108-zh-android | 655a4c94 | 0 |
| _wt_r109_build | worktrees/android/r109-build | r109-01/agp-r8 | 15d33487 | 0 |
| _wt_r109_ci | worktrees/android/r109-ci | r109-01/ci-integration | e72fa87d | 0 |
| _wt_r109_endgame | worktrees/android/r109-endgame | r109-01/endgame | fe1f2f48 | 0 |
| _wt_r110_fix | worktrees/android/r110-fix | r110-01/teresa-hold-fix | cfae6c24 | 1（reports/r50 二进制换行产物，已保留） |
| （新增） | worktrees/android/r110-teresa-gate | r110-01/teresa-gate | 2d92c3d1（PR #46） | 0 |
| （新增） | worktrees/android/r110-docs | r110-01/docs-governance | 见 PR #47 | 0 |
| （新增） | worktrees/android/r112-ci-lint | r112-01/ci-actionlint-coverage | a833dd25（Android PR #70 已合并） | 0 |

### Web 仓库（web/AD-Oreki-Edition）

| 旧路径 | 新路径 | 分支 | HEAD | 迁移前脏文件 |
| --- | --- | --- | --- | --- |
| _wt_web_actions | worktrees/web/actions | ci/r108-web-actions-vnext | 89f3fd4d | 0 |
| _wt_web_ci | worktrees/web/ci | ci/r108-web-playwright-lock | da86271f | 0 |
| _wt_web_zh | worktrees/web/zh | ci/r108-zh-web | 95ec0d3b | 1（scripts/tests/__pycache__，已保留） |
| _wt_r109_web | worktrees/web/r109-web | r109-01/web-pages | 0adb5623 | 0 |
| web/_wt_deploy | worktrees/web/deploy | detached | 6e90edef | 0 |
| （新增） | worktrees/web/r110-docs | r110-01/docs-governance | 见 Web PR #28 | 0 |
| （新增） | worktrees/web/r112-web | r112-01/web-p1 | c77126f（Web PR #37，R112-01-W） | 0 |
| （新增） | worktrees/web/r112-web2 | r112-01/web-p1-2 | 4aa14a3（Web PR #38，R112-01-W2） | 0 |
| （新增） | worktrees/web/r113-web-p1 | r113-01/web-p1 | 6ab8125（Web PR #39，已合并到 Web main 2e024c45） | 0（node_modules 为本地安装，未跟踪） |
| （新增） | worktrees/android/r113-late-fixture | r113-01/late-fixture | 095ab9bb（PR #85 已合并 main cce940fe） | 0（已清理 worktree） |
| （新增） | worktrees/android/r113-a-batch-abi | r113-01/a-batch-abi | 59b96927（A 批协程 ABI 修复进行中） | 0（已清理 worktree，改在主检出构建） |

### Pages 仓库（OrekiDawson.github.io）

| 旧路径 | 新路径 | 分支 | HEAD | 备注 |
| --- | --- | --- | --- | --- |
| _wt_pages_ci（该仓库主检出） | worktrees/pages/repo | ci/r108-pages-live-smoke | c55a3e3b | 主仓库目录整体 mv 后用 git worktree repair 修复链接 |
| _wt_pages_actions | worktrees/pages/actions | ci/r108-pages-actions-vnext | de14ec14 | git worktree move |
| _wt_pages_smoke | worktrees/pages/smoke | ci/r108-pages-smoke-csp | 030330aa | git worktree move |
| _wt_pages_zh | worktrees/pages/zh | ci/r108-zh-pages | 8143e718 | git worktree move |

## 3. 未移动/保留项

- 两个 Android 仓库 prunable 登记（Windows 旧路径 C:/Users/Oreki/...）与两个 Web 仓库 prunable 登记：保留，不执行 prune（历史登记）。
- .agents、.codex-attachments、.workbuddy、.tmp、skills/：属于 Harness/Codex/工具数据与技能目录，路径敏感，保持原位，不迁移。
- build/、test-results/、work/、environment/、shared/、docs/、tasks/、reports/、handoff/、archive/：保留现有结构与路径（按用户补充要求，优先复用现有目录，不强制新建 artifacts/）。
- 正在使用的共享 AVD（emulator-5554）与 m8 fresh 跑次采样器位于 android 正式工程目录内，未受影响；迁移期间运行持续。

## 4. 路径验证（整理后）

- git worktree list：Android 12 个现存 worktree + 2 个 prunable；Web 4 个现存 + 1 个 deploy + 2 个 prunable；Pages 1 主检出 + 3 worktree，全部指向新路径。
- 每个迁移后的 worktree 均通过 git rev-parse HEAD / status 校验，HEAD 与分支和迁移前一致，脏文件数量与内容保留。
- 根目录 ls 不再包含 _wt_*。
- Android/Web/Pages 主仓库可正常访问；m8 AVD 跑次与采样器未中断。

## 5. 引用与后续

- 当前生效的配置/脚本/CI 未引用 _wt_* 路径（已检索；仅 docs/FACTS.md 历史记录与 DSH 历史会话包含旧路径，按规则不改写）。
- 新建 worktree 一律使用 worktrees/ 下分类目录，并登记本表。
- 根目录轻量项目管理仓库：评估后建立（本地，严格 .gitignore，不包含嵌套仓库与大型证据）；远端创建需受控授权，未在本轮自动创建。

## R110-01 临时迁移/规则 worktree（已清理）

2026-11-14 19:58 清理以下已完成用途的临时 worktree（分支均未合并或已合并后删除）：
- worktrees/android/r110-rules（规则 PR #54，因 main 已落地等价规则而关闭）
- worktrees/android/r110-c1（C1 迁移，PR #56 已合并到 main 7975a6c4）
- worktrees/web/r110-rules（Web 规则 PR #32，main 已有等价规则，关闭）
- worktrees/pages/rules、worktrees/pages/r110-rules（Pages 规则 PR #12，main 已有等价规则，关闭）
清理后 git worktree prune 校验通过；无未提交内容丢失（均为已推送/已关闭分支）。

## R114-01 期间新增 worktree（2026-11-15）

| worktree 路径 | 仓库 | 分支 | HEAD（登记时） | 用途 |
| --- | --- | --- | --- | --- |
| worktrees/android/facts-split | Android | docs/r114-facts-split | 95dba6ec | R114-01 补充：docs/FACTS.md 模块化拆分（PR #93） |
| worktrees/experiments/ad-kb-r114 | 知识库 AD-Oreki-Knowledge | docs/r114-anti-changelog | effbe80 | R114-01 补充：Wiki 反日志化与专题治理 |
| worktrees/web/r114-saveid | Web | fix/r114-web-saveid | 603c524 | R114-01 补充：Web 自动永恒开关归属按存档身份失效（对齐 Android bindSave），PR 见 OrekiDawson/AD-Oreki-Edition-Web |

- 两者均由子 Agent 在独立 worktree 内完成，主工作树（android/AD_Oreki_Edition_Android → r114-01/reality-autoeternity）未被其改动。
- 主工作树 R114-01 生产分支：r114-01/reality-autoeternity（Reality 后自动永恒复位修复，PR #92）。


## R114-01 期间新增 worktree（补充登记，2026-11-15 21:20）
| worktree 路径 | 仓库 | 分支 | 用途 |
| --- | --- | --- | --- |
| worktrees/android/facts-followup | Android | docs/r114-facts-followup | PR #94：旧 FACTS § 引用收口 |
| worktrees/web/r114-saveid | Web | fix/r114-web-saveid | PR #41：Web 换存档失效最小修复（已合并 78003079） |

## R114-01 worktree 补充（21:28）
| worktree 路径 | 仓库 | 分支 | 用途 |
| --- | --- | --- | --- |
| worktrees/android/facts-followup | Android | docs/r114-facts-followup（已关闭）/ facts-followup-v2 | PR #94→#95 事实库收口 |
| worktrees/experiments/ad-kb-b2 | 知识库 | docs/r114-original-tr-b2 | 原版 Wiki 天神 7 篇翻译（堆叠 #26） |

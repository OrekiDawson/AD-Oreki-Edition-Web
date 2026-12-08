# R114-01 协作 Agent C（CI/CD 与构建链）只读实时核查

- 核查时间：2026-11-15 19:45–19:55（UTC+8），即 UTC 2026-11-15T11:45–11:55。
- 目标仓库：`OrekiDawson/AD-Oreki-Edition-Android`（工作副本 `/home/oreki/AD-Oreki-Unified/android/AD_Oreki_Edition_Android`）。
- 工具：`gh 2.46.0`（已登录 `OrekiDawson`，token 含 repo/workflow 权限）、`git`、本地文件读取。
- **边界声明（已遵守）**：未触发 `workflow_dispatch`、未重跑任何 Run、未批准任何 Environment、未合并 PR、未 push、未改动源码与工作区文件。所有 Actions 相关调用均为 GET 读取；本地仅执行 1 次只读静态门禁脚本 `scripts/enforce_agp_only.py candidate`（只读文件，不构建）。
- 判定口径：PASS=有直接证据且核对一致；FAIL=有直接证据且不符；BLOCKED=被外部条件阻断；NOT RUN=本轮未执行/未复跑。

---

## 1. Candidate Run 43679508810 真实状态

```bash
gh run view 43679508810 --repo OrekiDawson/AD-Oreki-Edition-Android --json status,conclusion,workflowName,event,headBranch,headSha,jobs
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43679508810/pending_deployments
```

| 项 | 实际值 |
|---|---|
| Workflow | `Android candidate build`（`.github/workflows/candidate-unified.yml`） |
| Run 状态 | `status=waiting`、`conclusion=""`（未失败、未取消） |
| 触发 | `workflow_dispatch`，分支 `main`，headSha `ae734966bf712faca3ff7bbb389d8724a8efe7e5`（PR #88，J8 混合转换修复） |
| 创建时间 | `2026-11-15T05:04:52Z`（= 13:04:52 +08）；截至核查 `2026-11-15T11:49Z` 已等待约 **6 小时 44 分** |
| Job 1 | `验证源码 SHA 与候选请求`（ID 132706850396）**completed / success**，05:05:00Z 结束；注解含 `Validated source …@ae734966…`、`Android Source CI passed for the exact candidate source SHA`、`Validated Web strategy commit 1bf34c373d6f21d188651acfb250abd7b3ca2229` |
| Job 2 | `构建、签名并证明候选 APK`（ID 132706878577）**status=waiting**（steps 为空，尚未开始执行） |
| 环境 | `android-signing`（environment id 27178153730） |
| 阻塞原因 | 该 Environment 配置了 `required_reviewers`（reviewer=用户 `OrekiDawson`，即仓库所有者），**必须由该所有者人工批准后才能启动 job**；`wait_timer=0`、`prevent_self_review=false`。pending_deployments 返回 `current_user_can_approve=true` |
| 环境级 secret（仅名称，未读取值） | `OREKI_BUILD_BUNDLE_TOKEN`、`OREKI_KEYSTORE_B64`、`OREKI_KS_PASS`（仓库级 secrets 为空，故必须走该保护环境） |

**判定：BLOCKED（等仓库所有者人工批准 android-signing）。**

### 1.1 追加发现（重要，批准前必读）：批准后该 job 预期仍会 FAIL

即使环境被批准，该 job 的下一步 `Enforce AGP-only production (block until real game APK is ready)` 会 fail-closed。证据：

```bash
git show ae734966:.github/workflows/candidate-unified.yml | grep -n "\-p agp"   # 无输出（不存在 AGP release 任务）
git show ae734966:agp/app/build.gradle.kts | grep -n "applicationId"
# 58:        applicationId = if (fullGame) "com.oreki.antimatterdimensions" else "kajfosz.antimatterdimensions.agpbridge"
python3 scripts/enforce_agp_only.py candidate
# exit=1
# FAIL: AGP_ONLY_BLOCKED: AGP still builds a bridge or a different package
```

原因：`scripts/enforce_agp_only.py` 要求 `agp/app/build.gradle.kts` 出现字面量 `applicationId = "com.oreki.antimatterdimensions"` 且 candidate workflow 必须包含 `bash ./gradlew -p agp :app:assembleRelease`；当前两处均不满足（applicationId 仍是 fullGame 条件表达式；candidate workflow 仍走 `build_mod.py` 旧链：`bash ./gradlew assembleRelease …`、`buildKotlinDex`、`installToRelease` 均仍在）。该步骤位于"checkout 源码"之后、"下载私有构建包/暂存签名密钥"之前，因此批准后会在数十秒内以 AGP_ONLY_BLOCKED 失败，不会产出、也不会泄露签名产物。此为本仓既定 fail-closed 设计（main 4a800464 同样如此，非本 Run 特有）。

同一候选派发历史（补充证据）：

```bash
gh run list --repo OrekiDawson/AD-Oreki-Edition-Android --status failure --limit 5
```

- Run 43679471405（05:04:21Z，8s，failure）：失败步骤 `Validate dispatch inputs against public main` → 注解 `Invalid source SHA`。
- Run 43679489214（05:04:36Z，7s，failure）：同上，`Invalid source SHA`。
- 第 3 次即 43679508810（05:04:52Z）：校验通过，停在环境审批。说明前两次是手工输入 SHA 非法，第 3 次才选中合法 main SHA `ae734966`。

---

## 2. 最近 10 个 Actions Run

```bash
gh run list --repo OrekiDawson/AD-Oreki-Edition-Android --limit 10
```

| # | Run ID | 结论 | Workflow | 分支/触发 | 时长 | 时间(UTC) |
|---|---|---|---|---|---|---|
| 1 | 43703656194 | success | Android 源码持续集成 | main / push（PR #91 合并后） | 1m37s | 10:21:09Z |
| 2 | 43703319727 | success | Android 源码持续集成 | r113-01/celestial-leaves / PR | 1m53s | 10:17:04Z |
| 3 | 43703319666 | success | Android R8 实验构建（不发布） | r113-01/celestial-leaves / PR | 3m15s | 10:17:04Z |
| 4 | 43703317671 | success | PR 规模与高风险范围自动提示（非阻断） | PR target | 15s | 10:17:03Z |
| 5 | 43700617810 | success | PR 规模与高风险范围自动提示（非阻断） | PR target | 13s | 09:43:35Z |
| 6 | 43700617769 | success | Android R8 实验构建（不发布） | PR | 3m14s | 09:43:35Z |
| 7 | 43700617713 | success | Android 源码持续集成 | PR | 1m32s | 09:43:35Z |
| 8 | 43692193304 | success | Android 源码持续集成 | main / push | 1m30s | 07:56:45Z |
| 9 | 43692038507 | success | Android 源码持续集成 | PR | 1m32s | 07:54:39Z |
| 10 | 43692036480 | success | PR 规模与高风险范围自动提示（非阻断） | PR target | 8s | 07:54:37Z |

**结论：最近 10 个 Run 全部 success，无失败 Run，因此"首个失败步骤"不适用。** 当前全仓唯一的非成功状态就是 Run 43679508810（waiting）。全仓最近一次真实失败是同一批候选派发中的 43679489214（11-15T05:04:36Z，7s，步骤 `Validate dispatch inputs against public main`，原因 `Invalid source SHA`；见 §1.1），再往前是 11-14 的 C1 分支失败（43591790766 CI / 43591790861 R8，11:48:49Z），均与本轮结论无关。

---

## 3. origin/main 与本地分支 r113-01/celestial-leaves 关系

```bash
git ls-remote origin refs/heads/main                 # 4a800464ef820bf6e3fcb692a835ee2c2c749aec
git rev-parse HEAD                                   # 5fe702e53a5e9d114c385902cdf2a063ed7013a2
git rev-list --left-right --count HEAD...origin/main # 3  1（领先 3，落后 1）
gh pr view 91 --repo OrekiDawson/AD-Oreki-Edition-Android --json state,mergedAt,mergeCommit
# MERGED, mergedAt=2026-11-15T10:21:07Z, mergeCommit=4a800464…（squash）
```

- `origin/main` = `4a800464ef820bf6e3fcb692a835ee2c2c749aec`（2026-11-15T10:21:06Z，PR #91 的 **squash 合并提交**；PR 合并时 head 为 `21b47aeb`）。
- 本地 `r113-01/celestial-leaves` = `5fe702e5`，相对 `origin/main`：**领先 3 / 落后 1**。
- 落后 1：`4a800464`（squash 提交，本地历史中不存在，正常）。
- 领先 3：
  - `5969cbff` 补实现 7 个 celestial.* 与 automator 策略叶子 → 内容已随 PR #91 squash 进 main；
  - `21b47aeb` 按审查修正 BitSet 读取（f()J）→ 内容已随 PR #91 进 main；
  - `5fe702e5` 移除误入 Git 的完整 logcat → **不在 PR #91 的 head（21b47aeb）中，未合入 main**。
- 因此 **真正未合入的只有 1 个提交 `5fe702e5`**（`git merge-base --is-ancestor 5fe702e5 4a800464` = NOT ancestor）。
  - 该提交删除 `reports/R113-01/avd-evidence/r113-leaffix3/fresh-logcat.txt`（26,828 行），但 main 上该文件仍存在：
    `git cat-file -s 4a800464:reports/R113-01/avd-evidence/r113-leaffix3/fresh-logcat.txt` → **3,505,301 字节**。
  - 影响：main 仍带着 3.35 MB 完整 logcat 入库，与"证据分层/避免完整 logcat 入库"规则冲突。
- 工作区另有未提交内容（非本次核查改动，保持原样）：`M app/src/main/kotlin/kajfosz/antimatterdimensions/oreki/OrekiAutoEternityGate.kt`、`M …/OrekiStageAuto.kt`，以及大量未跟踪的 `reports/R10x/avd-evidence/` 目录。

**判定：分支关系可核对（PASS）；但存在 1 个未合提交且 main 仍含 3.35 MB logcat（FAIL，需单独 PR 合入）。**

---

## 4. 受保护 Environment / Required Checks / Ruleset（只读）

```bash
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/environments
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/environments/android-signing/deployment-branch-policies
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/environments/android-signing/secrets
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/rulesets/27188828
gh api repos/OrekiDawson/AD-Oreki-Edition-Android/branches/main/protection   # 404 Branch not protected
```

| Environment | 保护规则 | 审批人 | 允许部署分支 |
|---|---|---|---|
| android-candidate | 无 | — | 未限制 |
| android-release-review | required_reviewers | OrekiDawson | 自定义：仅 main |
| **android-signing** | **required_reviewers**（prevent_self_review=false，wait_timer=0） | **OrekiDawson** | 自定义：仅 main |
| stable-release | required_reviewers | OrekiDawson | 自定义：仅 main |

- 四个 Environment 均 `can_admins_bypass=true`（管理员可绕过，但这不等于不应审批；本次未使用）。
- 分支保护 API 返回 404（未使用旧式 branch protection），实际由 **Repository Ruleset `main-protection`（id 27188828，enforcement=active，include ~DEFAULT_BRANCH）** 生效：
  - `pull_request`：required_approving_review_count=0、dismiss_stale_reviews_on_push=true、required_review_thread_resolution=true、allowed_merge_methods=[merge, squash, rebase]；
  - `required_status_checks`：strict=true，必需检查仅 1 个——**`Source checks (no proprietary APK baseline)`**；
  - `bypass_actors=[]`、`current_user_can_bypass=never`；另有 deletion / non_fast_forward 保护。

**需要仓库所有者人工批准的准确入口（不要绕过）：**

1. 直接审批该 Run 的待部署环境（首选）：   `https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43679508810`    → 页面顶部 `Review deployments` → 勾选 `android-signing` → `Approve and deploy`。
2. 该 job 直达：`https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43679508810/job/132706878577`
3. 环境审批活动日志（只读查看）：`https://github.com/OrekiDawson/AD-Oreki-Edition-Android/deployments/activity_log?environments_filter=android-signing`
4. Environment 规则配置页（只读核对/如需调整）：`https://github.com/OrekiDawson/AD-Oreki-Edition-Android/settings/environments`
5. Ruleset 只读页：`https://github.com/OrekiDawson/AD-Oreki-Edition-Android/rules/27188828`

**判定：BLOCKED（待人工批准；本轮未批准）。** 注意 §1.1：在 candidate workflow 迁到 AGP-only 前批准，只会得到一个 AGP_ONLY_BLOCKED 的失败 Run。

---

## 5. R8 状态

```bash
gh run list --repo OrekiDawson/AD-Oreki-Edition-Android --workflow r8-experiment.yml --limit 5
grep -c "PorekiFullGame" .github/workflows/r8-experiment.yml   # 0 → 只构建 bridge，不是完整游戏
```

- CI 工作流 `Android R8 实验构建（不发布）`（`r8-experiment.yml`，job：`R8 优化前后 Release 对照（不发布）`）：
  - 只跑 `./gradlew -p agp :app:assembleRelease`（默认 bridge 包）与 `-Poreki.r8=true` 对照，**不传 `-PorekiFullGame=true`，因此不是完整游戏 APK**；
  - 最近 5 次全部 **success**（最新 43703319666，3m15s，2026-11-15T10:17:04Z）。
- R8 ON **完整游戏** APK 的最新一次（也是唯一一次完整记录，R110-01，2026-11-14）：
  - 构建产物：`build/r109-r8/ab-j8-r110/r8on/app-release.apk`，SHA-256 `566b8b745a28b0346e5e1b3554320ae6ca527dfbca1cbead62d32acc7d42ffa8`，75,268,633 B → **构建 PASS**。
  - AVD 运行：`reports/R110-01/avd-evidence/P0C-B-r8on-shadow/avd-gate-report.json`（2026-11-14T19:17:42+08）`verdict` 为 FAIL：preflight PASS、install-upgrade PASS，`new-save / launch / restart / save-file-persist / gui` 全 FAIL（`fatal_exception`，进程死亡）。
  - **首个错误**（new-save logcat 第 1147–1165 行）：`FATAL EXCEPTION: main` → `Caused by: java.lang.IllegalArgumentException: Input 'lm7@e85f17a' is already added to dispatcher null.`
  - 冷启动/重启另有：`FATAL EXCEPTION: Firebase Background Thread #2` → `java.lang.ClassCastException: ea3 cannot be cast to wm7`（冷启动）/ `ea3 cannot be cast to rn6`（重启）。
  - 已有结论（引用 `docs/BUILDMOD_RETIREMENT_LEDGER.md` §4，未重跑）：mapping 还原 `dz`=SafeCollector、`sc`=DataStoreImpl$data$1，cast 目标 `rn6`=`s94`、实际 `ea3`=`i25`；判定为"游戏 JAR 内原版混淆库类 + AGP 未混淆依赖同时作为程序输入"导致类型关系不一致，**非 keep 规则可解**；处置：R8 ON 保持实验 opt-in，记录 FAIL/BLOCKED，不作为 Candidate/发布依据。
- 该失败之后是否复跑：**没有**。`find reports build -name "*r8on*" -newermt "2026-11-14 20:00"` 无输出；当前回执 `build/r113-leaffix4/build-receipt.json` 的 `variant` = `off`，只列 R8 OFF 的 APK。

**判定：R8 实验（bridge）CI = PASS；R8 ON 完整游戏 = FAIL（2026-11-14 历史结论，未修复未复跑 → 本轮 NOT RUN）。正式构建保持 R8 OFF。**

---

## 6. Gradle / AGP / Kotlin 版本声明 vs 当前 APK 构建回执

### 声明（仓库内）

| 项 | 值 | 来源 |
|---|---|---|
| Gradle（wrapper） | **9.8.2** | `gradle/wrapper/gradle-wrapper.properties`（`gradle-9.8.2-bin.zip`） |
| AGP | **9.5.1** | `agp/build.gradle.kts`：`id("com.android.application") version "9.5.1" apply false`；`scripts/enforce_agp_only.py` 硬编码 `AGP_VERSION="9.5.1"`；`scripts/tests/test_ci_migration.py`、`test_agp_only_policy.py` 断言 |
| Kotlin（旧链） | **2.4.21** | 仓库内置 `tools/kotlinc/build.txt` = 2.4.21；`kotlin-compiler.jar` MANIFEST `Implementation-Version: 2.4.21`（root `build.gradle` 的 kotlinc/D8 阶段使用） |
| Kotlin（AGP 链） | **AGP 9.5.1 内置 Kotlin，未显式声明版本** | `agp/build.gradle.kts`/`agp/app/build.gradle.kts` 无独立 KGP，门禁明确禁止 `org.jetbrains.kotlin.android`（built-in Kotlin） |
| SDK / Java | compileSdk 37、minSdk 32、targetSdk 37、Java 17 编译目标（CI JDK 21） | `agp/app/build.gradle.kts`、candidate/CI workflow |
| 版本身份 | versionCode **30210000**、versionName **3.21.0** | `scripts/release-gate-policy.json`（AGP `defaultConfig` 读取） |

### 回执 `build/r113-leaffix4/build-receipt.json`（created 2026-11-15T18:40:18+08）

| 回执字段 | 值 |
|---|---|
| label / variant | `R112-01-sigfullgame` / **`off`（R8 OFF）** |
| APK | `build/r113-leaffix4/ab/r8off/app-release.apk`，sha256 `0fd574cf59e1fd717faf00251a3e25810f245873ed1c31ec8ba23631ddc9ce2a`，81,580,199 B |
| game jar | `5f0fcf39acaced6b6c29d48469f8510d89c20f25ad411eb14958ba8ae517faf8`，19,727,606 B，15,344 classes |
| 输入工具 | dex2jar + `asm_jar=/home/oreki/.local/opt/gradle-9.9.0/lib/asm-9.10.1.jar`（sha256 `ed825d10…`） |
| 版本字段 | **回执中不含 AGP / Gradle / Kotlin / versionCode 字段** |

### 一致性核对

```bash
sha256sum build/r113-leaffix4/ab/r8off/app-release.apk
# 0fd574cf59e1fd717faf00251a3e25810f245873ed1c31ec8ba23631ddc9ce2a  → 与回执一致 ✅
aapt2 dump badging build/r113-leaffix4/ab/r8off/app-release.apk | head -1
# package: name='com.oreki.antimatterdimensions' versionCode='30210000' versionName='3.21.0' compileSdkVersion='37' … → 与发布策略/声明一致 ✅
tail -c 400 agp/app/build/outputs/apk/release/output-metadata.json
# applicationId=com.oreki.antimatterdimensions, versionCode=30210000, versionName=3.21.0, minSdkVersionForDexing=32 ✅
```

- PASS：APK 实体哈希、包名、versionCode/versionName、R8 OFF 变体、output-metadata 与声明一致。
- **FAIL（可追溯性缺口）**：回执不记录 AGP/Gradle/Kotlin 版本，无法由回执本身核对 AGP 9.5.1 / Gradle 9.8.2 / Kotlin 2.4.21；只能间接确认（`agp/build.gradle.kts` + `./gradlew` wrapper）。
- **不一致点**：回执的 `asm_jar` 来自 `~/.local/opt/gradle-9.9.0/`（本机另有独立 Gradle 9.9.0 安装，已确认存在），而仓库声明/实际调用的是 wrapper **9.8.2**；该 ASM 仅用于 Signature 回填，不是构建用的 Gradle，但回执未区分，易被误读为"用 Gradle 9.9.0 构建"。

**判定：PARTIAL —— 产物与版本身份口径一致（PASS），但工具链版本未写入回执且 Gradle 版本记录歧义（FAIL/缺口）。本 Agent 未重新构建，未修改回执。**

---

## 7. 其他仓库（Web / Pages / 知识库 / 项目管理仓）只读查询

每仓最近 3 个 Run（`gh run list --limit 3`）：

| 仓库 | 最近 3 Run | 结论 |
|---|---|---|
| `AD-Oreki-Edition-Web` | 43663808504（Web 持续集成，main push，1m20s，success）、43663646758（PR 规模，12s，success）、43663646544（Web CI PR，1m2s，success） | 最近 3 条全 PASS |
| `OrekiDawson.github.io` | 43590952547、43590889804、43590333302（Pages 静态资源完整性检查） | 最近 3 条全 PASS |
| `AD-Oreki-Knowledge` | 43707159117（Deploy wiki，1m1s，success）、43707129735（AI knowledge review，success）、43707093248（KB PR check，success） | 最近 3 条全 PASS |
| `AD-Oreki-Unified` | 无任何 Run（`gh run list` 空输出） | 无流水线 |

与本轮相关的**失败流水线**（通过按 workflow 定向查询发现，不在上述 3 条内）：

- **Web Pages 部署 BLOCKED**：`AD-Oreki-Edition-Web` workflow `申请已批准的 Web Pages 部署`，Run **43551377126**（workflow_dispatch，main，2026-11-14T03:23:20Z，26s，**failure**）。
  - 失败 job：`将不可变 Web 源码发送至官方 Pages Artifact 工作流`（ID 132314450187）；**首个失败步骤**：`检查 Pages Actions 权限范围` → 注解 `BLOCKED：请在 web-production 环境设置 Pages Actions:write 凭据`，exit code 1。
  - 根因（本地源码核对）：`.github/workflows/deploy.yml` 第 69–78 行要求 environment secret `PAGES_DEPLOY_TOKEN`（具 Pages/Actions:write 的 PAT）作为 `GH_TOKEN` 触发 Pages artifact 工作流；`web-production` Environment 查询结果 **无任何保护规则**（rules=[]），即不是审批问题，而是**凭据缺失**。
  - 该 workflow 无更新的一次成功记录（其最新 Run 仍为该失败），因此 Web 仓库的"申请已批准的 Web Pages 部署"通道当前仍 BLOCKED。
- 其余监测：Knowledge 仓 `HTTPS certificate monitor` 最新 Run **43704263115**（2026-11-15T10:28:47Z，25s，success）→ **HTTPS 监测正常，无证书异常**；Pages 仓 `Pages 正式部署与线上验证` 最新成功 Run 43555968675（2026-11-14T04:18:14Z，1m9s）。

**判定：Web/Pages/知识库 CI = PASS；Web 仓 Pages 部署通道 = BLOCKED（缺 PAGES_DEPLOY_TOKEN）；HTTPS 监测 = PASS（无异常）。**

---

## 8. 需要用户（仓库所有者）操作的准确入口汇总

1. **android-signing 人工审批（当前 Candidate Run 的唯一阻塞）**：   `https://github.com/OrekiDawson/AD-Oreki-Edition-Android/actions/runs/43679508810` → `Review deployments` → `android-signing` → `Approve and deploy`。   ⚠️ 建议**先不要批准**：candidate workflow 仍是 `build_mod.py` 旧链，批准后会在 `Enforce AGP-only production` 步骤以 `AGP_ONLY_BLOCKED: AGP still builds a bridge or a different package` 失败（见 §1.1）。
2. **Web Pages 部署凭据（Web 仓 BLOCKED 根因）**：   `https://github.com/OrekiDawson/AD-Oreki-Edition-Web/settings/environments` → `web-production` → `Environment secrets` → 新增 `PAGES_DEPLOY_TOKEN`（PAT，需 `OrekiDawson.github.io` 的 Pages:write + Actions:write；勿写入仓库代码）。   随后重新手动触发：`https://github.com/OrekiDawson/AD-Oreki-Edition-Web/actions/workflows/deploy.yml`（**本轮未触发**）。
3. **main 仍含 3.35 MB 完整 logcat**：本地提交 `5fe702e5` 未合入。建议从最新 main 建独立分支 cherry-pick `5fe702e5` 后走 PR（Required Check = `Source checks (no proprietary APK baseline)`）：   `https://github.com/OrekiDawson/AD-Oreki-Edition-Android/compare/main...r113-01/celestial-leaves`（直接开 PR 会连带已 squash 的 2 个提交，不推荐）。
4. **只读核对入口**（无需操作）：Ruleset `https://github.com/OrekiDawson/AD-Oreki-Edition-Android/rules/27188828`；Environment 审批日志 `https://github.com/OrekiDawson/AD-Oreki-Edition-Android/deployments/activity_log?environments_filter=android-signing`。

---

## 9. 逐项判定汇总

| 项 | 判定 | 一句话 |
|---|---|---|
| 1. Candidate Run 43679508810 | **BLOCKED** | waiting 6h44m，卡在 `android-signing` 人工审批；批准后预期 AGP-only 门禁 FAIL |
| 2. 最近 10 Run | **PASS** | 10/10 success，无失败 Run |
| 3. origin/main vs 本地分支 | **FAIL（部分）** | 领先 3/落后 1；3 个中仅 `5fe702e5` 真正未合，导致 main 仍含 3.35 MB logcat |
| 4. Environment / Required Checks / Ruleset | **PASS（只读核对）** | android-signing=仅 OrekiDawson 审批、仅 main 分支；必需检查 1 个，无 bypass actor；审批入口已给出，未绕过 |
| 5. R8 | **FAIL（R8 ON 完整游戏）/ PASS（实验 CI）** | R8 ON 完整游戏 2026-11-14 运行 FAIL（首个错误 IllegalArgumentException dispatcher；ClassCastException），此后未复跑；正式构建 R8 OFF |
| 6. 版本声明 vs 回执 | **PARTIAL** | APK 哈希/包名/versionCode 一致；回执未记录 AGP/Gradle/Kotlin 且 asm 路径指向 gradle-9.9.0 与 wrapper 9.8.2 歧义 |
| 7. 其他仓库 / HTTPS 监测 | **BLOCKED（Web Pages 部署）/ PASS（其余）** | Web Pages 部署缺 `PAGES_DEPLOY_TOKEN`；Pages、知识库、HTTPS 证书监测均正常 |

## 附：本次实际执行的只读命令清单（可复现）

```
gh auth status
gh run view 43679508810 --json status,conclusion,workflowName,event,headBranch,headSha,jobs
gh api repos/…/actions/runs/43679508810/pending_deployments
gh run view --job=132706878577
gh run list --limit 10 / --status waiting / --status failure --limit 5 / --workflow r8-experiment.yml --limit 5
gh api repos/…/environments ; …/environments/android-signing/deployment-branch-policies ; …/secrets
gh api repos/…/rulesets ; …/rulesets/27188828 ; …/branches/main/protection
gh pr view 91 --json ; gh api repos/…/pulls/91 --jq
git ls-remote origin refs/heads/main ; git rev-list --left-right --count HEAD...origin/main ; git log --oneline
git merge-base --is-ancestor 5fe702e5 4a800464 ; git cat-file -s 4a800464:<logcat path>
git show ae734966:<files> ; python3 scripts/enforce_agp_only.py candidate（只读静态检查）
sha256sum build/r113-leaffix4/ab/r8off/app-release.apk ; aapt2 dump badging …
gh run list --repo <Web|Pages|Knowledge|Unified> --limit 3 ; gh run view 43551377126
gh workflow list --repo <Web|Pages|Knowledge> ; gh run list --workflow "HTTPS certificate monitor" --limit 1
```

> 存疑/未做：Actions 端未实际批准环境、未重跑任何 Run，故"批准后 FAIL"来自仓库脚本与 workflow 的静态复核（未在 Actions 上实测）；R8 ON 完整游戏的"未复跑"结论基于本地产物时间戳与回执 variant 字段。

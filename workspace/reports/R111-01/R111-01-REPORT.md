# R111 夜间开发与验收报告（进行中，2026-11-14 夜 → 11-15 晨）

> 本文件随夜间进展持续更新；最终版本在收口时补全。

## 1. 总体

- 轮次：R111（沿用原会话/原工作区；不新开 R112、不重置计时）。
- 开始：2026-11-14 约 22:00（UTC+8）；当前状态：进行中。
- 主线程：Android 默认新档 180 分钟真实验收（m13 跑次，AGP R8 OFF 候选）。
- 已知基线事实：R110 已通过 AGP R8 OFF AVD 门禁与 m12 真实新档 114 分钟 gameEnd 证据；
  R111 追加 m13 复现验收（独立新档，不注入）。

## 2. Android

### 2.1 当前跑次

- m13：22:03:38 启动采样；22:04:23 点击「开始游戏」开始真实新档；
  APK = build/r109-r8/ab-j8-r110/r8off/app-release.apk（SHA-256 18716d87…，81,511,143 B，AGP 9.5.1 R8 OFF）。
- 采样：scripts/tests/r109/endgame_loop.py --seconds 11400 --sample 15 --fresh；
  证据目录 reports/R110-01/avd-evidence/m13-agp-fresh-180/。
- 判定目标：真实墙钟 ≤10800s，原版 isGameEnd=true；否则 FAIL 并记录最后瓶颈。

### 2.2 已继承证据（R110）

- m12 全新建档 114 分钟原版 gameEnd（isGameEnd=true，通关 UI 截图 + 完整 logcat）。
- AGP R8 OFF avd_gate --mode all 全 PASS；AGP R8 ON 构建 PASS/运行 FAIL（ClassCastException，BLOCKED，opt-in）。

## 3. GitHub / CI/CD

- Android main 7975a6c4（CI success）；技术分支 r107-01/agp-runtime 已同步 main（1bb77df2）。
- Web main f6fad76（CI success）；线上 oreki.net 当前部署 web_sha=8914ea5b（与 main 同源游戏代码，后续提交仅为规则/文档，无需重复部署）。
- Pages main dfe6986；部署门禁保持原状。
- 无失败流水线需修复；未创建重复 Issue。

## 4. Web / Pages

- Web 未改动游戏代码；线上稳定版保持。
- Pages 管理职责按 2026-11-14 最新规则归 DeepSeek Lead；无符合门禁的新部署，保持现网。

## 5. 未完成 / 阻塞

- R8 ON 完整游戏运行（转换语义）— BLOCKED，opt-in 实验，不作 Candidate。
- build_mod.py 退役：C1 已合并；C2（changelog 生成迁移 Gradle）、C4（verify_* 迁 CI）、C5（dead 函数）未开始。
- Candidate/Verify/Release 与四渠道交付：未运行（门禁未满足，fail-closed）。
- 数据合理性复核（eternities/AM 指数达浮点上限量级）：待复核。

## 6. 恢复点

- AVD emulator-5554 正被 m13 独占；采样进程运行中。
- Android 技术分支 1bb77df2（已推送）；工作区含未跟踪历史证据目录。
## 7. CI/CD 优化（R111 专项，进行中）

### 7.1 已合并（真实 PR + CI Run）

| 项目 | 变更 | PR | Commit | 验证 |
|---|---|---|---|---|
| CI-1 Web 缓存 | 删除无效的 node_modules 缓存；保留 ~/.npm 与精确 Chromium 缓存 | Web #35 | 9d44398 | Web CI run 43603781480（PR，45s，Node+Chromium 全 PASS）；main push run 43603884003（56s），Mobile Chromium smoke 38s |
| CI-2 R8 实验 | 移除确定性构建的 3 次整包重试；日志 tee 落盘；证据 if: always() 上传 | Android #58 | f84f71b6 | R8 实验 run 43603773697（158s，PASS）；对照修改前 run 43591926434（201s） |
| CI-6 失败证据 | AGP Kotlin-DEX 构建日志落盘；证据 always 上传；独立 parity 证据校验 | Android #59 | 70983620 | Android Source CI run 43604563435（PASS，含改动后 CI） |
| CI-7 权限收敛 | release-validate 顶层写权限降到作业级 | Android #60 | 5f26238e | Android Source CI run 43604655866（PASS，actionlint 校验该 workflow） |

### 7.2 观测结论

- Web 浏览器作业：node_modules 缓存在 npm ci 下本就会被删除，属无效缓存；移除后不再产生下载/解压开销，Playwright 与 npm 缓存仍生效。
- R8 实验：成功路径耗时差异主要来自缓存/VAE 波动（201s → 158s 仅作观测，不作为收益承诺）；真实收益是失败路径最多少跑 2 次全量构建（约 6 分钟）且失败后仍保留日志/半成品证据。
- Required Checks、Ruleset、受保护 Environment 与发布门禁未做任何放宽。

### 7.3 未完成

- CI-3（Candidate Kotlin→D8 单次调用验证）：需本地干净工作区验证后提交，尚未执行（NOT RUN）。
- CI-4（Candidate/Verify/Release 共享验证去重）：未开始（大改，需独立测试）。
- CI-5（Pages 跨仓部署可观测性）：分析完成，改动未提交（NOT RUN）。
- 历史失败 Run 43591790766/43591790861/43551377126 均已被后续成功 Run 覆盖；本轮未重复修复。
## 8. 目录标准化 S0/S1（Issue #61，与 R111 并行）

- PR #62（规则：AGENTS §16 + DELIVERY_RULES §11）已由 main 合并；本轮核对后未重复创建。
- **S0 依赖盘点 = PASS**：docs/PROJECT_LAYOUT_S0.md（PR #63，合并 main 3b03d1c5）：
  - 现状：根 Groovy 旧链 + 独立 agp/ Kotlin DSL 双入口；AGP Kotlin 源 = scripts/payload/kotlin + build/kt/generated；
  - 消费者：根 build.gradle、agp/app/build.gradle.kts、candidate-unified.yml、r8-experiment.yml、ci.yml、scripts/*.py 与 reconstructed 研究脚本；
  - 输出旧→新路径映射（安全等级/先决条件）、风险清单与 S2/S3/S4 闭包计划。
- **S1 = PASS**：README §6 修正为真实双构建现状，并声明 S3/S4 前目标结构不生效；未改动构建/源码/CI/游戏行为。
- S2/S3/S4 = NOT RUN（依赖 #25/#52 与正式门禁）。
- Issue #61 已记录 S0/S1 进展与下一步闭包顺序。
## 9. P0-B：Android 默认新档 180 分钟验收（m13，R111 复现）

- **PASS（第 2 次独立复现）**：22:04:23 新档 → 23:56:38 存档 isGameEnd=true（原版通关 UI），
  墙钟约 **112 分钟 15 秒** ≤ 10800 秒；证据 reports/R110-01/avd-evidence/m13-agp-fresh-180/（RESULT.md、
  player-gameend.json、90-m13-0001.png、日志摘录），Android 技术分支提交 5944432e。
- APK 恒为 AGP 9.5.1 R8 OFF 候选 18716d87…；m12（114 分钟）与 m13（112 分钟）两次独立通关。
- 稳定性：进程全程存活、无 FATAL/ANR；通关流程中 player.json 短暂重写导致采样侧读取失败，非存档损坏。
- 遗留 P1：eternities/EP/totalAntimatter 指数达到浮点上限量级（与 m12 同源），正式发布前需数值复核。

## 10. iOS IPA 静态调查（R111 补充任务，P2）

- IPA：/home/oreki/AD-Oreki-Unified/Antimatter+Dimensions_2.6.1.ipa，
  SHA-256 0681827e2e9d48dda95b627cce0448002339986cfe1e36a39d9141d282648975，ZIP 完整。
- 结论：**C（原生 Swift 实现，需明显更多工程工作，不能复用 Web/Android 代码）**。
  - Bundle kajfosz.AntimatterDimensions，2.6.1 (build 2)，min iOS 15，arm64 Mach-O，cryptid=0（未加密）；
  - 176 个 Swift 源文件名、UIKit ViewController 体系；无 Unity/RN/Flutter/Capacitor；
  - 无 HTML/JS/CSS/WASM 游戏资源（WebKit 仅用于认证/广告同意）；
  - 存档：SaveType 支持 AndroidOld/New、Apple、WebOld/New 格式互导，JSON schema 与 Android/Web 同源；
  - 43 个本地化（zh-Hans 3,868 条），Assets.car 80MB。
- 技术障碍：无 iOS 源码、需 macOS/Xcode 与签名、Swift 二进制注入成本高、分发只能侧载；运行时验证 NOT RUN。
- 报告：research/ios-ipa/iOS-IPA-技术调查.md（本地静态证据；未提交 IPA/二进制/游戏资源）。
- 后续：REA + Ghidra 12.1.4 已安装并启动对主二进制的反编译分析（进行中，结论待补）。
## 11. build_mod 退役 C2（Issue #52 阶段二）

- **C2 = PASS**：PR #64 合并 main（01f8c4a4）；退役台账 PR #65 同步状态。
- 变更：AGP 新增 `generateChangelogZh`，独占输出 `build/agp-generated-res/raw/changelog.txt`；
  `agp_prepare_fullgame.stage_resources` 排除 `res/raw/changelog.txt`；`res.srcDirs` 叠加生成目录，mergeResources 显式依赖；
  `build_mod.py` 在 `OREKI_AGP_BASE=1` 时跳过 `patch_changelog_zh`（普通 smali 路径不变）。
- Codex 两个 P2 已修复并复核：① 不再改写 prepare 声明输出（连续两次调用第二次 UP-TO-DATE，stage mtime 不变）；
  ② 旧 build_mod 已翻译输入可识别（与当前译文逐字一致才接受，否则失败）。
- 验证证据：
  - 基座构建 PASS，日志 `R111-C2] AGP 基座…build_mod 跳过`；
  - 生成产物 10,956 B，SHA-256 `b5168107…`，与旧 `patch_changelog_zh` 产物逐字节一致；
  - AGP R8 OFF 候选构建 PASS，APK SHA-256 `18716d87…`（与既已 AVD 通关候选逐字节一致），
    APK 内更新日志唯一（res/e9.txt）且 SHA-256 一致；阶段目录无 changelog 残留；
  - `test_agp_fullgame_prepare.py` 5 tests OK（新增 changelog 排除断言）。
- 未删除 build_mod.py；删除仍需 #52 的完整 AGP 无脚本构建与真实门禁。

## 12. iOS IPA 反编译分析（REA + Ghidra，补充任务）

- 工具链：REA 6.8 已有；按 REA 要求安装 Ghidra 12.1.4（/home/oreki/tools/ghidra_12.1.4_PUBLIC）。
- REA `rea analyze` 对主二进制 arm64 Mach-O 分析 PASS（provider Ghidra 12.1.4）；
  REA `rea search --kind strings` 命中 `SaveUtilsError`(0x100fe6af8)、`SaveUtils`(0x100fe6b19)、`SaveUtils error: `(0x1010a1f60)。
- rea decompile-all：见第 15 节补记（61,288 个函数伪代码，PARTIAL）。
- 结论不变：iOS 为原生 Swift/UIKit 实现，存档与 Android/Web schema 同源但代码不能复用；iOS MOD 属独立工程量。
## 13. CI-3 / CI-4 状态

- **CI-3（Candidate Kotlin→D8 单次调用）= PASS**：PR #66 合并 main（7e3b3ef6）。
  - 本地干净 build/kt 单次 `./gradlew buildKotlinDex`：4 tasks（bindings→compile→abi→dex），D8 46 class，dex 2,920,232 B，kajfosz 业务类存在；
  - candidate-unified.yml 移除多余 compileKotlinClasses 预调用，更新过期注释；actionlint + Source CI PASS；候选端到端运行需受保护 Environment 审批（NOT RUN）。
- **CI-4（Candidate/Verify/Release 共享校验去重）= NOT RUN**：release-gate/release-unified 约 90% 重复，但抽取 reusable workflow 属发布关键路径，无法在本轮 PR 中端到端验证，保留到下一轮以独立 PR + 受保护环境演练处理。
- **CI-5 = PASS**：Web PR #36 合并（web main 09d513f），Web CI run 43605055088/43605224696 PASS。
## 14. 本轮结论汇总（R111，2026-11-15 01:10）

| 项目 | 状态 | 证据 |
|---|---|---|
| P0-A Android 真实运行稳定性 | PASS | m13 全程 112 分钟进程存活、0 FATAL/ANR；原版通关 UI |
| P0-B 默认新档 ≤180 分钟真实通关 | PASS（2 次） | m12 114.3 分钟、m13 112.25 分钟，均 isGameEnd=true |
| P1-B AGP 构建迁移 C1（教程资产） | PASS（前序轮次） | 已合并 |
| P1-B AGP 构建迁移 C2（更新日志） | PASS | PR #64（01f8c4a4）、台账 PR #65（c06a0454） |
| P1-B build_mod 退役 C4/C5 | NOT RUN | 待后续独立闭包 |
| P1-A 效能/双端差异 | NOT RUN（本轮顺延） | AVD 长跑与构建迁移占满夜间资源 |
| CI-1 Web 缓存 | PASS | Web PR #35（9d44398），run 43603781480 / 43603884003 |
| CI-2 R8 重试与失败证据 | PASS | Android PR #58（f84f71b6），run 43603773697（158s，对照 43591926434 201s） |
| CI-3 Candidate 单次 Gradle | PASS | PR #66（7e3b3ef6），本地干净验证 + actionlint/Source CI |
| CI-4 共享校验去重 | NOT RUN | 发布关键路径，需受保护环境演练 |
| CI-5 Pages 部署可观测性 | PASS | Web PR #36（09d513f），run 43605055088/43605224696 |
| CI-6 AGP 失败证据 | PASS | Android PR #59（70983620），main CI 43604563435 |
| CI-7 权限收敛 | PASS | Android PR #60（5f26238e），main CI 43604655866 |
| S0/S1 目录标准化 | PASS | Issue #61、PR #63（3b03d1c5）、docs/PROJECT_LAYOUT_S0.md |
| S2–S4 目录迁移 | NOT RUN | 依赖 #25/#52 与正式门禁 |
| iOS IPA 静态调查 | PASS（静态） | research/ios-ipa/iOS-IPA-技术调查.md；结论 C |
| iOS REA/Ghidra 反编译 | 进行中 | analyze PASS；decompile-all 后台运行（NOT RUN） |

### 遗留 P1

1. 数值观察：m12/m13 均出现 eternities ~1e89、EP 指数 ~6.6e10、totalAntimatter 指数 ~9.0e15（≈2^53 浮点整数上限量级）。通关由原版 GameEnd 判据真实计算，非伪造成；但正式发布前需评估极端值下的存档/后续运行稳定性。
2. Candidate/Verify/Release 与四渠道交付：本轮未运行（fail-closed 性质，需要合格 AGP 候选与独立 AVD 验收证据）。
3. R8 ON 完整游戏运行：仍 BLOCKED（ClassCastException，实验开关保持关闭）。
### iOS 反编译补记（01:10）

- REA + Ghidra 12.1.4 已安装并运行；`rea analyze` PASS；`rea search` 定位 SaveUtils 字符串；
- `rea decompile-all` 产出 61,288 个函数伪代码文件（PARTIAL：结束时 journal 更新失败，全量导出 NOT RUN）；
- 关键证据：SaveType.swift 断言函数、Foundation Date/String.Encoding 存档函数、JSONEncoder+JSONDecoder Codable 存档路径、Failed to obtain JSON string 错误路径；
- 结论仍为 C：原生 Swift/UIKit，存档 schema 同源但代码不可复用，iOS MOD 需独立实现/二进制注入。
## 16. 【P0，01:15 新发现】AGP 候选晚期存档重载失败（enjarify 丢失泛型 Signature）

- **现象（真实 AVD 复现）**：AGP R8 OFF 候选（18716d87…）加载 m13 真实晚期存档（player-430，realities 9、Lai'tela 已解锁）时抛
  `ClassCastException: com.google.gson.internal.LinkedTreeMap cannot be cast to ...DarkMatterDimensionState`，回退到 before-first-infinity；
  **同一存档在 smali 稳定版 `release/反物质维度.apk` 加载正常**（0 异常，游戏继续运行）。
- **根因（字段级）**：AGP 游戏代码来自 enjarify DEX→JAR→D8 链，转换丢失原版 `dalvik/annotation/Signature` 泛型签名；
  `Player$Laitela.dimensions` 基线为 `List<DarkMatterDimensionState>`（有 Signature），候选中只剩裸 `Ljava/util/List;`，
  Gson 因此反序列化为 LinkedTreeMap，原版 `player.h.f()` 的 check-cast 崩溃。
- **规模化统计**：base 含 Signature 的 2,403 个类中，候选缺失 2,377 个（98.9%）——系统性元数据丢失，非单字段问题。
- **影响（重要修正）**：
  - m13 的 112 分钟通关 **只证明游戏过程 PASS**，不证明存档兼容/发布门禁；
  - **AGP 候选存档重载 = FAIL，不得作为发布候选**；已发布 smali 稳定版不受影响；
  - Issue #25 保持 BLOCKED；修复方向 = 转换器保留 DEX 注解/泛型签名（或严格验证的注解回填），不得改业务绕过。
- **证据**：reports/R111-01/p0-agp-save-reload/（RESULT.md、AGP/smali 全量 logcat、两侧 after-load player.json、字段摘录）；Android PR #67；Issue #25 已留言。
### P0 修正（01:27，Codex P1 复核后）

原控制实验被 Codex 指出不成立：smali 稳定版同样无法加载 m13（AGP 写出）的存档，日志为
`JsonSyntaxException: Array must have size 1, but has size 5`；两份 after-load JSON 相同源于两次都回退。

重做矩阵验证（同一 AVD、同一覆盖方式）：

| 存档 | smali 稳定版 | AGP R8 OFF 候选 |
|---|---|---|
| AGP 写出的 m13 gameEnd 存档 | FAIL（JsonSyntaxException size 5） | FAIL（LinkedTreeMap ClassCastException） |
| AGP 写出的 m13 运行中采样 | FAIL（size 2） | FAIL（同上） |
| smali 写出的 R110 晚期存档（laitela 8） | **PASS**（0 异常，状态保持） | FAIL（同上） |

**修正后的明确结论**：

1. **AGP 候选存档写读双向 FAIL**：它写出的存档连 smali 稳定版也读不了（glyph effects 应为 int 位掩码 983042，被写成 4–5 个对象的数组）；
   它也无法读取 smali 写出的正常晚期存档；
2. **smali 稳定版存档往返 PASS**；
3. 根因：enjarify DEX→JAR 丢失 `dalvik/annotation/Signature`（2,377/2,403 类），Gson TypeToken 适配器读写两侧失配 —— 
   jar 级复核 `javap -v Player$Laitela.class` 确认 JAR 中已无 Signature 属性，丢失发生在 enjarify，而不是 D8/AGP；
4. m13 112 分钟通关只证明单进程内游戏过程，**不证明存档兼容或发布门禁**；Issue #25 保持 BLOCKED。
- 证据：Android PR #67 已合并（550c2602）；`reports/R111-01/p0-agp-save-reload/`（矩阵 logcat、after-load 状态、save-shape-diff.txt、RESULT.md）。
## 17. 【实验修复】泛型 Signature 回填（PR #69，01:45）

- 工具：`scripts/agp/sigbackfill/SigBackfill.java` + `scripts/agp/sig_backfill.py`，从 dex2jar 参考 jar 回填缺失的 class/field/method Signature；
- 回填 jar：19,720,024 B，SHA-256 `95f24e0c…`（2,372 类修改）；候选 APK：81,576,531 B，SHA-256 `2646cc2d…`；
- AVD 实测：加载 smali 写出的 R110 晚期存档 **PASS**（0 异常）；存档往返（force-stop→冷启动→读档）**PASS**（glyph effects 仍为 int）；
- 文档：`docs/AGP_SIGNATURE_BACKFILL.md`；证据：`reports/R111-01/p0-agp-save-reload/sigfix-*`；
- 限制：#25 仍 BLOCKED —— 仅回填 Signature、未接入正式构建/CI、旧 m13 坏档仍不可读，需三方存档往返回归与正式门禁。

# Android架构

> 现行专项约束。由根 AGENTS.md 按任务引用；与根文件最新明确更新冲突时，以根文件及用户最新授权为准。历史轮次、版本和状态仅供追溯，不是当前授权。跨章节编号对应根 AGENTS.md。相对链接已按本文件位置调整。

## 3. Android 架构与工程协作

- **P0 正式 APK V3.0 + V3.2 混合签名及 V4**：minSdk 保持 32，目标为同一 APK 内 V3.0（原 K0 经典密钥，API 32–36）和 V3.2（API 37+，独立新经典 C_K1 与新 ML-DSA PQC_K1 双签名者），外加与该 APK 字节精确绑定的 V4 `.apk.idsig`；禁用 V1/V2/V3.1。K0 保留为经典 fallback 和可信签名谱系根，两把新密钥必须独立生成并共享经 K0 授权的完整前序谱系；不得复用 K0 为混合经典密钥。保留包名、存档、历史 APK，单指纹门禁演进为严格固定的 K0/C_K1/PQC_K1 身份、合法谱系、SDK 范围、抗剥离属性与官方密码学验签；不能任意接受多个证书。优先 Google 官方 AGP/apksig/apksigner；若 AGP 无完整混合 DSL，只允许验证后的官方工具对 AGP 未签名产物一次正式签名并生成 V4 sidecar，禁止重签已签 APK 或手工拼接签名块。先用临时密钥实测 V3.2+V4 组合是否由实际工具及平台支持，验证 API 32/36/37 安装、同包覆盖升级、正常与增量安装、篡改拒绝和经授权的安全回退，再在受保护签名环境迁移生产密钥；不能宣称现有工具已支持该组合。V4 若需官方扩展格式则按真实工具输出核实，不自行编造。GitHub Releases、OneDrive、Google Drive、小米云盘与本地 SSH/SFTP 各发布渠道必须交付同一 APK 及配套同一 idsig，各自 SHA-256、原子关联与校验；普通 APK 安装不依赖 idsig。历史资产不改写。Kody、CI、预算与存档门禁不变；原 V3.0-only 路径仅为过渡，不能作为 P0 完成或最终签名策略。

### 3.1 全量 Smali/DEX 源码接管

- **长期源码化目标（P1）**：逐步完成原版 Android 3.21.0 生产 Smali/DEX → AGP 可编译 Java/Kotlin，切断 Smali 生产补丁/手工 DEX 注入、退役 `scripts/build_mod.py` 与旧 APK 二次拼装。优先复用已有分析成果，按业务需求及最小自洽依赖闭包增量集成；非阻断部分不挤占 P0 游戏业务，不再要求单个历史执行窗口一次性完成。终局未满足原有完成门禁前不得写 PASS。
- **生产改动规则**：JADX 对受保护原版 XAPK/APK/DEX 一次全量反编译，仅输出研究性 Java 参考；REA/JADX/xref 辅助修复混淆、重载、反射、控制流与 ABI。原版**未实质修改**代码允许暂存 `app/src/main/java`；新增、修复或实质改动业务先迁 `app/src/main/kotlin`。同一 descriptor 仅一个生产实现，不允许把未修复的全量反编译目录直接塞进 Source Set，也不允许用空方法、伪逻辑或跳过功能冒充恢复。
- **迁移即清理**：Lead 核查现有 worktree/Owner/PR，按现行单一 Lead 规则增量恢复；16GB 主机避免重复重型 JADX、并发 AVD/Release。每批经标准 AGP 编译和必要运行证明后，同批删除对应旧生产 Smali、`build_mod.py` 生产入口、手工 DEX/旧打包调用及无其他消费者的工具。保留冻结基线、存档、签名、研究证据与仍被共用的 SDK/JDK/AGP。
- **唯一完成门禁**：`PRODUCTION_SMALI_FILES=0`、`PRODUCTION_SMALI_DEPENDENCIES=0`、`MANUAL_DEX_INJECTION_PATHS=0`、`BUILDMOD_PRODUCTION_DEPENDENCIES=0`、`LEGACY_APK_REPACK_PATHS=0`，且 `AGP_FULL_GAME_BUILD`、`GAME_STARTUP_AND_TICK`、`SAVE_COMPATIBILITY`、`REQUIRED_RUNTIME_CHECKS` 真实 PASS。保留资源/ABI、API37、签名、正式包名、Kody/CI/规则集与合法挑战结算；正式 Release 本轮最多一次。失败保留真实 descriptor/调用方/日志，写 BLOCKED/FAIL，不以删除文件制造假零残留。
- **优先级边界**：全量源码恢复、根级 AGP、旧构建链退役默认 P1，以业务需求驱动，直接阻断 P0 时仅最小闭包临时升级；性能缺陷可直接按玩家影响定向修复，无需等待全量 Smali 清零。权威 Issue：[Android #52](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/52)、[#61](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/61)、[#25](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/25)、[Workspace #47](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/47) 和 [#20](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/20)。

- **跨仓协调**：Workspace 统一记录 Android 依赖清零、真实编译/运行、Owner、PR/Review、CI、各仓受影响引用和失败证据，Web/Wiki/Pages 不承担 Android 业务迁移。按业务优先规则推进，不因全量架构闭环阻断游戏主线。

#### 3.1.1 遗留 Java 与 Kotlin 边界

- **Android 过渡规则**：冻结基线既有 Smali/DEX 可以先还原为经证据验证、未主动改写业务语义的临时 Java，供 AGP 标准工程编译或短期兼容；无需把所有旧代码一次性翻译成 Kotlin。仅有反编译 Java 文件不等于已恢复编译/运行语义。
- **修改触发 Kotlin 接管**：所有新增 Android 游戏业务、功能、以及旧 Java 游戏逻辑的实质修改/bug 修复，必须先将被修改的类或最小闭包转 Kotlin，再修改；禁止在 Java/Smali 中扩大业务，不允许以暂存 Java 作为绕开 Kotlin-only 的借口。真实生产的过渡 Java 可使用标准 `app/src/main/java`，Kotlin 使用 `app/src/main/kotlin`，无 duplicate class。
- **增量同步闭环**：与 Android #52、#61 的 AGP 唯一入口、迁移即清理同步，保留原版真实 ABI、签名、存档及运行门禁，逐批登记过渡 Java 的剩余消费者和退役点，原有 §Kotlin-only 应按本条解释为“新增/实质修改业务 Kotlin-only”，而非禁止把原版旧码恢复成未修改 Java 中间形态。

### 3.1.1 原版完整 APK 的 Java/Kotlin 源码化终局（2026-11-24 用户最新决定）

- **最终范围是完整 APK 而非候选清单**：以冻结的原版 Android 3.21.0 APK 两个 DEX 的 **15,319 个 class_def（`classes.dex` 10,708 + `classes2.dex` 4,611）** 作为可核对的历史基线，建立逐一 descriptor 的全量覆盖清单。此前 `1,665 / (1,665+356)=82.4%` 仅代表当前已登记源码接管/blocked 候选进度，**绝不是整个 APK 完成率**；按 15,319 分母，PR #300 候选对应 `1,665/15,319≈10.9%`，且尚有语义审查，不得宣称已全部完成。基线的去重、Kotlin/第三方归属及生产适用范围要由本机原始 DEX 再核对。
- **完成定义**：每个原版 DEX 类都必须能映射到真实、可追溯的 Java/Kotlin 源码或已确认版本的开源上游源码，且通过标准 AGP 从源码编译/可复现依赖构建纳入最终应用；第三方开源依赖优先用正规 Gradle 源码依赖与源码可追溯路径，不机械复制全部第三方代码到 app。独立保留“源码已归档但仍靠封闭预编译 JAR/DEX”“仅 JADX 反编译可读但无法编译”“已由可复现源码构建”“官方平台/运行时供应”四种类别，不将官方运行时中本来不应由 APK 重编的类别误算项目缺口。**对于 APK 原含 DEX 类，不能仅仅写一个 Maven 坐标或保留二进制依赖就声称源码化 PASS**；须提供对应源码的版本、许可、校验信息和可复现构建/供应证明。
- **总账与门禁**：以原版 DEX descriptor 为主键，记录 `dex/descriptor/origin/source_path_or_upstream_version/build_owner/compilable/ABI_semantic_test/status`，防止重复类与新增第三方类污染分母；分别报告 `FULL_APK_SOURCE_COVERAGE`、`LOCAL_SOURCE_COMPILED`、`UPSTREAM_SOURCE_REPRODUCIBLE`、`BINARY_ONLY_REMAINDER`、`ABI/BEHAVIOR_VALIDATED`，只有全量清单对齐、源码可获取且合法、生产路径不依赖不透明原版 classfile/JAR/手工 DEX、受影响行为验证 PASS 后才能写 `FULL_APK_SOURCE_MIGRATION=PASS`。统计数字每批从真实 DEX/AGP 产物及清单计算，不能只改台账数字。
- **工程和法律边界**：原版未实质修改的代码可验证后先恢复为 Java，新增/修复业务 Kotlin-only；原版、第三方版权与许可证逐项核实，不在公共仓擅自提交禁止再分发的反编译第三方源码。先源头编译和 ABI/功能验证，再替换冻结 JAR；不得为追求 100% 造空方法、隐藏 DEX、移除必要类或重写成熟依赖制造高风险。原版源码归属与 Gradle 外部依赖要如实分层；剩余工作不能被 356 blocked 的数字低估。
- **预算和发布不变**：R127 Birthday Pre-release 与全 APK 源码化是两个独立门禁；生日测试版可在既定安全前提下先发，不假装源码化完成。取消固定余额停工门禁；GitHub 文档提交不自动恢复未经授权的收费开发；Kody/CI/Ruleset 和存档/签名保护不降低。

- **全 APK 源码转换 Lead 独占、禁止并行 Subagent（2026-11-24 用户最新决定）**：原版 15,319 个 DEX 类的批量反编译/恢复 Java、Kotlin 迁移、descriptor 映射、依赖闭包恢复、ABI/构造器/字节码语义修复以及相关源码接管决策，均由**单一 Lead** 顺序执行和统一保存上下文、日志、清单及工作树。**不得将此类转换工作拆分给多个 Subagent、不得为同一 APK 多路并发调用付费模型、不得并行重复 JADX/REA 扫描、完整编译、R8 或 AVD 测试**。优先一次全量索引、脚本批处理、按根因分组、缓存复用、短程定向测试；先用确定性工具处理简单类，只把疑难闭包交给 Lead 的模型推理。Lead 每次提交按 `新增源码覆盖类数 / 受阻类数 / 当前 15,319 分母占比 / Token 与实际费用 / ABI 与运行验收` 汇报。此规则只限制**源码转换专项**，其他独立且已授权的 Web/Wiki/发布/文档任务按有效预算及 Owner 规则执行；仅按现行授权、预算和实际 Provider 可用性判断，不设余额停工门槛。已有 Subagent 转换任务必须先安全交接已产出证据、保留未提交内容并退出，不强杀、不丢进度。

### 3.2 工程目录及旧链退役

- 将 [Android #61](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/61) 的根目录和工程目录治理定为 **P1 工程迁移任务（普通目录整理 P2）**，与 [Android #52](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/52) `build_mod.py` 彻底退役和 [Android #25](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/25) 根级原生 AGP 主线并行推进；[Workspace #20](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/20) 统一登记 Owner、PR 和依赖。不得挤占游戏 P0；仅直接阻断闭包临时升 P0。
- **迁移即清理**：每替代一段实际可达的旧构建链，必须同批删除失效的 `build_mod.py` 逻辑/调用、旧 Groovy task、冗余目录、已无消费者的独占工具及无效路径；共享工具只有在所有消费者归零后删除。新 Kotlin/AGP 包装旧 Python 不算退役；避免长期新旧两套并存。由不同 Agent 在独立工作树并行推进可拆的代码、目录与 CI 闭包，不抢占唯一 AVD/签名/正式构建。
- **交付定义**：每批提交实际代码/目录变更和 Commit/PR、删除项、仍需保留的消费者、最小必要真实验证与磁盘收益；最终根级 AGP 唯一入口、`build_mod.py` 与旧 Groovy/Smali 文本生产链退出，签名、存档、游戏完整性与 CI 发布门禁真实 PASS。其他仓库仅在对应引用、内链、发布协同时配合，不因跨仓规则获得 Android 本机 sudo 或部署权限。
- 规则 PR 合并后需立即传递 Merge Commit 给本机 Lead，安全同步并回读本机文件；无法连接记录 `LOCAL_SYNC_BLOCKED`。沿用当前 R126，不新增 `/goal`、任务编号或重复构建。


> 本文件为跨仓常驻规则，不记录某轮正在执行的固定状态。当前 Goal、暂停/恢复、PR、预算与发布以用户最新授权、任务台账和实际平台证据为准；历史交接不是复工授权。
>
> 本文优先于旧轮次说明、旧版 AGENTS 快照和交接文件中的冲突措辞。详细事实按需查阅源码与专题文档；[优化前规则原文](../../文档资料/项目管理/历史规则/历史全局规则-2026-11-17.md) 仅供历史追溯，**不会自动继承为当前指令**。

#### 3.2.1 官方 AGP 构建职责

- Android #52/#61 的最终目标不是让 `build.gradle.kts` 仅在目录/行数上像普通 Android 项目，而是**正式 APK 全链采用 Google 官方 AGP 的任务与责任分工**：Gradle Kotlin DSL 声明式配置 + 唯一 `:app` 模块，AGP 处理 Kotlin/过渡旧 Java 编译、Manifest、AAPT2、D8/R8、APK 打包/签名。
- 项目自定义 `build-logic/` 只将冻结上游 APK 的合法特殊输入转成 AGP 可消费的标准源码/资源，不能维持第二套 APK 拼装、Smali 文本生产补丁、手动 DEX 注入、构建后覆盖 APK 或独立 zipalign/apksigner 作为正式交付链；后续哈希检验与五渠道复制同一 APK 仍独立保留。
- 每替换旧环节，同批退役 `build_mod.py` 对应生产调用和没有其他消费者的专属工具；旧 Smali/DEX 可暂时恢复原样 Java，但凡新增/修改业务必须 Kotlin。以 AGP 标准任务、真实 ABI/资源、签名、安装、存档、游戏与 CI 门禁分别验收，不伪造 PASS；仅 Android 本机 Owner 执行系统级迁移，其他仓库继承适用协作边界。沿用 R126，不新 /goal。

### 3.3 64 位 ABI 与测试设备

- **支持矩阵正式变更**：Android MOD 正式生产仅支持 `arm64-v8a` 与 `x86_64`；取消 `armeabi-v7a`、`x86` 32 位 JNI/NDK 兼容。标准根级 `:app` AGP NDK ABI 过滤、`jniLibs`、实际 APK `lib/<abi>/`、CI/发行和文档必须一致，禁止发布后手工重包或以删除文件掩盖缺失的 ARM64 原生库。冻结基线、研究档案/DEX 与 Java/Kotlin 方法签名、反射和存档兼容不得为“去掉 ARMv7”误删。原版必要 JNI 必须真实取得对应 64 位实现后才能称 PASS。
- **测试设备默认**：日常开发和大多数定向回归使用用户 **x86_64 Linux 电脑上的唯一 Android AVD**（目前目标 API 37），由 AVD Owner 独占；不要求每个普通 PR 都占用用户手机。用户 **Android 真机**（历史设备 Xiaomi 23113RKC6C / Android 16，以实时 ADB 验证为准）仅在可用且用户授权时**偶尔**进行 ARM64 安装、冷启动、原生库/性能、存档与设备差异抽样测试；不默认当成长期 CI 或自动调用设备。
- **退役任务特殊验收**：需核查原版/生产 `.so` ABI 及必要 64 位替代、`adb shell getprop ro.product.cpu.abilist`，生产 APK 只含两种允许 ABI 的 JNI、无 32 位原生库，x86_64 AVD 安装/启动/Tick/存档 PASS。ARM64 真机证据必须单列 PASS/FAIL/NOT RUN；没测试不得冒充已验证，真机暂不可用不能阻断其他独立工作。Release/签名/Kody/CI/合法结算/存档门禁仍有效。
- **优先级与协作**：ABI 支持矩阵及验收要求保持不变；非阻断迁移为 P1，直接阻断玩家安全、核心业务或必要交付的最小范围按实际风险升级，避免与源码恢复争用资源。权威 Issue：[Android #285](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/285)、[#52](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/52)、[#61](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/issues/61)、[Workspace #47](https://github.com/OrekiDawson/AD-Oreki-Edition-Workspace/issues/47)。

- **跨仓分工**：Workspace 追踪 Android #285 的 ABI/测试证据和相关 PR，Web/Wiki/Pages 仅修正受影响链接与支持说明，不能冒充 Android 构建验收。

### 3.4 应用包名及存档迁移

- 用户明确以自有域名 `oreki.net` 作为 Android 反向域名：正式 `applicationId = "net.oreki.antimatterdimensions"`、Debug `net.oreki.antimatterdimensions.debug`。**P0**，由 Android R126 #52/#61/#25/#17、PR #276 实施，Workspace #20 统筹 Owner/PR/证据。旧版 `com.oreki.antimatterdimensions` 为迁移兼容标识；原版 `kajfosz.antimatterdimensions` 与必要的 `namespace`/ABI 不得机械替换。
- **跨仓影响最小闭环**：Android 负责 AGP Variant、Manifest/Provider/stable IDs/shortcut/签名/安装/存档的真实改动；Web/Wiki/Pages 只对确实引用 Android APK 包名、App Links、下载/安装说明、发布元数据或共享自动化的地方做定点修复，不擅自更改 Web 游戏存档身份或独立部署。默认无须新增各仓业务改造。
- **迁移可用性**：包名改变不能覆盖安装旧 Android 版本，旧版私有数据不会自动转移；必须验证旧版存档导出→新版导入与双应用共存，禁止代用户卸载旧版/清理数据。五渠道同一 APK/SHA-256、原版合法结算、Android/Web 存档互通及 CI/Kody/签名门禁保持，真实玩家 P0/P1、安全、预算优先。合并规则后立即安全同步各本机工作树，记录 Merge Commit 和 `LOCAL_SYNC_VERIFIED` 或 `LOCAL_SYNC_BLOCKED`，不以合并替代本机验证。沿用 R126，不新 `/goal`。


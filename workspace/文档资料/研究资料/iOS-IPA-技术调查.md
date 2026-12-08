# iOS 版《反物质维度》IPA 技术调查（R111 补充研究，2026-11-14）

> 只读静态分析，本地完成。未上传 IPA / 完整二进制 / 游戏资源；未修改、重签、运行目标；未绕过任何 DRM。

## 1. 文件身份与完整性

| 项 | 值 |
|---|---|
| 实际路径 | `/home/oreki/AD-Oreki-Unified/Antimatter+Dimensions_2.6.1.ipa` |
| 大小 | 146,508,364 字节（140 MiB） |
| SHA-256 | `0681827e2e9d48dda95b627cce0448002339986cfe1e36a39d9141d282648975` |
| ZIP 完整性 | `unzip -t` 通过（No errors detected） |
| 主 app 路径 | `Payload/AntimatterDimensions-iOS.app/` |
| 主可执行文件 | `Payload/AntimatterDimensions-iOS.app/AntimatterDimensions-iOS`（23,466,736 B，SHA-256 `17f2e4c1…f91d6`） |
| Info.plist | 存在，XML 可解析（20,056 B） |
| FairPlay | 主二进制 `LC_ENCRYPTION_INFO cryptid=0`（未加密）；IPA 内 `SC_Info/` 存在。**来源真实性待确认**：App Store 直接下载的 IPA 通常加密，本文件更像已解密/重打包版本，不能仅凭文件名认定官方来源 |

## 2. 应用元数据（Info.plist 实测）

| 字段 | 值 |
|---|---|
| CFBundleIdentifier | `kajfosz.AntimatterDimensions` |
| CFBundleName | `AntimatterDimensions-iOS` |
| CFBundleDisplayName | `Antimatter Dimensions` |
| CFBundleExecutable | `AntimatterDimensions-iOS` |
| CFBundleShortVersionString | `2.6.1` |
| CFBundleVersion | `2` |
| MinimumOSVersion | `15.0` |
| DTSDKName | `iphoneos27.0` |
| UIDeviceFamily | `[1, 2]`（iPhone/iPad） |
| UIRequiredDeviceCapabilities | `['arm64']` |
| UISceneDelegateClassName | `AntimatterDimensions_iOS.SceneDelegate`（Swift 模块） |
| 其它 | Google SignIn URL scheme；多套 AppIcon 变体；`ITSAppUsesNonExemptEncryption=False` |

## 3. IPA 目录结构摘要（ZIP 索引，763 entries）

- 主 app 根目录 448 个文件；`Frameworks` 64 项（6 个 Google framework：FirebaseAnalytics、GoogleAdsOnDeviceConversion、GoogleAppMeasurement、GoogleAppMeasurementIdentitySupport、GoogleMobileAds、UserMessagingPlatform）。无 `.dylib`、无 `.appex`（无扩展）。
- 资源类型统计：`.webp` 358（2.8 MB）、`.strings` 62（15.05 MB）、`.png` 44（10.24 MB）、`.ttf` 27（5.57 MB）、`.mp3` 11（7.83 MB）、`.mp4` 5（30.09 MB）、`.car` 1（**80.17 MB**，Assets.car 资源目录）、`.xcprivacy` 26、`.momd` CoreData 模型 1。
- 本地化：**43 个 .lproj**；`zh-Hans.lproj/Localizable.strings` 为二进制 plist，含 **3,868 条**条目，游戏术语完整中文（如“第一无限维度”“现实机器”“永恒”“符文”等）。
- 无任何 `.html` / `.js` / `.css` / `.wasm` / 游戏 `.json` 数据文件（唯一 JSON 类文件是各 framework 的 Info.plist 等元数据）。

## 4. Mach-O 与框架识别

- 主二进制：**Mach-O 64-bit arm64**，filetype=EXECUTE，`minos 15.0.0`，SDK 27.0.0，`cryptid=0`。
- 链接的系统框架（节选）：Foundation/UIKit/SwiftUI/WebKit/SafariServices/JavaScriptCore/CoreData/SQLite3/StoreKit/GameKit/AdSupport/AppTrackingTransparency/AVFoundation/CryptoKit 等；Swift 运行时 `libswiftCore` 等（系统提供）。rpaths：`/usr/lib/swift`、`@executable_path/Frameworks`。
- **原生实现证据**：主二进制内嵌 **176 个 Swift 源文件名**（`AppDelegate.swift`、`SaveType.swift`、`AutobuyerState.swift`、`LaitelaViewController` 等），类名 mangling `_TtC24AntimatterDimensions_iOS…`；UI 为 UIKit ViewController 体系（大量 `*ViewController`/`*Dialog`）。
- **非 Unity / 非 React Native / 非 Flutter / 非 Cordova / 非 Capacitor**：对应框架符号均为 0；无 UnityFramework、Flutter、RCTBridge 等。
- WKWebView/JavaScriptCore 仅出现在认证/广告同意相关（`AuthWebViewController`、Google UMP `consent` 系列），**不是游戏渲染或游戏逻辑载体**。

## 5. 存档与跨端格式线索（静态符号/字符串）

- `SaveUtils`、`SaveTypes`、`SaveDecodeError/SaveEncodeError`、`ExportSaveToFileDialog`、`SelectSaveDialog`、`ParsedImport`、`ImportFromWeb/ImportFromWebNew`、`loadWebCloudSave1..3`。
- `SaveType` 枚举（Swift 类）：`AndroidOldSaveType`、`AndroidNewSaveType`、`AppleSaveType`、`WebOldSaveType`、`WebNewSaveType`；格式转换：`AntimatterDimensionsAndroidSaveFormat`、`AntimatterDimensionsAppleSaveFormat`。
- 二进制内可见的存档 JSON 键（与 Web/Android 同族）：`antimatter`、`dimensions`、`realities`、`eternities`、`infinities`、`records`、`timestudy`、`challenge`、`celestials`、`glyphs`、`options`、`achievements`、`player`；Swift `__JSONEncoder/__JSONDecoder` 表明 JSON Codable 序列化。
- CoreData 模型 `AntimatterDimensions_iOS.momd` 存在但**实体列表为空**（NSEntities 为空、VersionHashes 空，属 Xcode 默认模板）→ 游戏存档不太可能依赖 CoreData，更可能是 JSON 文件/UserDefaults + 导入导出对话框。
- 结论（推断级）：iOS 端支持导入 Android/Web 存档，存档 schema 与 Android/Web 高度同源；运行时实际存储路径未在静态分析中确定。

## 6. 与 Android 3.21 / Web 的架构对照

| 项目 | iOS IPA (2.6.1) | Android 3.21 | Web | 复用判断 |
|---|---|---|---|---|
| UI 框架 | 原生 Swift/UIKit + SwiftUI 链接 | Kotlin + 原版 View 体系（MOD 深色主题等） | JS/DOM/CSS | 不可直接复用 |
| 游戏核心 | Swift 原生 | 原版 Kotlin/DEX + MOD Kotlin | JS 原版 | 不可直接复用代码 |
| 存档格式 | JSON Codable + Android/Web 导入转换 | player.json（Gson） | JSON 存档字符串 | **schema 可对照/可复用概念**，实现不共享 |
| 自动化 | Swift Autobuyer* 类 | Kotlin/smali 自动化 | JS 自动化 | 逻辑可借鉴，代码不共享 |
| 游戏资源 | Assets.car/webp/mp4/本地化 strings | 官方 APK 资源 + MOD 资源 | Web 资源 | 不可直接复用（版权/格式） |
| 跨端共享 | 支持导入 Android/Web 存档 | MOD 存档兼容 | — | 存档层面有互通基础 |

## 7. 可行性评估

**结论：C —— 主要是原生实现，需要明显更多工程工作。**

- 不能复用现有 Web 核心：IPA 内没有任何 HTML/JS/CSS/WASM 游戏资源，WebKit 仅用于认证/广告同意。
- 不能直接复用 Android MOD：Android 是 DEX/smali + Kotlin，iOS 是 Swift arm64 原生二进制，二者无共享代码层；但**存档 schema、游戏数值与阶段概念可对照复用**。
- iOS MOD 的实现路径（若将来要做）：
  1. 独立 Swift 客户端（最干净，但等于重写整个 MOD 特性层，需完整游戏实现或从官方源码出发）；
  2. 修改现有 IPA 的 Swift 二进制并重签名（需逆向 Swift 二进制、注入代码、保留签名兼容；仅限侧载/越狱环境，工程与法律风险高）；
  3. 仅做存档层工具（不修改游戏代码），不是 MOD。
- 必需条件：macOS + Xcode（构建/签名/调试）、真实 iOS 设备（arm64 运行时验证）、开发者签名/侧载方案；本机 Kubuntu Linux 无法编译或运行 iOS 产物。

## 8. 真正技术障碍

1. 无 iOS 源码/工程，只有已编译 Swift 二进制；MOD 特性注入需要逆向+重签，无法使用现有 Android/Web 代码。
2. 需 macOS/Xcode 工具链与 Apple 签名流程；本机无法构建、无法在模拟器运行 arm64 device 二进制。
3. Swift 符号与 ABI 适配成本高（不同于 Android 混淆 smali 已有映射与工具链）。
4. 分发渠道：App Store 不允许第三方 MOD；只能侧载（AltStore/企业签名/越狱），用户侧门槛高。
5. 版本身份：本 IPA 为 2.6.1 (build 2)，与 Android 3.21.0 / Web 冻结上游不是同一版本线，行为等价需要另行核对。

## 9. 仍需 macOS/Xcode 或真机完成的验证（NOT RUN）

- 编译/签名环境准备与 IPA 重签名可行性（NOT RUN：无 macOS/Xcode）。
- 运行时存档路径与 JSON 实际落盘位置（NOT RUN：未运行二进制）。
- WKWebView 在游戏内是否还有非认证用途（推断：无；需运行确认）。
- 与 Android/Web 同版本行为等价性（版本线不同，NOT RUN）。

## 10. 证据来源与状态

- 证据：ZIP 索引（`zipinfo -1`）、`unzip -t`、Info.plist（plistlib）、Mach-O 头/加载命令（struct 解析）、`strings`（主二进制 97,303 行）、CoreData 模型（plistlib/strings）、zh-Hans Localizable.strings（plistlib）。
- 状态：**身份/完整性/结构/框架/资源/存档线索 = PASS（静态）**；运行时行为、签名、真机验收 = **NOT RUN**；iOS MOD 开发 = **NOT STARTED（按任务要求）**。
- 敏感性：未提交 IPA、完整二进制或游戏资源到 Git；IPA 已由 PM 仓库默认忽略规则排除。
## 11. REA + Ghidra 反编译补充（2026-11-15 01:10）

- 工具链：REA 6.8.0 + Ghidra 12.1.4（本地安装，JAVA_HOME=openjdk-21）；全程离线只读。
- `rea analyze` 对主二进制分析 PASS（provider `ghidra` 12.1.4，arm64）。
- `rea search --kind strings` 定位 `SaveUtils`/`SaveUtilsError`/`SaveUtils error: ` 等地址。
- `rea decompile-all` 产出 **61,288** 个函数伪代码文件（`/tmp/ios_pseudocode_v2/functions/`）；
  进程结束时报告 `decompile journal could not be updated`（unreadable_output），因此**全量导出状态为 PARTIAL/NOT RUN**，但已产出文件可作静态证据。
- 关键函数证据：
  - `0x1007d7f10.c`：`AntimatterDimensions_iOS/SaveType.swift` 断言函数（直接证明 SaveType 为 Swift 源实现）；
  - `0x1000ed358.c`：使用 `Foundation.Date` + `String.Encoding` 的存档错误/序列化函数；
  - `0x100a7ad8c.c`：同时构造 `Foundation.JSONEncoder` 与 `JSONDecoder`（Codable JSON 存档）；
  - `0x10086da8c.c`：`Failed to obtain JSON string` 错误辅助函数。
- 说明：Ghidra 伪代码是逆向产物、非原始源码；本报告不提交伪代码文件（体积与版权），仅记录结论与本地路径。

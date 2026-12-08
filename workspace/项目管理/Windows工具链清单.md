# Windows 工具链清单（R129）

> 适用环境：OREKI-DESKTOP（Windows，AMD Ryzen 5 5600G / 16 GiB RAM），默认 Shell 为 PowerShell 7 `pwsh`，禁止回退 `powershell.exe`；Git Bash 仅用于既有 `.sh` 兼容。
> 采集时间：2026-11-25（UTC+8），所有版本均以本机绝对路径实际执行回读，非"是否已安装"式判断。
> 判定口径：`PASS` = 回读成功且完成过至少一次真实功能调用；`FAIL` = 实测报错；`BLOCKED` = 依赖外部条件（授权/密钥/上游产物）未满足；`NOT RUN` = 未执行验证。
> 与 Linux 版 [工具链统一规范](工具链统一规范.md) 的关系：该规范以 `/opt`、APT、Zsh、systemd 为前提，**不适用于 Windows**。Windows 侧以本清单为权威，安装位置统一为官方系统级目录、`%LOCALAPPDATA%` 或 `C:\Users\Oreki\Tools`，不在各 Git 仓库内重复部署工具链。

## 1. 系统基础工具

| 工具 | 官方来源 | 最新稳定版本 | 实际安装版本 | 安装位置 | 环境变量 | 验证命令 | 状态 | 兼容性限制 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PowerShell 7 | Microsoft Store / WinGet `Microsoft.PowerShell` | 7.7.0 | 7.7.0 | `C:\Program Files\WindowsApps\Microsoft.PowerShell_7.7.0.0_x64__8wekyb3d8bbwe` | 别名 `%LOCALAPPDATA%\Microsoft\WindowsApps\pwsh.exe` | `pwsh -NoProfile -Command $PSVersionTable.PSVersion` | PASS | 无 MSI 版 `C:\Program Files\PowerShell\7\`；Agent 沙箱自带 7.6.4，验证须用绝对路径 |
| Windows Terminal | WinGet `Microsoft.WindowsTerminal` | 1.25.3131.0 | 1.25.3131.0 | Store 应用包 | — | `wt.exe --version` | PASS | 需手动设为默认终端 |
| WinGet | Microsoft App Installer | 1.30.310 | 1.30.310 | 系统 App Installer | — | `winget --version` | PASS | **管理员上下文不能安装 user-scope 包**；portable 包建符号链接在未开开发者模式时失败 |
| Git for Windows | 官方安装器 / Winget `Git.Git` | 2.56.1 | 2.56.1 | `C:\Program Files\Git` | `core.longpaths=true`、`credential.helper=gh auth git-credential` | `git --version` | PASS | 中文路径需 `core.longpaths=true`（已设）；换行统一 LF |
| GitHub CLI | WinGet `GitHub.cli` | 2.105.0 | 2.105.0 | `C:\Program Files\GitHub CLI` | 登录态 `OrekiDawson`（凭据不落盘明文） | `gh auth status`、`gh api repos/...` | PASS | 六仓 push 权限已核；token 严禁输出 |
| OpenSSH Client | Windows 可选功能 | 9.5p2 | 9.5p2 | `C:\Windows\System32\OpenSSH` | — | `ssh -V` | PASS | — |
| OpenSSH Server | Windows 可选功能 `OpenSSH.Server` | 9.5p2 | 9.5p2 | `C:\Windows\System32\OpenSSH` | 服务 `sshd` | `Get-Service sshd` | PASS | 服务为 Running / StartType=Manual（未设自动启动） |
| curl | Windows 内置 | 8.22.0 | 8.22.0 | `C:\Windows\System32\curl.exe` | — | `curl --version` | PASS | 与 PowerShell `curl` 别名冲突，脚本内须写 `curl.exe` |
| wget | eternallybored 官方 mingw 构建 | 1.25.0 | 1.25.0 | `C:\Users\Oreki\Tools\bin\wget.exe` | `PATH` | `wget --version` | PASS | 非 GNU 发行包，winget 安装失败后改官方直投 |
| GNU Coreutils | uutils/coreutils 官方 release | 0.13.0 | 0.13.0 | `C:\Users\Oreki\Tools\coreutils\coreutils-0.13.0-x86_64-pc-windows-msvc` | `PATH` | `coreutils --version` | PASS | multi-call 二进制；与 Windows 同名命令（如 `dir`）需显式调用避免歧义 |
| ripgrep | WinGet/Scoop `ripgrep` | 16.0.0 | 16.0.0 | `C:\Users\Oreki\scoop\apps\ripgrep\current` | `PATH`（scoop shims） | `rg --version` | PASS | — |
| fd | Scoop `fd` | 10.5.2 | 10.5.2 | `C:\Users\Oreki\scoop\apps\fd\current` | `PATH`（scoop shims） | `fd --version` | PASS | R129 本机原缺失，已补齐 |
| jq | jqlang 官方 release | 1.8.2 | 1.8.2 | `C:\Users\Oreki\Tools\bin\jq.exe` | `PATH` | `jq --version` | PASS | winget 安装失败（user-scope 限制），改官方直投 |
| yq | MikeFarah 官方 release | 4.54.3 | 4.54.3 | `C:\Users\Oreki\Tools\bin\yq.exe` | `PATH` | `yq --version` | PASS | 同上 |
| 7-Zip | WinGet `7zip.7zip` | 26.06 | 26.06 | `C:\Program Files\7-Zip` | — | `7z`（无参数输出横幅） | PASS | `7z` 与 `7za` 能力不同，脚本统一用 `7z.exe` |
| Python | Scoop `python` | 3.15.2 | 3.15.2 | `C:\Users\Oreki\scoop\apps\python\current` | `PATH` | `python -V` | PASS | 项目脚本按需使用；不替代 Gradle/Node |
| pip | 随 Python | 随 3.15.2 | 随 3.15.2 | 同上 | — | `python -m pip -V` | PASS | — |
| uv | Astral 官方 | 0.12.19 | 0.12.19 | `C:\Users\Oreki\.local\bin\uv.exe` | `PATH` | `uv --version` | PASS | — |
| Visual Studio Community（含 MSVC） | Microsoft 官方 | 18.11.12328.437 | 18.11.12328.437 | `C:\Program Files\Microsoft Visual Studio\18\Community` | `VC Tools 14.51.36231` | `cl.exe`（vcvars64 后） | PASS | 已含 C++ 工具集，**不再单独安装 Build Tools** |
| CMake | WinGet `Kitware.CMake` | 4.4.4 | 4.4.4 | `C:\Program Files\CMake\bin` | `PATH` | `cmake --version` | PASS | — |
| Ninja | Scoop `ninja`（随 mingw-winlibs） | 1.13.x 上游 | 1.11.1 | `C:\Users\Oreki\scoop\shims\ninja.exe` | `PATH` | `ninja --version` | PASS（版本滞后） | 项目当前无 Ninja 依赖；如需更新另行评估 |
| Rust / Cargo | rustup 官方 | 1.100.0 | 1.100.0 | `C:\Users\Oreki\.cargo\bin` | `PATH` | `rustc -V`、`cargo -V` | PASS | R129 前 rustc/cargo 缺失，已 `rustup default stable` 补齐 |
| Google Chrome | Google 官方 | 158.0.8127.89 | 158.0.8127.89 | `C:\Program Files\Google\Chrome\Application` | — | 版本信息回读 | PASS | — |
| Microsoft Edge | Microsoft 官方 | 158.0.4370.33 | 158.0.4370.33 | `C:\Program Files (x86)\Microsoft\Edge\Application` | — | 版本信息回读 | PASS | — |

## 2. Android 官方工具链

| 工具 | 官方来源 | 最新稳定版本 | 实际安装版本 | 安装位置 | 环境变量 | 验证命令 | 状态 | 兼容性限制 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Android Studio | Google 官方 | 2026.2.2 Patch2 | 2026.2.2.8（262.10968.63.0-AI） | `C:\Program Files\Android\Android Studio` | — | `studio64.exe` 版本信息 | PASS | 仅作 IDE，正式构建走 Gradle Wrapper |
| Android SDK Command-line Tools | Google 官方 | build 16111833 | `1.1.16717390 (Android CLI)` | `%LOCALAPPDATA%\Android\Sdk\cmdline-tools\latest` | `ANDROID_HOME`、`ANDROID_SDK_ROOT` | `sdkmanager --version` | PASS | `sdkmanager` 已被官方标记弃用，替代为 `android sdk` |
| Android SDK Platform-Tools | Google 官方 | 37.0.3 | 37.0.3 | 同上 `platform-tools` | `PATH` | `adb version` | PASS | — |
| Android SDK Build-Tools | Google 官方 | 37.0.0 | 37.0.0（另存 36.0.0） | 同上 `build-tools\37.0.0` | — | `aapt2 version`、`d8 --version` | PASS | — |
| Android SDK Platform | Google 官方 | API 37 | android-37.0（另存 android-36） | 同上 `platforms` | — | 构建 `compileSdk=37` 通过 | PASS | — |
| Android Emulator | Google 官方 | sdkmanager 内可用最新为 37.3.10 | 37.3.10 | 同上 `emulator` | `PATH` | `emulator -version`；WHPX 日志 | PASS | 37.4.2 在 sdkmanager 中尚不可用，勿硬追 |
| API 37 x86_64 系统镜像 | Google 官方 | android-37.0 google_apis x86_64 | 已安装 | 同上 `system-images\android-37.0\google_apis\x86_64` | — | AVD 启动 + `ro.build.version.sdk=37` | PASS | 本机同时存在 android-36 镜像（历史），主用仅 API 37 |
| ADB | Google 官方 | 1.0.41（37.0.3） | 1.0.41 | `platform-tools` | `PATH` | `adb devices` | PASS | — |
| AVD Manager | Google 官方 | 随 cmdline-tools | 1.1.16717390 | `cmdline-tools\latest\bin` | — | `avdmanager list avd` | PASS | 损坏 AVD `oreki_r92_fresh` 保留未删（缺 android-34 镜像） |
| AAPT2 | Google 官方 | 2.20-15087165 | 2.20-15087165 | `build-tools\37.0.0` | — | `aapt2 version`；冒烟 compile/link | PASS | — |
| D8 | Google 官方 | 9.2.4-dev | 9.2.4-dev | 同上 `lib\d8.jar` | — | `d8 --version`；冒烟生成 dex | PASS | — |
| R8 | Google 官方 | 9.4.14 | 9.4.14 | `cmdline-tools\latest\bin\r8.bat` | — | `r8 --version` | PASS | Release 构建实际调用通过 |
| apksigner | Google 官方 | 0.9 | 0.9 | `build-tools\37.0.0\lib\apksigner.jar` | — | `apksigner verify`（debug/release APK） | PASS | 与 JDK 27 组合会打印 native-access 警告，不影响验签 |
| zipalign | Google 官方 | 随 build-tools | 37.0.0 | 同上 | — | `zipalign -c -v 4` | PASS | — |
| OpenJDK | Oracle JDK | 27.0.1.0.3（可升 27.0.1.1） | 27.0.1.0.3 | `C:\Program Files\Java\jdk-27.0.1.0.3` | `JAVA_HOME` | `java -version`、`javac -version` | PASS | 与 Gradle 9.9.2 / AGP 9.5.2 / Kotlin 2.4.21 实测兼容；不擅自升 27.0.1.1 |
| Gradle（项目 Wrapper） | Gradle 官方发行 | 9.9.2 | 9.9.2 | `安卓端\gradle\wrapper`（`distributionSha256Sum` 已固定） | `GRADLE_USER_HOME=C:\Users\Oreki\.gradle` | `.\gradlew.bat --version` | PASS | **项目锁定版本，不因系统工具更新而改** |
| Gradle（系统分发） | Gradle 官方 | 9.9.2 | 9.9.2 | `C:\Users\Oreki\Tools\gradle-9.9.2` | `PATH` | `gradle --version` | PASS | 仅供临时/工具用途；构建一律用 Wrapper |
| Android Gradle Plugin | Google 官方 | 9.5.2（项目锁定） | 9.5.2 | `安卓端\build.gradle.kts` 插件声明 | — | `:app:tasks`、`assembleDebug`、`assembleRelease` | PASS | 不得为"最新"擅自升级 |
| Kotlin 编译器 | JetBrains 官方 | 2.4.21 | 2.4.21（`kotlinc-jvm 2.4.21`，JRE 27.0.1.0.3） | `C:\Users\Oreki\Tools\kotlinc` | `KOTLIN_HOME` | `kotlinc -version`；冒烟编译 + D8 | PASS | 与 Gradle 内置 Kotlin 2.4.21 一致 |
| Android NDK | Google 官方 | 27.x | 未安装 | — | — | 项目 `app/build.gradle.kts` 使用 `jniLibs.directories` 指向 `scripts/payload/lib`，无 `ndkVersion` | NOT RUN（判定非必需） | 一旦出现真实 NDK 需求（新增 `.so` 编译）再装，避免无效占用 |

## 3. 逆向分析工具

| 工具 | 官方来源 | 最新稳定版本 | 实际安装版本 | 安装位置 | 环境变量 | 验证命令 | 状态 | 兼容性限制 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| JADX CLI | Skylot 官方 release | 1.5.7 | 1.5.7 | `C:\Users\Oreki\Tools\jadx\cli` | `PATH` | `jadx --version`；对冻结 APK 单类反编译 | PASS | 全量反编译**只做一次并归档**，本轮禁止重复全量导出 |
| JADX GUI | Skylot 官方 release | 1.5.7 | 1.5.7 | `C:\Users\Oreki\Tools\jadx\jadx-gui-1.5.7.exe`（含内嵌 JRE） | — | 启动存在性核验 | PASS | 内嵌 JRE 与系统 JDK 独立 |
| REA（Reverse Engineering Assistant） | 官方 npm 包 `rea-agents` | 6.10.1 | 6.10.1 | `%APPDATA%\npm\node_modules\rea-agents` | 包装入口 `C:\Users\Oreki\Tools\bin\rea.cmd` | `rea --version` → 6.10.1 | PASS | 要求 Node ≥26.12.1；已提供显式 Node 26 包装，避免 PATH 旧 Node 干扰 |
| Ghidra | NSA 官方 release | 12.2（build 20261016） | 12.2 | `C:\Users\Oreki\Tools\ghidra\ghidra_12.2_PUBLIC` | `JAVA_HOME`（JDK 27） | `support\analyzeHeadless.bat` 输出用法 | PASS | `application.java.compiler=25`；仅做最小功能检查，未跑大项目导入 |
| DEX/JAR 分析工具 | Google build-tools + dex-tools | 随 build-tools 37.0.0 | `dexdump.exe`、`d8`、`apksigner`、`Tools\dex-tools-v2.4` | `build-tools\37.0.0`、`C:\Users\Oreki\Tools\dex-tools-v2.4` | — | `dexdump -f classes.dex` 列类描述符 | PASS | 只读分析，不参与生产构建 |

## 4. Web / Wiki 工具链

| 工具 | 官方来源 | 最新稳定版本 | 实际安装版本 | 安装位置 | 环境变量 | 验证命令 | 状态 | 兼容性限制 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Node.js（系统） | Node 官方 LTS | 26.13.1 | 26.13.1 | `C:\Program Files\nodejs` | `PATH`（置顶） | `node -v` | PASS | 早期存在 scoop 22.23.2 与沙箱 22.23.2 干扰，已在用户 PATH 把系统 Node 置顶并移除 scoop nodejs 条目 |
| Node.js（Wiki 锁定） | Node 官方 | v24.22.3（Wiki `.node-version`） | 24.22.3 | `C:\Users\Oreki\Tools\node-v24.22.3-win-x64` | 按需显式调用 | `node -v`（绝对路径） | PASS | 仅供 Wiki 锁定版本使用，不设为全局默认 |
| npm | 随 Node | 11.20.0 | 11.20.0 | `C:\Program Files\nodejs` | `prefix=C:\Users\Oreki\AppData\Roaming\npm` | `npm -v` | PASS | 全局 prefix 目录本轮新建并加回 PATH |
| pnpm | npm 官方包 | 12.23.0 | 12.23.0 | `%APPDATA%\npm` | `PATH` | `pnpm -v` | PASS | 安装脚本被 npm 默认策略跳过（仅告警），二进制可用 |
| TypeScript | npm 官方包 | 7.0.2 | 7.0.2 | `%APPDATA%\npm` | `PATH` | `tsc -v` | PASS | Web/Wiki 各自以本地依赖为准，全局仅作工具 |
| Corepack | 随 Node | 随 26.13.1 | 随 26.13.1 | `C:\Program Files\nodejs` | — | `corepack --version` | PASS（未启用） | 当前无实际需要，未执行 `corepack enable`，避免覆盖 pnpm |
| Playwright（库） | Microsoft 官方 npm | 1.65.0（Web `package-lock.json` 锁定） | 1.65.0 | `网页端\node_modules\@playwright\test` | — | `npm ci` 按锁恢复 | PASS | 必须按锁文件恢复，不手工升级 |
| Playwright Chromium | Microsoft 官方 | 与 1.65.0 配套 | `chromium-1254`、`chromium_headless_shell-1254`、`ffmpeg-1013`、`winldd-1007` | `C:\Users\Oreki\Tools\ms-playwright` | `PLAYWRIGHT_BROWSERS_PATH` | 手机视口 smoke 实跑 | PASS | 浏览器目录集中管理，不散落在仓库内 |

## 5. 发布与远程管理

| 工具 | 官方来源 | 最新稳定版本 | 实际安装版本 | 安装位置 | 环境变量 | 验证命令 | 状态 | 兼容性限制 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GitHub CLI（Releases） | GitHub 官方 | 2.105.0 | 2.105.0 | `C:\Program Files\GitHub CLI` | 登录态 | `gh release list -R ...` | PASS（未发布） | 本轮不发布 APK，仅确认能力与授权 |
| rclone | rclone 官方 | 1.76.0 | 1.76.0 | `C:\Users\Oreki\Tools\bin\rclone.exe` | `PATH` | `rclone version` | PASS（**不作为交付依赖**） | 现行规则要求 Windows 侧三家云盘用官方客户端，rclone 仅作诊断备份手段 |
| OneDrive 官方客户端 | Microsoft | 26.212.1029.0006 | 26.212.1029.0006 | 系统安装 | 账户登录态 | 客户端存在性 + 登录态 | NOT RUN（未做上传验证） | 实际渠道校验留到发布轮 |
| Google Drive 官方客户端 | Google | 134.0.1.0 | 134.0.1.0 | 系统安装 | 账户登录态 | 同上 | NOT RUN | 同上 |
| 小米云盘官方客户端 | 小米 | 1.2.5（可升 3.0.2） | 1.2.5 | 系统安装 | 账户登录态 | 同上 | NOT RUN | 可升级，未擅自升级 |
| OpenSSH / SFTP / SCP | Windows 可选功能 | 9.5p2 | 9.5p2 | `C:\Windows\System32\OpenSSH` | — | `ssh -V`、`scp -V` | PASS | 本地 SSH/SFTP 渠道实际目标与授权未在本轮验证 → 该渠道整体 NOT RUN |
| WinSCP（SFTP 图形客户端） | 官方 | 6.7 | 6.7 | 系统安装 | — | 存在性核验 | PASS | 补充手段 |
| SHA-256 校验 | Windows 内置 | `Get-FileHash` / `certutil` | 系统自带 | — | — | `Get-FileHash -Algorithm SHA256` | PASS | 交付时同一 APK 全渠道同哈希 |

## 6. 环境变量与 PATH 约定

| 变量 | 值 | 作用域 | 说明 |
| --- | --- | --- | --- |
| `JAVA_HOME` | `C:\Program Files\Java\jdk-27.0.1.0.3` | 用户 | Gradle/AGP/Ghidra/REA 共用 |
| `ANDROID_HOME` / `ANDROID_SDK_ROOT` | `C:\Users\Oreki\AppData\Local\Android\Sdk` | 用户 | AGP 与 sdkmanager/adb 共用 |
| `GRADLE_USER_HOME` | `C:\Users\Oreki\.gradle` | 用户 | 统一缓存，避免仓库内重复 |
| `KOTLIN_HOME` | `C:\Users\Oreki\Tools\kotlinc` | 用户 | 独立 kotlinc |
| `PLAYWRIGHT_BROWSERS_PATH` | `C:\Users\Oreki\Tools\ms-playwright` | 用户 | 浏览器集中存放 |
| `OREKI_KS_PASS` | （密钥口令，**不入库、不回显**） | 用户 | Release 签名，配置一次即可直接跑 `assembleRelease` |

PATH 治理结果：用户 PATH 共 23 条，系统 Node 与 npm 全局 bin 置顶，已移除失效/重复项（PyCharm 2022.3.1、`.dotnet\tools`、scoop nodejs、scoop mingw-winlibs、VS Code copilot-shim 等）；机器 PATH 由 27 条降为 21 条，移除裸 `Bandizip` 失效条目。备份见 `reports/R129/evidence/user-path-backup-*.txt` 与 `machine-path-backup-20261125-211109.txt`。

## 7. 已知限制与未完成项

1. `winget` 在管理员上下文安装 user-scope 包会失败（错误码 `-1978335107`）；portable 包在未启用开发者模式时建符号链接失败（`-1978335145`），启用后仍失败 → **已验证两次不可行，改为官方发行物直投 `C:\Users\Oreki\Tools`**。
2. scoop 中 `jq`、`kotlin` 为废弃条目（`Install failed, Manifest removed`），未清理，实际由 `Tools\bin`、`Tools\kotlinc` 提供。
3. 三份云盘客户端仅确认已安装，**未做真实上传验证**（本轮不发布），渠道能力记 NOT RUN。
4. NDK 未安装，判定非必需（无 `ndkVersion`，原生库来自 `scripts/payload/lib`）。
5. 项目总量 80 GiB 硬上限：计量口径已建立（见验收报告 §6），但**尚无文件系统级硬配额与自动回收闭环**，维持 `DISK_QUOTA_BLOCKED`，不以计量冒充硬限额。

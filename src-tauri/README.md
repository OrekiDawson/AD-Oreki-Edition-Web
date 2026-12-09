# 多平台客户端

此目录是 Tauri 2 客户端的初始接入。游戏和界面仍由仓库中的 Web 源码提供，浏览器运行不依赖此目录。构建前 `scripts/prepare_tauri_assets.py` 离线构建当前共享核心的 WASM，并将其与游戏入口、源码、资源和许可证复制到受控生成目录；不打包任务、历史证据、存档或整个仓库。需要预先安装 Rust 的 `wasm32-unknown-unknown` 目标；构建失败不会替换已有资源目录。

安装 Tauri 2、Rust、平台构建工具及 Python 后，在仓库根目录执行 `cargo tauri dev` 可尝试开发运行，`cargo tauri build` 可尝试构建。资源准备脚本会替换带自身标记的 `.tauri-assets` 生成目录，不要在其中存放个人文件。

根目录 `VERSION` 记录统一仓候选版本；当前沿用未发行的脚手架版本 `0.1.0`。`python scripts/check_mod_version.py` 会拒绝 Cargo 清单、锁文件及 Tauri 配置不一致的候选，资源准备也会先运行同一检查。`public/version.txt` 仍是冻结原版的更新提示版本，Android `versionCode` 和存档格式各自独立。

客户端暂存资源默认加载 Rust/WASM 托管节拍，仍使用同一 Web 入口和游戏界面。普通 Web 源码继续默认使用 JavaScript；在浏览器打开暂存站点时可用 `?oreki-hosting-clock=javascript` 做对照。加载或运行失败时保留 JavaScript 回退，直至对应平台的行为等价验收完成。

Windows 候选工作流在原生 x64 Runner 使用锁定的 Rust、Tauri CLI 及 Cargo 依赖构建 NSIS 安装包。独立安装作业仅在临时 Windows Runner 上验证同一安装包、安装后的可执行文件及实际主窗口；不创建发行。WebView 玩法、覆盖升级和存档保留必须另外实测。

Android 流水线只构建 `.debug` 包名下的双 64 位测试 APK。归档前核对实际 APK 的最低 API 32、版本、arm64-v8a/x86_64 客户端库及调试签名有效性。该构建不使用生产密钥、不验证正式签名谱系或覆盖安装。

原生打包资源在 WebView 后台或退出时尝试现有保存入口，每次切换只做一个成功检查点。后台挂起主动计时器，恢复时复用存档加载的离线结算，尊重暂停和离线选项，并且不重启被现有模拟主动停止的计时器。浏览器默认入口不启用原生监听。真实 WebView 后台事件、存档落盘和进程回收恢复仍须通过客户端验收。

当前仅完成脚手架和资源准备检查，尚未验证客户端编译、启动、安装、Android 生命周期、旧存档迁移、签名或覆盖安装；不得将其作为正式发行包或覆盖安装现有应用。发布前必须按项目现行规则完成各平台实际验收。

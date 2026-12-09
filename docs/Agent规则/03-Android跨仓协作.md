# Android 跨仓协作细则

> 返回[规则入口](../../AGENTS.md)。共性规则以 [Workspace](../../workspace/AGENTS.md) 为准；中途任务仍沿用当前 Goal 和累计计时。

## 3. Android 跨仓协作

### 3.1 统一核心与旧仓边界

- 浏览器和 Tauri 2 客户端复用同一游戏核心、Web 界面和存档入口。将现有 JavaScript 游戏业务逐模块迁至共享 Rust，经平台等价验收后原子切换。
- 旧 Android 仓保留既有 APK、历史、许可、必要兼容和发行能力。不新增独立游戏逻辑，不要求继续 Kotlin 化或全量 Smali/DEX 源码接管。旧工程只维护真实安全和兼容需要，任何退役先核对消费者、签名、存档和回滚点。

### 3.2 生命周期及离线恢复

- 分别验证 WebView 前后台切换、休眠、进程回收与冷启动。后台暂停主动循环；恢复时只由统一核心根据实际墙钟、已保存的时间戳和玩家离线设置结算一次。平台适配层不得另算收益、修改时钟或改变玩家的暂停选项。
- 验证保存受阻、重复恢复事件和后台进程被回收时，不覆盖最后一份可恢复存档、不重复结算。触控、返回键、全面屏和系统主题单独实测。

### 3.3 安装与发行

- 正式包名为 `net.oreki.antimatterdimensions`，Debug 加 `.debug`；最低 API 32，支持 arm64-v8a 与 x86_64。统一 MOD SemVer 与 Android 单调递增 `versionCode` 分开管理。不机械替换旧代码的 namespace 或必要 ABI。
- 相同包名仍须核实实际签名谱系、版本码和覆盖安装，签名及发行门禁按 Workspace 执行。到本机、AVD 或真机逐项核对安装、启动、升级及数据；台式浏览器不能代替 Android。旧发行在新候选通过验收前继续可用。

### 3.4 旧 Android 存档

- 历史 `com.oreki.antimatterdimensions` 与正式 `net.oreki.antimatterdimensions` 是不同应用，不能覆盖安装或自动访问另一应用的私有数据。旧版与新版共存时使用显式导出和导入，禁止卸载旧版或清除用户数据。
- 同包覆盖安装保留系统应用数据，但旧原生内部存档与 WebView 存储载体不同，不能据此认定新版已经读到进度。必须用实际旧版备份、升级和首次导入验证；原始数据保留，成功落盘并重启确认为准。
- 首选现有旧版的「导出到网页或 Steam 版」，从统一存档入口导入后核对阶段、资源、大数、成就及选项。旧 Android 内部 `files/player.json` 含 Android 数值对象及字段，不能把它经 Base64 或压缩后直接交给 Web；若做直接迁移，必须逐字段有依据地映射，拒绝无法确认的结构，不写入现有 Web 档。
- 当前只确认原生 JSON 与 Web 存档结构不同。历史结果见[剪贴板导入验证](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/blob/b0a8bcee487e78bbd59847feefafc75edfd40c5f/docs/网页存档导入验证_2026-10-28.md)；该实验方向为 Web → 旧 Android，不是 Tauri 导入或签名升级的证据。新版旧档导入、覆盖安装与保存后重启尚未验收。

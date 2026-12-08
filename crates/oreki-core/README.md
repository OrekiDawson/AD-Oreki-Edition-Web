# 共享游戏核心

首个迁移纵切实现托管调度时钟。调用方注入开关、单调时间和已验证的周期；该 crate 不读取系统时钟、存档、DOM 或 Tauri。每个实例拥有独立状态，长空档只前进一拍。WASM 句柄由调用方创建并释放，不能重复释放或在释放后使用。

在仓库根目录运行：

```sh
cargo build --manifest-path crates/oreki-core/Cargo.toml --offline --release --target wasm32-unknown-unknown --jobs 1
node scripts/test-hosting-clock-wasm-parity.mjs
node scripts/test-hosting-clock-wasm-adapter.mjs
npx playwright test --config=scripts/hosting-clock-playwright.config.mjs
```

差分测试执行现有 JavaScript 生产调度器和编译出的 WASM，比较节拍、锚点及总开关恢复时机。浏览器测试需要按仓库锁文件安装 Playwright 与 Chromium，通过本地 HTTP 加载构建产物；另以仅存在于测试响应的观察包装器，将真实新档主循环中的时间输入同时送到 WASM，比较两个自然节拍。观察包装器保留生产函数的执行与返回值，不修改游戏状态。

资源目录准备后，可在本地地址附加 `?oreki-hosting-clock=wasm` 显式试运行 WASM 托管节拍。普通入口仍使用 JavaScript；实验模式加载超时、加载失败或运行状态无效时回退到原实现并记录警告。此入口仅供迁移验证，不代表已部署或完成全部阶段、间隔及平台验收；Tauri 应用、线上静态发布与正式生产切换仍需独立验证。切换合格后应移除过渡实现。

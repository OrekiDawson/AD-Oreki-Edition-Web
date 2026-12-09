# AD Oreki Edition · Web 静态发布

[开始游戏](https://oreki.net/) · [中文 Wiki](https://wiki.oreki.net/) · [主工程与问题反馈](https://github.com/OrekiDawson/AD-Oreki-Edition)

切换验收后，此仓承担 `oreki.net` 的 Web 静态发行。主工程维护游戏源码、版本、存档、玩家可见行为、问题和发行记录。浏览器通过 WebAssembly 使用正在逐步迁入 Rust 的共享游戏核心。

## 发布来源

主工程 Actions 生成经过验收的静态制品。发布流程校验原始制品的来源、归档摘要、WASM 摘要及构建身份，再由 GitHub Pages 部署。上线后用 `release.json` 核对主工程版本、源码提交和构建运行；旧部署的可用性与回滚路径按主工程的发布门禁验收。

迁移期间，`oreki.net` 仍使用现有 Pages 部署。旧源码和开发记录保留供构建迁移与恢复追溯。发布切换以实际域名和运行回执为准。开发请前往 [AD-Oreki-Edition 主工程](https://github.com/OrekiDawson/AD-Oreki-Edition)。

## 存档与阅读

浏览器存档保存在本站的站点数据中。换设备、清理浏览器或验证新的客户端版本之前，请使用游戏内导出功能保留副本。安卓旧档的导出、迁移和覆盖安装以主工程已经发布的说明和对应版本为准。

- [入门与界面](https://wiki.oreki.net/player/getting-started/)
- [玩法机制](https://wiki.oreki.net/player/gameplay/)
- [开发者专区](https://wiki.oreki.net/developer/)
- [归档 Android 历史发行](https://github.com/OrekiDawson/AD-Oreki-Edition-Android/releases)

## 上游与许可

游戏基于 [Antimatter Dimensions 原版源码](https://github.com/IvarK/AntimatterDimensionsSourceCode)，冻结的 Web 基线为 `5409e320`。作者与依赖归属见 [LICENSE](LICENSE)、[MOD-LICENSE](MOD-LICENSE) 和 [NOTICE.md](NOTICE.md)。

# R102 P0：原档 EC/autoBig 成长死锁

状态：P0 修复完成并 AVD 验收 PASS（候选未发布）；R102 其余项进行中
日期：2026-11-12

## 背景

R101 修复 autoBig 首拍清零后，原档 240 秒 canEternity 恒 false。R102 复现确认：
OrekiStageAuto.computeHoldCrunch 的「投影 IP < 1.797e308 永久 HOLD」导致 autoBig 永不坍缩，
IP 恒 0、maxAM 停滞，EC 自动进入又重置 records，形成闭环死锁。

## 修复

- Kotlin：移除该永久 HOLD，保留读档 fail-closed 与 init 暂停两条首拍防线；
  投影节流交回 OrekiCrunchPolicy 的 eternity-grow 有上限窗口。
- 候选 APK a5eda896…（verifyRelease 15/15、verifyPatchContract 17/17）。

## AVD 验收（原档独立副本，autoBig=true、autoEternity=false）

- t≈30 首次坍缩 maxIP 1.011e205→1.001e209（未清零）；
- t=50/81/111 EC1~EC3 进入并按原版机制重置 records；
- t=308 canEternity 首次 true；t≈424 maxAM e161893、maxIP e851；
- 手动永恒：bigE 2→3、et 13→14、EP 62.2→2729.2；冷启动保持。
- 证据：reports/R102/。

## 待办（R102 后续）

1. 全新存档连续推进到首个真实阻断点并修复；
2. P1 GUI/自动化定向检查；
3. 180 分钟连续真实墙钟通关；
4. 候选完整验证后再发布；同步 Web/教程/附录 F。

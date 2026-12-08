# R114-01 长跑终局后验证 runbook（01:05 后执行）

## 0. 当前状态
- 180 分钟跑次：`ad-r114-run.service`，22:04:55 开始，APK f7f900ae…，证据 `reports/R114-01/avd-evidence/fresh-180min-final/`。
- 组合验证 APK：`worktrees/android/verify-combo/build/r114-combo4/ab/r8off/app-release.apk`，SHA-256 `0929609689074af06a511639e66db0e6473ede11d819ca83e96e3f3eb0241e5f`（main + #103 + #107）。

## 1. 收尾长跑（只追加证据，不改结论）
```bash
systemctl --user stop ad-r114-run.service
ls -la reports/R114-01/avd-evidence/fresh-180min-final/verdict.json
python3 scripts/ec_tree_verify_scan.py reports/R114-01/avd-evidence/fresh-180min-final/logcat.txt \
  reports/R114-01/avd-evidence/fresh-180min-final/samples.json \
  reports/R114-01/avd-evidence/fresh-180min-final/final-player.json
```
记录：realities / creditsFinished / fullGameCompletions / 墙钟 / 各里程碑时间 / C1–C10 判定。

## 2. 组合 APK 单变量验证（30 分钟）
```bash
systemctl --user daemon-reload
systemctl --user restart ad-r114-verify.service
tail -f android/AD_Oreki_Edition_Android/reports/R114-01/avd-evidence/combo-verify/service.log
```
验证要点：
- `OREKI_DILATION`：启动膨胀成功、TP 增长、dtGain 购买、maxDT > 0；退出/失败 fail-closed 无崩溃。
- `OREKI_REALITY_HOLD start/end reason=ds1-window`：出现且 180s 内释放，不误清 laitela/ec-tree hold。
- `OREKI_EC_AUTO`：EC10/11/12 是否在 hold 窗口内推进到满 5。
- `OREKI_ET_ADOPT`：autoEt 仍持续 true，无 `auto-eternity-off`。
- `AndroidRuntime:E` 0 条。

## 3. 判定与后续
- C10 PASS + 膨胀/maxDT PASS + 无崩溃 ⇒ 合并 #103/#107，bump versionCode（`scripts/release-gate-policy.json`，>30210000），重建候选，启动新一轮 180 分钟真新档跑次。
- 任一 FAIL ⇒ 记录具体日志行，最小修正后重跑 30 分钟验证；不得合并未验证代码。
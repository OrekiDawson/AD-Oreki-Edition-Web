# T-ci-r8-candidate-run2

- Goal：R114-01（发布链路 P1）
- Subagent：ci-r8（CI/签名/发布门禁）
- 优先级：P1（不阻塞 180 分钟长跑；禁止 adb/AVD）

## 已确认事实
- 私有 bundle 已上传但 **legacy 树不对**：candidate run 43730492485 FAIL 于 `missing build input: R73 target smali .../source/work/base_decoded/smali/.../AutobuyerSingleBoxView.smali`。
- 工作流要求 `.oreki-private/legacy` = R73 解码树（含 apktool.yml、res/values/public.xml、smali/.../AutobuyerSingleBoxView.smali），并软链到 source/work/base_decoded。
- 已重建 bundle：`/home/oreki/private-staging/r114-bundle/oreki-build-inputs-r114.tar.gz`（471 MB，SHA-256 `8131dfb21219d88ce9340398f22985e077c3d5b66be19f7919e203d5b4257c3b`），legacy=work/base_decoded、baseline/current=work/base_decoded_321、gamejar=5f0fcf39…、modtree=work/mod。
- `android-signing` 变量：URL=assets/751422489、SHA=7d7644f7…（旧）、GAME_JAR_SHA256=5f0fcf39…；审批脚本 PR #112 未合并，但可直接用 `gh api -X POST ... -F 'environment_ids[]=<id>'`。

## 允许改动
- 上传 release asset（OrekiDawson/AD-Oreki-Unified 的 draft release `r114-build-inputs`，--clobber）、`gh variable set --env android-signing`、dispatch/approve candidate-unified、读取 Actions 日志。
## 禁止
- 不改游戏代码/工作流/Ruleset/环境保护；不占 AVD/adb；不发布；不改 versionCode。

## 实施要求
1. 上传新 bundle（background/长命令，注意 run_code 120s 限制可分步）。
2. `gh variable set OREKI_BUILD_BUNDLE_SHA256 --env android-signing --body 8131dfb2…`（URL 若 asset 变化同步更新）。
3. 重新 dispatch candidate：`gh workflow run candidate-unified.yml --ref main -f source_sha=$(git -C android/AD_Oreki_Edition_Android rev-parse origin/main)`，然后审批 pending deployment。
4. 跟踪 run 到结束；若失败，按日志定位**下一个真实缺口**（是输入、AGP 构建、签名还是 verify），给出精确 file:line 与修复建议；不要盲目重跑。
5. 输出报告 `reports/R114-01/agents/ci-r8-candidate-run2.md`：run id/URL、每步状态、失败根因、下一步最小动作；reply ≤12 行。
## §B（23:50，Lead 实测新增）AGP 签名只能出 v2 或 v3 之一，需在候选脚本重签
- 实测：`enableV3Signing=true` → apksigner `v2=false/v3=true`；仅默认（#108 前）→ `v2=true/v3=false`；**显式同时 `enableV2Signing=true + enableV3Signing=true` 仍然 v3-only**（本机 build/r114-sign 实测）。
- 结论：AGP 9.5.1 只签名一种方案，无法通过 signingConfig 同时产出 v2+v3；而 `verify_release.py` 硬口径是 v2+v3。
- 修复方向（最小、保留门禁）：在 candidate 的 AGP 构建后、verify 前，用 apksigner 以同一 keystore **重签**并同时启用 v2+v3：
  `apksigner sign --ks $RUNNER_TEMP/oreki-keys/oreki.jks --ks-pass env:OREKI_KS_PASS --ks-key-alias oreki --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --in app-release.apk --out app-release-signed.apk`（重签后需重新计算 SHA 与 provenance）。
- workflow 已有 `secrets.OREKI_KEYSTORE_B64`/`OREKI_KS_PASS` 与临时 keystore 步骤（origin/main candidate-unified.yml:324-336），可直接复用。
- 请在 PR #107? 不——请在 candidate 相关分支/PR 中实现（不改游戏代码），并本地用 apksigner 验证 v2=true/v3=true；将结果与 run id 写入报告。
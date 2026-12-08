# R114-01 候选 APK AVD 验收 runbook（release-gate-policy 8 项）

依据 `scripts/release-gate-policy.json` 的 `required_checks`：
install-upgrade / launch / apk-signature-version / stage-gate-positive / stage-gate-negative / autobuyer-core / save-import / gui。

## 0. 前置
- 候选 APK 路径与 SHA-256（candidate run 产物，v2+v3 签名）。
- AVD `emulator-5554`（systemd `ad-avd-emulator.service`），`adb root` 可用。
- 证据目录 `reports/R114-01/avd-evidence/acceptance-<sha8>/`。

## 1. 可复用脚本（先跑，自动覆盖 5 项）
```bash
export OREKI_AVD_GATE_AUTHORIZED=1
python3 scripts/tests/r107/avd_gate.py \
  --device emulator-5554 \
  --apk <candidate.apk> \
  --mode all --allow-clear \
  --out-dir reports/R114-01/avd-evidence/acceptance-<sha8>
```
覆盖：install-upgrade、launch、new-save、restart-load、save-file-persist；输出 `acceptance_fragment`。

## 2. 需单独取证的 3 项
### apk-signature-version
```bash
BT=/home/oreki/Android/Sdk/build-tools/37.0.0
$BT/apksigner verify --print-certs <candidate.apk> | grep -E 'Signer #1 certificate SHA-256|Verified using v[0-9]'
$BT/aapt dump badging <candidate.apk> | grep -E '^package:'
```
判据：证书 SHA-256 == `95960bce…3197`；versionCode > 30210000；版本名一致；v2 与 v3 均 Verified。

### stage-gate-positive / stage-gate-negative
- positive：用合法晚期夹具（`reports/R113-01/avd-evidence/...` 或 `savestates/` 经评审存档）导入，逐页导航，确认后期页签可见且无崩溃；截图 + logcat 片段。
- negative：`pm clear` 新档，用 `am start`/UI 尝试直达非法阶段页，确认被原版门禁拦回；记录 logcat 与截图。
- 关键 logcat 过滤：`AndroidRuntime:E`、`OREKI_STAGE`、`ll2.g`/`bm4.g` 相关拒绝日志。

### autobuyer-core / save-import / gui
- autobuyer-core：开启总开关与自动购买器，观察 60–120s 内真实购买日志与资源增长（不得注入资源）；记录前后 `player.json` 关键字段。
- save-import：导出/导入同一存档，比较导入前后关键字段一致（realities/eternities/EP/TT）；不得手工改数值。
- gui：关键页截图（主界面/自动购买器/设置/深色主题/顶栏当前页面），412×915；检查无崩溃、无布局溢出；文件放 `screenshots/`。

## 3. 汇总 acceptance.json
结构参照 `docs/avd-acceptance/2026-11-13-bb5e0432/acceptance.json`（schema/source_sha/candidate_run_id/verification_run_id/apk_sha256/apk_bytes/package/versionName/versionCode/certificate_sha256/device/accepted_at/checks/screenshots/verdict）。
要求：8 项 required_checks 全部有记录；`verdict=PASS` 仅当全部 PASS 或允许的 NOT RUN 状态（`allowed_non_required_states`）；提交到公共 commit 并 pin（release-gate 从 pinned commit 读取）。

## 4. 禁止
- 不得伪造截图/日志/字段；不得通过改存档或注入资源让检查通过；不得用静态检查代替 AVD 真跑。
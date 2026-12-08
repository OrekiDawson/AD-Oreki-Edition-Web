#!/usr/bin/env bash
# R114-01：长跑结束后 AVD acceptance（真实设备，不注入资源）
# 用法：bash reports/R114-01/post_run_acceptance.sh <candidate.apk>
set -uo pipefail
APK=${1:?candidate apk path required}
AD=/home/oreki/AD-Oreki-Unified/android/AD_Oreki_Edition_Android
EV=$AD/reports/R114-01/avd-evidence/acceptance-a12b5cd6
mkdir -p "$EV"
export PATH=/home/oreki/Android/Sdk/platform-tools:$PATH
export ANDROID_HOME=/home/oreki/Android/Sdk
export OREKI_AVD_GATE_AUTHORIZED=1
BT=/home/oreki/Android/Sdk/build-tools/37.0.0

echo "[$(date +%H:%M:%S)] candidate=$APK" | tee "$EV/run.log"
sha256sum "$APK" | tee -a "$EV/run.log"

echo "[1/5] 崩溃/签名/版本静态核查" | tee -a "$EV/run.log"
$BT/aapt dump badging "$APK" > "$EV/aapt-badging.txt" 2>&1
$BT/apksigner verify --min-sdk-version 24 --verbose --print-certs "$APK" > "$EV/apksigner.txt" 2>&1
grep -E '^package:' "$EV/aapt-badging.txt" | tee -a "$EV/run.log"
grep -E 'Verified using v[23]' "$EV/apksigner.txt" | tee -a "$EV/run.log"
grep -E 'certificate SHA-256' "$EV/apksigner.txt" | head -2 | tee -a "$EV/run.log"

echo "[2/5] avd_gate（install-upgrade/launch/new-save/restart-load/persist）" | tee -a "$EV/run.log"
python3 "$AD/scripts/tests/r107/avd_gate.py" --device emulator-5554 --apk "$APK" --mode all --allow-clear --out-dir "$EV" >> "$EV/run.log" 2>&1
echo "avd_gate rc=$?" | tee -a "$EV/run.log"

echo "[3/5] 截图（主界面/设置/自动购买器/深色主题）" | tee -a "$EV/run.log"
mkdir -p "$EV/screenshots"
adb exec-out screencap -p > "$EV/screenshots/01-main.png" 2>/dev/null
ls -la "$EV/screenshots" | tee -a "$EV/run.log"

echo "[4/5] 存档存在性与可解析性" | tee -a "$EV/run.log"
adb shell "cat /data/data/com.oreki.antimatterdimensions/files/player.json" > "$EV/player-after-install.json" 2>/dev/null
python3 -c "import json,sys;d=json.load(open('$EV/player-after-install.json'));print('save ok realities=',(d.get('realities') or {}).get('mantissa'))" | tee -a "$EV/run.log"

echo "[5/5] logcat 崩溃检查" | tee -a "$EV/run.log"
adb logcat -d -s AndroidRuntime:E > "$EV/crash.txt" 2>/dev/null
wc -l "$EV/crash.txt" | tee -a "$EV/run.log"
echo DONE | tee -a "$EV/run.log"
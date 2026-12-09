#!/usr/bin/env bash
set -euo pipefail

if [[ "${GITHUB_ACTIONS:-}" != true || "${RUNNER_ENVIRONMENT:-}" != github-hosted || "${RUNNER_OS:-}" != Linux ]]; then
  echo '仅允许在临时 GitHub 托管 Linux Runner 安装候选 APK' >&2
  exit 1
fi

candidate="${1:?缺少下载制品目录}"
evidence="${2:?缺少独立验收目录}"
mode="${3:-launch}"
case "$mode" in launch|full) ;; *) exit 1 ;; esac
sha="${GITHUB_SHA:?缺少候选源码 SHA}"
apk="$candidate/oreki-android-debug.apk"
app='net.oreki.antimatterdimensions.debug'
serial='emulator-5554'
mkdir -- "$evidence"
apk_hash="$(sha256sum "$apk" | cut -d ' ' -f 1)"
apk_bytes="$(stat -c %s "$apk")"
jq -e --arg sha "$sha" --arg app "$app" --arg hash "$apk_hash" --argjson bytes "$apk_bytes" '
  .source_sha == $sha and .application_id == $app and .apk == "oreki-android-debug.apk"
  and .sha256 == $hash and .bytes == $bytes and .min_sdk == 32 and .abis == ["arm64-v8a","x86_64"]
' "$candidate/manifest.json" >/dev/null

export ANDROID_AVD_HOME
ANDROID_AVD_HOME="$(mktemp -d "${RUNNER_TEMP:?}/oreki-avd.XXXXXXXX")"
adb_tool="${ANDROID_HOME:?}/platform-tools/adb"
adb() { timeout 40 "$adb_tool" -s "$serial" "$@"; }
avdmanager="$(command -v avdmanager)"
emulator="$ANDROID_HOME/emulator/emulator"
state='BOOT'
emulator_pid=''

cleanup() {
  local rc=$?
  trap - EXIT
  if [[ -n "$emulator_pid" ]]; then
    adb logcat -b crash -d > "$evidence/crash.log" 2>&1 || true
    if [[ "$mode" == full ]]; then
      adb logcat -d -t 300 > "$evidence/android-tail.log" 2>&1 || true
    fi
    kill "$emulator_pid" 2>/dev/null || true
  fi
  jq -n --arg sha "$sha" --arg hash "$apk_hash" --arg state "$state" --argjson rc "$rc" '
    {source_sha:$sha, apk_sha256:$hash, last_phase:$state,
     outcome:(if $rc == 0 and ($state == "RESUMED" or $state == "RUNNER_PASSED") then "PASS" else "FAIL" end),
     save_compatibility:"NOT RUN", production_upgrade:"NOT RUN",
     game_evidence:(if $state == "RUNNER_ACTIVE" or $state == "RUNNER_PASSED"
                    then "gameplay/summary.json" else null end)}
  ' > "$evidence/android-emulator.json"
  exit "$rc"
}
trap cleanup EXIT

connected="$(timeout 20 "$adb_tool" devices)"
if grep -Eq "^$serial[[:space:]]" <<< "$connected"; then
  echo "目标模拟器端口已被使用：$serial" >&2
  exit 1
fi
printf 'no\n' | "$avdmanager" create avd --name oreki_candidate \
  --package "system-images;android-37.0;google_apis;x86_64" > "$evidence/avdmanager.log" 2>&1
"$emulator" -avd oreki_candidate -port 5554 -no-window -no-audio -no-boot-anim -no-snapshot \
  -gpu swiftshader -accel on > "$evidence/emulator.log" 2>&1 &
emulator_pid=$!

boot_deadline=$((SECONDS + 300))
until [[ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; do
  if (( SECONDS >= boot_deadline )) || ! kill -0 "$emulator_pid" 2>/dev/null; then
    echo '模拟器未在限期内完成启动' >&2
    exit 1
  fi
  sleep 5
done
[[ "$(adb shell getprop ro.build.version.sdk | tr -d '\r')" == 37 ]]
[[ "$(adb shell getprop ro.product.cpu.abi | tr -d '\r')" == x86_64 ]]
[[ "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" == 1 ]]
installed_before="$(adb shell pm list packages "$app" | tr -d '\r')"
if grep -Fxq "package:$app" <<< "$installed_before"; then
  echo '目标不是全新安装' >&2
  exit 1
fi

state='INSTALL'
adb install "$apk" | tee "$evidence/install.log"
grep -Fxq 'Success' "$evidence/install.log"
activity="$(adb shell cmd package resolve-activity --brief -a android.intent.action.MAIN \
  -c android.intent.category.LAUNCHER "$app" | tr -d '\r' | tail -n 1)"
[[ "$activity" =~ ^net\.oreki\.antimatterdimensions\.debug/[A-Za-z0-9_.]+$ ]]

foreground() {
  local snapshot
  snapshot="$(adb shell dumpsys activity activities | tr -d '\r')" || return 2
  grep -F 'topResumedActivity' <<< "$snapshot" | grep -F " $app/" >/dev/null
}

start_activity() {
  local name="$1"
  adb shell am start -W -n "$activity" | tr -d '\r' | tee "$evidence/$name.log"
  grep -Fxq 'Status: ok' "$evidence/$name.log"
  foreground
}

state='COLD_START'
if [[ "$mode" == full ]]; then
  adb shell svc power stayon true
  adb shell input keyevent KEYCODE_WAKEUP
  adb shell wm dismiss-keyguard
  receipt="$evidence/android-fresh-install.json"
  jq -n --arg sourceSha "$sha" --arg apkSha256 "$apk_hash" --arg serial "$serial" \
    --arg applicationId "$app" --arg activity "$activity" \
    '{$sourceSha, $apkSha256, $serial, $applicationId, $activity, freshInstall:true}' > "$receipt"
  state='RUNNER_ACTIVE'
  timeout --kill-after=30s 195m node scripts/run-r124-full-web.mjs \
    --android-receipt "$receipt" --hosting-backend wasm --out "$evidence/gameplay" \
    --max-min 180 --sample-ms 10000 --shot-ms 300000 --confirm-sec 120
  state='RUNNER_PASSED'
  exit 0
fi
start_activity cold-start
pid_before="$(adb shell pidof "$app" | tr -d '\r')"
[[ "$pid_before" =~ ^[0-9]+$ ]]
state='BACKGROUND'
adb shell input keyevent KEYCODE_HOME
home_deadline=$((SECONDS + 15))
while true; do
  if foreground; then rc=0; else rc=$?; fi
  [[ "$rc" -ne 2 ]]
  if [[ "$rc" == 1 ]]; then break; fi
  (( SECONDS < home_deadline ))
  sleep 1
done

state='RETURN'
start_activity return
[[ "$(adb shell pidof "$app" | tr -d '\r')" == "$pid_before" ]]
adb shell dumpsys activity activities > "$evidence/resumed-activity.log"
state='RESUMED'

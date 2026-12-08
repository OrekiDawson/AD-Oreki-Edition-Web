#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""R116-01：Android 真新档 180 分钟通关长跑（真实 APK + 独占 AVD）。

复用 R115-01 的采样字段与里程碑语义，补齐可直接复核的 verdict.json。
只读 player.json 与 logcat，不写游戏存档、不注入资源、不点游戏内按钮（仅处理启动弹窗）。

用法：
  python3 run_180min.py <out_dir> [seconds]
环境：
  APK_SHA  被测 APK 的 SHA-256（写入 verdict）
  SERIAL   默认 emulator-5554
"""
import datetime
import json
import os
import re
import subprocess
import sys
import time

SERIAL = os.environ.get("SERIAL", "emulator-5554")
PKG = "com.oreki.antimatterdimensions"
FILES = "/data/data/%s/files" % PKG
APK_SHA = os.environ.get("APK_SHA", "")
SAMPLE_INTERVAL = 10          # 秒
SHOT_INTERVAL = 300           # 秒
END_HOLD = 180                # 首次判到终局后继续观察的秒数（防回退）


def sh(cmd, timeout=90):
    return subprocess.run(["adb", "-s", SERIAL, "shell", cmd],
                          capture_output=True, text=True, timeout=timeout)


def num(v):
    if isinstance(v, dict) and "mantissa" in v:
        try:
            return float(v["mantissa"]) * 10.0 ** float(v["exponent"])
        except Exception:
            return None
    return float(v) if isinstance(v, (int, float)) else None


def log_write(path, line):
    with open(path, "a", encoding="utf-8") as f:
        f.write(line + "\n")


def tap_label(labels):
    sh("uiautomator dump /sdcard/ui.xml", timeout=60)
    xml = sh("cat /sdcard/ui.xml", timeout=60).stdout
    for m in re.finditer(r'text="([^"]+)"[^>]*bounds="([^"]+)"', xml):
        text, bounds = m.group(1).strip(), m.group(2)
        if text in labels:
            nums = [int(x) for x in re.findall(r"\d+", bounds)]
            if len(nums) == 4:
                x = (nums[0] + nums[2]) // 2
                y = (nums[1] + nums[3]) // 2
                sh("input tap %d %d" % (x, y))
                return text
    return None


def sample():
    row = {"t": None, "ts": datetime.datetime.now().astimezone().isoformat(timespec="seconds")}
    try:
        d = json.loads(sh("cat %s/player.json" % FILES).stdout)
        for k in ("realities", "eternities", "bigEternities", "eternityPoints",
                  "infinityPoints", "infinities"):
            row[k] = num(d.get(k))
        row["brake"] = bool(d.get("brake", False))
        row["creditsFinished"] = bool(d.get("creditsFinished", False))
        row["isGameEnd"] = bool(d.get("isGameEnd", False))
        row["fullGameCompletions"] = d.get("fullGameCompletions")
        auto = (d.get("auto") or {}).get("eternity") or {}
        row["autoEt"] = bool(auto.get("isActive", False))
        row["autobuyersOn"] = bool((d.get("options") or {}).get("autobuyersOn", False))
        # [R116-03-02] 经济闭环证据：thisReality.maxEP 与 RM 状态。
        # RM 收益公式已从 smali 解出：RM 由 log10(thisReality.maxEP) 决定（见 Issue #163）。
        try:
            rec = d.get("records") or {}
            tr = rec.get("thisReality") or {}
            row["maxEP"] = num(tr.get("maxEP"))
            row["maxIP"] = num(tr.get("maxIP"))
            rl = d.get("reality") or {}
            row["rm"] = num(rl.get("realityMachines"))
            row["maxRM"] = num(rl.get("maxRM"))
            row["imUpBits"] = rl.get("imaginaryUpgradeBits")
            row["imMachines"] = num(rl.get("imaginaryMachines"))
        except Exception:
            pass
        row["saveOk"] = True
    except Exception as exc:
        row["saveOk"] = False
        row["saveErr"] = type(exc).__name__
    return row


def main():
    out = sys.argv[1]
    seconds = int(sys.argv[2]) if len(sys.argv) > 2 else 10800
    os.makedirs(out, exist_ok=True)
    os.makedirs(os.path.join(out, "screens"), exist_ok=True)
    runlog = os.path.join(out, "run.log")

    log_write(runlog, "[%s] prepare: force-stop + install(-r) + pm clear (专用测试包，真新档)" % datetime.datetime.now().strftime("%F %T"))
    sh("am force-stop %s" % PKG)
    # [R116-02-01 修复] 脚本此前不安装 APK，导致所有验证实际跑的是上一次安装的旧包
    # （实测 lastUpdateTime 22:59 未变，后续 4 次方案验证全部无效）。
    # 现在必须显式安装 APK_PATH，并在 run.log 记录安装结果。
    apk_path = os.environ.get("APK_PATH", "")
    if apk_path:
        if not os.path.isfile(apk_path):
            raise SystemExit("APK_PATH not found: %s" % apk_path)
        log_write(runlog, "[%s] install -r %s" % (datetime.datetime.now().strftime("%F %T"), apk_path))
        # adb install 不能走 sh()（sh 会加 "shell" 前缀，adb shell install 不存在）。
        install_result = subprocess.run(
            ["adb", "-s", SERIAL, "install", "-r", apk_path],
            capture_output=True, text=True, timeout=300)
        log_write(runlog, (install_result.stdout or "").strip() or "install rc=%s" % install_result.returncode)
        if install_result.returncode != 0:
            raise SystemExit("adb install failed: %s" % (install_result.stderr or "").strip())
        upd = (sh("dumpsys package %s | grep lastUpdateTime" % PKG).stdout or "").strip()
        log_write(runlog, "[%s] %s" % (datetime.datetime.now().strftime("%F %T"), upd))
    sh("pm clear %s" % PKG)
    sh("logcat -c")
    log_write(runlog, "[%s] apk_sha256=%s" % (datetime.datetime.now().strftime("%F %T"), APK_SHA))
    sh("monkey -p %s -c android.intent.category.LAUNCHER 1" % PKG, timeout=60)
    t0 = time.time()
    log_write(runlog, "[%s] game start epoch=%d" % (datetime.datetime.now().strftime("%F %T"), int(t0)))

    samples = []
    milestones = []
    last_realities = None
    last_shot = -SHOT_INTERVAL
    end_seen_at = None
    taps = 0
    last_dialog = -10.0

    while True:
        el = time.time() - t0
        if el > seconds:
            break
        # 启动/升级弹窗处理（只点“开始游戏/确定/OK”）
        if el - last_dialog > 5 and taps < 10:
            hit = tap_label({"开始游戏", "确定", "OK"})
            if hit:
                taps += 1
                last_dialog = el
                log_write(runlog, "[%s] tap dialog %s at t=%.0fs" % (datetime.datetime.now().strftime("%F %T"), hit, el))
                time.sleep(1.5)
                continue

        row = sample()
        row["t"] = round(el, 1)
        samples.append(row)

        # 里程碑
        if last_realities is None:
            last_realities = row.get("realities") or 0.0
        r = row.get("realities") or 0.0
        if r > last_realities + 1e-9:
            milestones.append({"t": round(el, 1), "event": "realities", "from": last_realities, "to": r})
            log_write(runlog, "[%s] MILESTONE realities %.3g -> %.3g at t=%.1fs" % (
                datetime.datetime.now().strftime("%F %T"), last_realities, r, el))
            last_realities = r

        if row.get("infinities") and row["infinities"] > 0 and not any(m["event"] == "first-infinity" for m in milestones):
            milestones.append({"t": round(el, 1), "event": "first-infinity"})
            log_write(runlog, "[%s] MILESTONE first infinity t=%.1fs" % (datetime.datetime.now().strftime("%F %T"), el))
        if row.get("eternities") and row["eternities"] > 0 and not any(m["event"] == "first-eternity" for m in milestones):
            milestones.append({"t": round(el, 1), "event": "first-eternity"})
            log_write(runlog, "[%s] MILESTONE first eternity t=%.1fs" % (datetime.datetime.now().strftime("%F %T"), el))

        terminal = bool(row.get("creditsFinished")) or bool(row.get("isGameEnd"))
        if terminal and not any(m["event"] == "terminal" for m in milestones):
            milestones.append({"t": round(el, 1), "event": "terminal",
                               "creditsFinished": row.get("creditsFinished"),
                               "isGameEnd": row.get("isGameEnd")})
            log_write(runlog, "[%s] MILESTONE terminal credits=%s gameEnd=%s t=%.1fs" % (
                datetime.datetime.now().strftime("%F %T"), row.get("creditsFinished"), row.get("isGameEnd"), el))
        if terminal and end_seen_at is None:
            end_seen_at = el

        # 每 10 秒一行日志摘要
        if int(el) % 30 < SAMPLE_INTERVAL:
            log_write(runlog, "[%s] t=%.1fs %s" % (
                datetime.datetime.now().strftime("%F %T"), el,
                json.dumps({k: row.get(k) for k in ("realities", "eternities", "bigEternities",
                                                    "eternityPoints", "infinityPoints", "infinities",
                                                    "autoEt", "creditsFinished", "isGameEnd")},
                           ensure_ascii=False)))

        # 周期截图
        if el - last_shot >= SHOT_INTERVAL:
            last_shot = el
            r = subprocess.run(["adb", "-s", SERIAL, "exec-out", "screencap", "-p"], capture_output=True)
            with open(os.path.join(out, "screens", "t%05d.png" % int(el)), "wb") as f:
                f.write(r.stdout)

        # 终局后保持观察 END_HOLD 秒再结束
        if end_seen_at is not None and el - end_seen_at >= END_HOLD:
            log_write(runlog, "[%s] 终局保持 %.0fs 完成，结束跑次" % (datetime.datetime.now().strftime("%F %T"), END_HOLD))
            break
        time.sleep(SAMPLE_INTERVAL)

    elapsed = round(time.time() - t0, 1)
    with open(os.path.join(out, "samples.json"), "w", encoding="utf-8") as f:
        json.dump(samples, f, ensure_ascii=False, indent=1)
    with open(os.path.join(out, "milestones.json"), "w", encoding="utf-8") as f:
        json.dump(milestones, f, ensure_ascii=False, indent=1)

    final = {}
    try:
        final = json.loads(sh("cat %s/player.json" % FILES).stdout)
    except Exception:
        pass
    with open(os.path.join(out, "final-player.json"), "w", encoding="utf-8") as f:
        json.dump(final, f, ensure_ascii=False, indent=1)

    logcat = sh("logcat -d -v time", timeout=180).stdout
    with open(os.path.join(out, "logcat.txt"), "w", encoding="utf-8") as f:
        f.write(logcat)

    # 只统计游戏进程自身的崩溃/ANR；uiautomator dump 等测试工具崩溃不算游戏故障
    fatal = len(re.findall(r"Process: com\.oreki\.antimatterdimensions", logcat))
    anr = len(re.findall(r"ANR in com\.oreki\.antimatterdimensions", logcat))
    terminal = bool(final.get("creditsFinished")) or bool(final.get("isGameEnd"))
    verdict = {
        "duration_seconds": elapsed,
        "apk_sha256": APK_SHA,
        "realities": (final.get("realities") or {}),
        "creditsFinished": bool(final.get("creditsFinished", False)),
        "isGameEnd": bool(final.get("isGameEnd", False)),
        "fullGameCompletions": final.get("fullGameCompletions"),
        "eternities": (final.get("eternities") or {}),
        "milestones": milestones,
        "samples": len(samples),
        "fatal_count": fatal,
        "anr_count": anr,
        "terminal": terminal,
        "wall_clock_within_10800s": elapsed <= 10800,
        "pass": bool(terminal and elapsed <= 10800 and fatal == 0 and anr == 0),
        "generated_at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
    }
    with open(os.path.join(out, "verdict.json"), "w", encoding="utf-8") as f:
        json.dump(verdict, f, ensure_ascii=False, indent=1)
    log_write(runlog, "[%s] VERDICT %s" % (datetime.datetime.now().strftime("%F %T"), json.dumps(verdict, ensure_ascii=False)))
    log_write(runlog, "[%s] run finished" % datetime.datetime.now().strftime("%F %T"))
    print(json.dumps(verdict, ensure_ascii=False))


if __name__ == "__main__":
    main()

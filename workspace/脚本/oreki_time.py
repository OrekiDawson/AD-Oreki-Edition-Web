#!/usr/bin/env python3
"""统一时间工具（工作区级，跨仓库共用）。

规则来源：docs/AGENTS_GLOBAL.md §48「时间信息真实性与时区规范」。

用法：
    python scripts/oreki_time.py              # 2026-11-01T12:40:43+08:00
    python scripts/oreki_time.py --utc        # 2026-11-01T04:40:43Z
    python scripts/oreki_time.py --stamp      # 20261101-124043（文件命名用）
    python scripts/oreki_time.py --date       # 2026-11-01

设计要点：
1. 一律用 datetime.now().astimezone()，**跟随系统时区**，不硬编码 +08:00。
   硬编码的后果：机器时区不是 +08:00 时，会输出一个「标注 +08:00 但实际不是」的错误时间。
2. 不用 TZ 环境变量覆盖。本机 Git Bash 下 `TZ=Asia/Shanghai date` 实测会输出
   `2026-11-01T04:39:52+08:00`（UTC 时刻配 +08:00 标），是错的。
3. 输出严格 ISO 8601，本地带偏移、UTC 带 Z，避免歧义。
"""
from __future__ import annotations

import argparse
import datetime as _dt
import sys


def now_local() -> _dt.datetime:
    """当前本地时间（带系统时区偏移）。"""
    return _dt.datetime.now().astimezone()


def iso_local(dt: _dt.datetime | None = None) -> str:
    """ISO 8601 本地时间，例如 2026-11-01T12:40:43+08:00。"""
    return (dt or now_local()).isoformat(timespec="seconds")


def iso_utc(dt: _dt.datetime | None = None) -> str:
    """ISO 8601 UTC 时间，例如 2026-11-01T04:40:43Z。"""
    u = (dt or now_local()).astimezone(_dt.timezone.utc)
    return u.strftime("%Y-%m-%dT%H:%M:%SZ")


def stamp(dt: _dt.datetime | None = None) -> str:
    """文件名安全的时间戳，例如 20261101-124452。"""
    return (dt or now_local()).strftime("%Y%m%d-%H%M%S")


def human(dt: _dt.datetime | None = None, with_seconds: bool = True) -> str:
    """面向人类阅读的自然时间，例如 2026年11月1日 12:44:52（北京时间）。

    用于任务单、README、开发记录、执行报告、交付文档、巡检报告等人类阅读场景。
    按 AGENTS §49：文档默认用自然时间，不强制 ISO 8601。
    """
    d = dt or now_local()
    if with_seconds:
        return f"{d.year}年{d.month}月{d.day}日 {d.hour:02d}:{d.minute:02d}:{d.second:02d}"
    return f"{d.year}年{d.month}月{d.day}日 {d.hour:02d}:{d.minute:02d}"


def human_short(dt: _dt.datetime | None = None) -> str:
    """省略年份的自然时间，例如 11月1日 12:44（同年内记录用）。"""
    d = dt or now_local()
    return f"{d.month}月{d.day}日 {d.hour:02d}:{d.minute:02d}"


def date_only(dt: _dt.datetime | None = None) -> str:
    return (dt or now_local()).strftime("%Y-%m-%d")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="统一时间输出（默认 ISO 8601，供 Agent 通信与程序使用）")
    g = ap.add_mutually_exclusive_group()
    g.add_argument("--utc", action="store_true", help="输出 UTC（带 Z）")
    g.add_argument("--stamp", action="store_true", help="输出文件名用紧凑时间戳 20261101-124452")
    g.add_argument("--date", action="store_true", help="只输出日期 2026-11-01")
    g.add_argument("--human", action="store_true", help="面向人类阅读：2026年11月1日 12:52:57")
    g.add_argument("--human-short", action="store_true", help="省略年份：11月1日 12:52")
    ap.add_argument("--tz-check", action="store_true", help="打印时区诊断信息")
    args = ap.parse_args(argv)

    now = now_local()

    if args.tz_check:
        off = now.utcoffset()
        total = int(off.total_seconds()) if off else 0
        sign = "+" if total >= 0 else "-"
        hh, mm = divmod(abs(total) // 60, 60)
        print(f"local      : {iso_local(now)}")
        print(f"human      : {human(now)}")
        print(f"utc        : {iso_utc(now)}")
        print(f"tzname     : {now.tzname()}")
        print(f"utcoffset  : {sign}{hh:02d}:{mm:02d}")
        if total != 8 * 3600:
            print("WARNING: 本机时区偏移不是 +08:00，请确认是否符合预期（§48 要求默认 Asia/Shanghai）")
            return 0
        print("ok: 偏移为 +08:00")
        return 0

    if args.utc:
        print(iso_utc(now))
    elif args.stamp:
        print(stamp(now))
    elif args.date:
        print(date_only(now))
    elif args.human:
        print(human(now))
    elif args.human_short:
        print(human_short(now))
    else:
        print(iso_local(now))
    return 0


if __name__ == "__main__":
    sys.exit(main())

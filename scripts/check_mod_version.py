#!/usr/bin/env python3
"""核对统一候选版本、Cargo 清单、锁文件和 Tauri 配置。"""

import json
from pathlib import Path
import re
import tomllib


ROOT = Path(__file__).resolve().parents[1]
VERSION_PATTERN = re.compile(
    rb"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)"
    rb"(?:-(?:alpha|beta|rc)\.[1-9][0-9]*)?\n"
)
RUST_PACKAGES = (("crates/oreki-core", "oreki-core"), ("src-tauri", "oreki-client"))


def require_version(path: str, actual: object, expected: str) -> None:
    if actual != expected:
        raise ValueError(f"{path} 的版本 {actual!r} 与 VERSION 的 {expected} 不一致")


def verify_mod_version(root: Path) -> str:
    raw = (root / "VERSION").read_bytes()
    if not VERSION_PATTERN.fullmatch(raw):
        raise ValueError("VERSION 必须是单行 LF 的 X.Y.Z 或 X.Y.Z-alpha.N / beta.N / rc.N（N 从 1 开始）")
    version = raw[:-1].decode("ascii")

    for directory, name in RUST_PACKAGES:
        manifest_path = f"{directory}/Cargo.toml"
        lock_path = f"{directory}/Cargo.lock"
        manifest = tomllib.loads((root / manifest_path).read_text(encoding="utf-8")).get("package", {})
        if manifest.get("name") != name:
            raise ValueError(f"{manifest_path} 缺少 package.name={name}")
        require_version(manifest_path, manifest.get("version"), version)
        lock = tomllib.loads((root / lock_path).read_text(encoding="utf-8"))
        local = [entry for entry in lock.get("package", []) if entry.get("name") == name and "source" not in entry]
        if len(local) != 1:
            raise ValueError(f"{lock_path} 必须有唯一的本地包 {name}")
        require_version(lock_path, local[0].get("version"), version)

    tauri_path = "src-tauri/tauri.conf.json"
    config = json.loads((root / tauri_path).read_text(encoding="utf-8"))
    require_version(tauri_path, config.get("version"), version)
    return version


if __name__ == "__main__":
    try:
        print(verify_mod_version(ROOT))
    except (OSError, ValueError) as error:
        raise SystemExit(f"统一版本校验失败：{error}") from error

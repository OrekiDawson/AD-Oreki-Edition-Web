import importlib.util
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch


SCRIPT = Path(__file__).resolve().parents[1] / "prepare_tauri_assets.py"
spec = importlib.util.spec_from_file_location("prepare_tauri_assets", SCRIPT)
assets = importlib.util.module_from_spec(spec)
spec.loader.exec_module(assets)


class PrepareTauriAssetsTest(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory()
        self.addCleanup(self.temporary.cleanup)
        self.root = Path(self.temporary.name)
        self.output = self.root / ".tauri-assets"
        self.wasm = self.root / "core.wasm"
        self.wasm.write_bytes(assets.WASM_HEADER)
        self.root_patch = patch.object(assets, "ROOT", self.root)
        self.output_patch = patch.object(assets, "DESTINATION", self.output)
        self.root_patch.start()
        self.output_patch.start()
        self.addCleanup(self.root_patch.stop)
        self.addCleanup(self.output_patch.stop)
        for name in assets.ASSETS:
            path = self.root / name
            if name in ("src", "modules", "public"):
                path.mkdir()
                (path / "asset.txt").write_text(name, encoding="utf-8")
            else:
                path.write_text(name, encoding="utf-8")
        self.web_profile = self.root / assets.BUILD_PROFILE
        self.web_profile.write_bytes(b'export const DEFAULT_HOSTING_CLOCK = "javascript";\n')
        self.checkpoint = self.root / assets.CHECKPOINT_MODULE
        self.checkpoint.parent.mkdir(parents=True)
        self.checkpoint.write_bytes(b'export function installClientCheckpoint() {}\n')

    def test_replaces_only_generated_directory_and_excludes_other_files(self):
        (self.root / "private.txt").write_text("private", encoding="utf-8")
        assets.prepare(self.wasm)
        (self.output / "stale.txt").write_text("old", encoding="utf-8")
        assets.prepare(self.wasm)
        self.assertFalse((self.output / "stale.txt").exists())
        self.assertFalse((self.output / "private.txt").exists())
        self.assertEqual((self.output / "src" / "asset.txt").read_text(encoding="utf-8"), "src")
        self.assertEqual((self.output / "LICENSE").read_text(encoding="utf-8"), "LICENSE")
        self.assertEqual((self.output / "VERSION").read_bytes(), (self.root / "VERSION").read_bytes())
        self.assertEqual((self.output / "public" / assets.WASM_NAME).read_bytes(), assets.WASM_HEADER)
        self.assertIn(b'DEFAULT_HOSTING_CLOCK = "wasm"', (self.output / assets.BUILD_PROFILE).read_bytes())
        self.assertIn(b'installClientCheckpoint();', (self.output / assets.BUILD_PROFILE).read_bytes())
        self.assertEqual((self.output / assets.CHECKPOINT_MODULE).read_bytes(), self.checkpoint.read_bytes())
        self.assertEqual(self.web_profile.read_bytes(), b'export const DEFAULT_HOSTING_CLOCK = "javascript";\n')

    def test_missing_build_profile_preserves_existing_bundle(self):
        assets.prepare(self.wasm)
        self.web_profile.unlink()
        with self.assertRaisesRegex(RuntimeError, "Web 构建配置缺失"):
            assets.prepare(self.wasm)
        self.assertIn(b'DEFAULT_HOSTING_CLOCK = "wasm"', (self.output / assets.BUILD_PROFILE).read_bytes())

    def test_missing_checkpoint_module_preserves_previous_bundle(self):
        assets.prepare(self.wasm)
        self.checkpoint.unlink()
        with self.assertRaisesRegex(RuntimeError, "客户端检查点模块缺失"):
            assets.prepare(self.wasm)
        self.assertTrue((self.output / assets.CHECKPOINT_MODULE).is_file())

    def test_refuses_to_replace_unmarked_directory(self):
        self.output.mkdir()
        sentinel = self.output / "keep.txt"
        sentinel.write_text("keep", encoding="utf-8")
        with self.assertRaises(RuntimeError):
            assets.prepare(self.wasm)
        self.assertEqual(sentinel.read_text(encoding="utf-8"), "keep")

    def test_refuses_directory_with_an_unrecognized_marker(self):
        self.output.mkdir()
        (self.output / assets.MARKER).write_text("unrelated", encoding="utf-8")
        with self.assertRaises(RuntimeError):
            assets.prepare(self.wasm)
        self.assertEqual((self.output / assets.MARKER).read_text(encoding="utf-8"), "unrelated")

    def test_missing_input_leaves_previous_bundle_intact(self):
        assets.prepare(self.wasm)
        (self.root / "index.html").unlink()
        with self.assertRaises(FileNotFoundError):
            assets.prepare(self.wasm)
        self.assertEqual((self.output / "index.html").read_text(encoding="utf-8"), "index.html")

    def test_invalid_wasm_preserves_existing_bundle(self):
        assets.prepare(self.wasm)
        self.wasm.write_bytes(b"not wasm")
        with self.assertRaises(RuntimeError):
            assets.prepare(self.wasm)
        self.assertEqual((self.output / "public" / assets.WASM_NAME).read_bytes(), assets.WASM_HEADER)

    def test_failed_build_preserves_existing_bundle(self):
        assets.prepare(self.wasm)
        with patch.object(assets.subprocess, "run", side_effect=subprocess.CalledProcessError(1, "cargo")):
            with self.assertRaises(subprocess.CalledProcessError):
                assets.prepare(assets.build_shared_wasm())
        self.assertEqual((self.output / "public" / assets.WASM_NAME).read_bytes(), assets.WASM_HEADER)

    def test_public_name_collision_does_not_replace_existing_bundle(self):
        assets.prepare(self.wasm)
        (self.root / "public" / assets.WASM_NAME).write_bytes(b"user file")
        with self.assertRaises(RuntimeError):
            assets.prepare(self.wasm)
        self.assertEqual((self.root / "public" / assets.WASM_NAME).read_bytes(), b"user file")
        self.assertEqual((self.output / "public" / assets.WASM_NAME).read_bytes(), assets.WASM_HEADER)

    def test_failed_install_and_rollback_preserve_previous_bundle(self):
        assets.prepare(self.wasm)
        (self.output / "sentinel.txt").write_text("preserve", encoding="utf-8")
        rename = Path.rename

        def reject_install_and_rollback(path, destination):
            if path.name in ("assets", "previous"):
                raise OSError("simulated rename failure")
            return rename(path, destination)

        with patch.object(Path, "rename", new=reject_install_and_rollback):
            with self.assertRaisesRegex(RuntimeError, "旧资源保留在"):
                assets.prepare(self.wasm)
        candidates = list(self.root.glob(".tauri-stage-*/previous/sentinel.txt"))
        self.assertEqual(len(candidates), 1)
        self.assertEqual(candidates[0].read_text(encoding="utf-8"), "preserve")

    def test_failed_install_restores_previous_bundle(self):
        assets.prepare(self.wasm)
        (self.output / "sentinel.txt").write_text("preserve", encoding="utf-8")
        rename = Path.rename

        def reject_install(path, destination):
            if path.name == "assets":
                raise OSError("simulated install failure")
            return rename(path, destination)

        with patch.object(Path, "rename", new=reject_install):
            with self.assertRaises(OSError):
                assets.prepare(self.wasm)
        self.assertEqual((self.output / "sentinel.txt").read_text(encoding="utf-8"), "preserve")
        self.assertEqual(list(self.root.glob(".tauri-stage-*")), [])


if __name__ == "__main__":
    unittest.main()

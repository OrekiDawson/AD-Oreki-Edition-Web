import importlib.util
from pathlib import Path
import shutil
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("check_mod_version", ROOT / "scripts/check_mod_version.py")
version_check = importlib.util.module_from_spec(spec)
spec.loader.exec_module(version_check)
MANIFESTS = {
    "crates/oreki-core/Cargo.toml": b'version = "',
    "crates/oreki-core/Cargo.lock": b'name = "oreki-core"\nversion = "',
    "src-tauri/Cargo.toml": b'version = "',
    "src-tauri/Cargo.lock": b'name = "oreki-client"\nversion = "',
    "src-tauri/tauri.conf.json": b'"version": "',
}


class ModVersionTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        for name in ("VERSION", *MANIFESTS):
            file = self.root / name
            file.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / name, file)

    def test_checks_production_candidate_files(self):
        self.assertEqual(version_check.verify_mod_version(self.root), (ROOT / "VERSION").read_text().strip())

    def test_rejects_each_manifest_or_lock_drift(self):
        version = version_check.verify_mod_version(self.root)
        for name, marker in MANIFESTS.items():
            with self.subTest(path=name):
                path = self.root / name
                original = path.read_bytes().replace(b"\r\n", b"\n")
                field = marker + version.encode("ascii") + b'"'
                self.assertIn(field, original)
                path.write_bytes(original.replace(field, marker + b'999.0.0"', 1))
                try:
                    with self.assertRaisesRegex(ValueError, "与 VERSION"):
                        version_check.verify_mod_version(self.root)
                finally:
                    path.write_bytes(original)

    def test_rejects_ambiguous_release_identity(self):
        for bad in (b"01.0.0\n", b"0.1.0-beta.01\n", b"0.1.0+reuse\n", b"0.1.0\r\n", b"0.1.0\nextra\n"):
            with self.subTest(bad=bad):
                (self.root / "VERSION").write_bytes(bad)
                with self.assertRaisesRegex(ValueError, "单行 LF"):
                    version_check.verify_mod_version(self.root)

    def test_accepts_a_consistent_prerelease(self):
        previous = version_check.verify_mod_version(self.root).encode("ascii")
        candidate = b"1.2.3-rc.2"
        (self.root / "VERSION").write_bytes(candidate + b"\n")
        for name, marker in MANIFESTS.items():
            path = self.root / name
            original = path.read_bytes().replace(b"\r\n", b"\n")
            path.write_bytes(original.replace(marker + previous + b'"', marker + candidate + b'"', 1))
        self.assertEqual(version_check.verify_mod_version(self.root), candidate.decode("ascii"))

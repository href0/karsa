"""Deterministic adapter and CLI regression; never query a live registry or client."""
from contextlib import redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import uipro as u

# npm ci is replaced by a controlled fixture. The real adapter still stages,
# compares both generated trees, runs its deterministic probe and verifies hashes.
FAKE_NPM = '''#!/usr/bin/env python3
import os, sys
from pathlib import Path
with open(os.environ["UPSTREAM_LOG"], "a") as f:
    f.write(" ".join(sys.argv[1:]) + "\\n")
if sys.argv[1] != "ci" or os.environ.get("UPSTREAM_UNAVAILABLE") == "1":
    sys.exit("registry/cache unavailable")
assert "--prefer-offline" in sys.argv and "--ignore-scripts" in sys.argv
p = Path("node_modules/ui-ux-pro-max-cli/dist/index.js")
p.parent.mkdir(parents=True)
p.write_text("""const fs = require('node:fs');
const agent = process.argv[process.argv.indexOf('--ai')+1];
if (!process.argv.includes('--offline')) throw Error('not offline');
const root = (agent === 'codex' ? '.agents' : '.claude') + '/skills/ui-ux-pro-max';
fs.mkdirSync(root + '/scripts', { recursive: true });
fs.mkdirSync(root + '/data', { recursive: true });
fs.writeFileSync(root + '/SKILL.md', '---\\\\nname: ui-ux-pro-max\\\\n---\\\\n# Synthetic\\\\n');
fs.writeFileSync(root + '/scripts/search.py', 'print("KarsaProbe")\\\\n');
fs.writeFileSync(root + '/data/catalog.csv', 'synthetic\\\\n');
""")
'''


class UpstreamTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.target = self.root / u.NAME
        self.target.mkdir()
        self.doc = self.target / "SKILL.md"
        self.doc.write_text("---\nname: ui-ux-pro-max\n---\n")
        (self.target / "data").mkdir()
        (self.target / "data/catalog.csv").write_text("synthetic")
        (self.target / "scripts").mkdir()
        (self.target / "scripts/search.py").write_text("print('synthetic')")
        shutil.copyfile(u.NOTICE, self.target / "LICENSE.txt")
        self.lock = u.pin(u.TOOLS)
        self.record()

    def record(self):
        marker = dict(package=u.PACKAGE, version=self.lock[0],
                      integrity=self.lock[1], sha256=u.digest(self.target))
        (self.target / u.MARKER).write_text(json.dumps(marker))

    def invoke(self, action):
        with patch.object(u, "TARGET", self.target), patch.object(u, "check_links"), \
                patch.object(sys, "argv", ["uipro.py", action]), redirect_stdout(StringIO()):
            u.main()

    def test_unmanaged_modified_and_unusable(self):
        self.doc.write_text("local edit")
        with self.assertRaisesRegex(ValueError, "Local changes"):
            u.installed(self.target)
        self.record()
        with self.assertRaisesRegex(ValueError, "Unusable"):
            u.installed(self.target)
        (self.target / u.MARKER).unlink()
        with self.assertRaisesRegex(ValueError, "Unmanaged"):
            u.installed(self.target)
        self.assertEqual(self.doc.read_text(), "local edit")

    def test_local_check_and_install_do_not_query_registry(self):
        with patch.object(u, "latest", side_effect=OSError("offline")) as lookup:
            self.invoke("check")
            self.invoke("install")
            lookup.assert_not_called()
            with self.assertRaisesRegex(ValueError, "freshness unknown"):
                self.invoke("freshness")
        with patch.object(u, "installed", return_value=None):
            with self.assertRaisesRegex(ValueError, "Missing"):
                self.invoke("check")
        with patch.object(u, "installed", return_value=("1.0.0", self.lock[1])):
            with self.assertRaisesRegex(ValueError, "Mismatched"):
                self.invoke("check")

    def test_license_change(self):
        with patch.object(u, "run", return_value='{"license":"changed"}'):
            with self.assertRaisesRegex(ValueError, "license"):
                u.latest()

    def test_failed_verification_restores_existing_files(self):
        tools = self.root / "tools"
        work = self.root / "staging"
        skill = work / u.NAME
        tools.mkdir()
        shutil.copytree(self.target, skill)
        for f in ("package.json", "package-lock.json"):
            (tools / f).write_text("old")
            (work / f).write_text("new")
        with patch.object(u, "TOOLS", tools), patch.object(u, "TARGET", self.target), \
                patch.object(u, "pin", return_value=self.lock), \
                patch.object(u, "repair_native", side_effect=ValueError("links")):
            with self.assertRaisesRegex(ValueError, "links"):
                u.publish(work, skill, self.lock)
        self.assertEqual(u.installed(self.target), self.lock)
        self.assertEqual((tools / "package-lock.json").read_text(), "old")
        self.assertEqual((tools / "package.json").read_text(), "old")

    def test_notice(self):
        self.assertIn("Copyright (c) 2024 Next Level Builder", u.NOTICE.read_text())
        if u.TARGET.exists():
            self.assertEqual(u.installed(u.TARGET), self.lock)
            self.assertEqual((u.TARGET / "LICENSE.txt").read_bytes(), u.NOTICE.read_bytes())


class ProvisioningTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.base = Path(tmp.name)
        self.project = self.base / "project"
        self.payload = self.project / "karsa/skills" / u.NAME
        self.paths = [self.project / agent / "skills" / u.NAME for agent in (".agents", ".claude")]
        bin_dir = self.base / "bin"
        bin_dir.mkdir()
        npm = bin_dir / "npm"
        npm.write_text(FAKE_NPM)
        npm.chmod(0o755)
        self.log = self.base / "npm.log"
        self.env = dict(os.environ, PATH=f"{bin_dir}{os.pathsep}{os.environ['PATH']}", UPSTREAM_LOG=str(self.log))

    def run_command(self, args, *, unavailable=False):
        run = subprocess.run(args, capture_output=True, text=True,
                             env=dict(self.env, UPSTREAM_UNAVAILABLE="1" if unavailable else "0"), timeout=30)
        return run.returncode, run.stdout + run.stderr

    def cli(self, action, *flags, unavailable=False):
        return self.run_command(["node", str(u.ROOT / "cli"), action, str(self.project), *flags], unavailable=unavailable)

    def adapter(self, action, *, unavailable=False):
        return self.run_command([sys.executable, "-B", str(self.project / "karsa/scripts/uipro.py"), action], unavailable=unavailable)

    def npm_calls(self):
        return self.log.read_text().splitlines() if self.log.exists() else []

    def assert_ready(self):
        self.assertTrue(all(p.is_symlink() and p.samefile(self.payload) for p in self.paths))
        marker = json.loads((self.payload / u.MARKER).read_text())
        self.assertEqual((marker["version"], marker["integrity"]), u.pin(u.TOOLS))
        self.assertEqual(marker["sha256"], u.digest(self.payload))
        manifest = json.loads((self.project / "karsa/manifest.json").read_text())
        self.assertEqual(len(manifest["skills"]), 17)
        self.assertNotIn(u.NAME, manifest["skills"])
        self.assertEqual(self.adapter("check", unavailable=True)[0], 0)

    def test_fresh_default_reuse_and_offline_repair(self):
        self.assertEqual(self.cli("init", "--dry-run")[0], 0)
        self.assertFalse(self.project.exists())
        self.assertEqual(self.npm_calls(), [])
        code, output = self.cli("init")
        self.assertEqual(code, 0, output)
        self.assertIn("valid pinned", output)
        self.assert_ready()
        self.assertEqual(len(self.npm_calls()), 1)
        old = (self.payload / u.MARKER).stat().st_mtime_ns
        for path in self.paths:
            path.unlink()
        self.assertNotEqual(self.adapter("check")[0], 0)
        code, output = self.cli("init", unavailable=True)
        self.assertEqual(code, 0, output)
        self.assert_ready()
        self.assertEqual(len(self.npm_calls()), 1)
        self.assertEqual((self.payload / u.MARKER).stat().st_mtime_ns, old)
        self.assertEqual(self.cli("init", unavailable=True)[0], 0)
        self.assertEqual(len(self.npm_calls()), 1)
        code, output = self.adapter("freshness", unavailable=True)
        self.assertNotEqual(code, 0)
        self.assertIn("freshness unknown", output)
        self.assert_ready()
        self.assertEqual(len(self.npm_calls()), 2)
        self.assertEqual(self.cli("init", "--no-upstream", unavailable=True)[0], 0)
        self.assert_ready()
        code, output = self.cli("remove", "--dry-run")
        self.assertEqual(code, 0, output)
        self.assertIn("Would remove " + str(self.payload), output)
        self.assertNotIn("keep      karsa/skills/ui-ux-pro-max", output)
        self.assert_ready()
        code, output = self.cli("remove")
        self.assertEqual(code, 0, output)
        self.assertFalse(self.payload.exists())
        self.assertTrue(all(not p.is_symlink() for p in self.paths))

    def test_opt_out_failure_retry_and_check(self):
        self.assertEqual(self.cli("init", "--no-upstream")[0], 0)
        self.assertFalse(self.payload.exists())
        code, output = self.cli("check", unavailable=True)
        self.assertEqual(code, 3, output)
        self.assertIn("visual readiness not established", output)
        self.assertEqual(self.npm_calls(), [])
        code, output = self.cli("init", unavailable=True)
        self.assertEqual(code, 2, output)
        self.assertIn("visual readiness NOT achieved", output)
        self.assertTrue((self.project / "karsa/manifest.json").is_file())
        self.assertFalse(self.payload.exists())
        self.assertEqual(self.cli("init")[0], 0)
        self.assert_ready()
        previous = (self.payload / u.MARKER).read_bytes()
        self.assertNotEqual(self.adapter("sync", unavailable=True)[0], 0)
        self.assertEqual((self.payload / u.MARKER).read_bytes(), previous)
        self.assert_ready()

    def test_unmanaged_payload_and_alias_keep(self):
        self.assertEqual(self.cli("init", "--no-upstream")[0], 0)
        self.payload.mkdir()
        local = self.payload / "SKILL.md"
        local.write_text("Unmanaged content")
        code, output = self.cli("init")
        self.assertEqual(code, 2, output)
        self.assertIn("Unmanaged", output)
        self.assertEqual(local.read_text(), "Unmanaged content")
        self.assertEqual(self.npm_calls(), [])
        shutil.rmtree(self.payload)
        self.assertEqual(self.cli("init")[0], 0)
        self.paths[0].unlink()
        # An absolute alias is not the exact managed relative link.
        self.paths[0].symlink_to(self.payload, target_is_directory=True)
        code, output = self.cli("remove")
        self.assertEqual(code, 0, output)
        self.assertTrue(self.paths[0].samefile(self.payload))
        self.assertTrue(self.payload.is_dir())
        self.assertFalse(self.paths[1].is_symlink())

    def test_collisions_and_corruption_preserved(self):
        self.assertEqual(self.cli("init", "--no-upstream")[0], 0)
        self.paths[0].mkdir()
        user_file = self.paths[0] / "SKILL.md"
        user_file.write_text("My own upstream")
        code, output = self.cli("init")
        self.assertEqual(code, 2, output)
        self.assertIn("Unmanaged", output)
        self.assertEqual(user_file.read_text(), "My own upstream")
        self.assertEqual(self.npm_calls(), [])
        shutil.rmtree(self.paths[0])
        self.assertEqual(self.cli("init")[0], 0)
        self.paths[0].unlink()
        self.paths[0].symlink_to(self.base, target_is_directory=True)
        self.assertNotEqual(self.adapter("check")[0], 0)
        self.assertEqual(self.cli("init")[0], 2)
        self.assertEqual(self.paths[0].resolve(), self.base)
        self.paths[0].unlink()
        self.assertEqual(self.cli("init")[0], 0)
        file = self.payload / "SKILL.md"
        file.write_text("My local changes")
        self.assertNotEqual(self.adapter("check")[0], 0)
        self.assertEqual(self.cli("init")[0], 2)
        self.assertEqual(file.read_text(), "My local changes")
        self.assertEqual(self.cli("remove")[0], 0)
        self.assertEqual(file.read_text(), "My local changes")


if __name__ == "__main__":
    unittest.main()

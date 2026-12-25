"""Offline regression tests for upstream selection and local changes."""
from contextlib import redirect_stdout
from io import StringIO
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import uipro as u


class UpstreamTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.target = self.root / u.NAME
        self.target.mkdir()
        self.doc = self.target / "SKILL.md"
        self.doc.write_text("example")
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

    def test_unmanaged_or_modified(self):
        self.doc.write_text("local edit")
        with self.assertRaisesRegex(ValueError, "Local changes"):
            u.installed(self.target)
        (self.target / u.MARKER).unlink()
        with self.assertRaisesRegex(ValueError, "Unmanaged"):
            u.installed(self.target)
        self.assertEqual(self.doc.read_text(), "local edit")

    def test_check_detects_stale_or_unreachable_registry(self):
        with patch.object(u, "latest", return_value=self.lock):
            self.invoke("check")
        with patch.object(u, "latest", return_value=("999.0.0", "new")):
            with self.assertRaisesRegex(ValueError, "uipro.py sync"):
                self.invoke("check")
        with patch.object(u, "latest", return_value=self.lock), patch.object(u, "installed", return_value=None):
            with self.assertRaisesRegex(ValueError, "Missing.*uipro.py install"):
                self.invoke("check")
        with patch.object(u, "latest", side_effect=OSError("offline")) as lookup:
            self.invoke("install")
            lookup.assert_not_called()
            with self.assertRaises(OSError):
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
        skill.mkdir(parents=True)
        for f in ("package.json", "package-lock.json"):
            (tools / f).write_text("old")
            (work / f).write_text("new")
        with patch.object(u, "TOOLS", tools), patch.object(u, "TARGET", self.target), \
                patch.object(u, "check_links", side_effect=ValueError("links")):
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


if __name__ == "__main__":
    unittest.main()

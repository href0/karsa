"""Install one shared UI/UX Pro Max skill through a staged npm CLI."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

from check_agent_links import ROOT, check_links

PACKAGE = "ui-ux-pro-max-cli"
NAME = "ui-ux-pro-max"
TOOLS = ROOT / "tools/uipro"
TARGET = ROOT / "skills" / NAME
NOTICE = ROOT / "licenses/ui-ux-pro-max-MIT.txt"
MARKER = ".karsa-source.json"
FLAGS = ["--registry=https://registry.npmjs.org", "--fetch-retries=1",
         "--fetch-timeout=20000", "--ignore-scripts", "--no-bin-links", "--no-audit", "--no-fund"]


def run(cwd, *args):
    proc = subprocess.run(args, cwd=cwd, text=True, capture_output=True, timeout=120)
    if proc.returncode:
        raise ValueError(f"{args[0]} failed: {proc.stderr[-600:]}")
    return proc.stdout


def latest():
    # An empty metadata cache prevents offline fallback from masquerading as fresh.
    with tempfile.TemporaryDirectory() as cache:
        raw = run(ROOT, "npm", "view", PACKAGE + "@latest", "version",
                  "dist.integrity", "license", "--json", "--cache", cache, *FLAGS)
    data = json.loads(raw)
    if data["license"] != "MIT" or not re.fullmatch(r"\d+\.\d+\.\d+", data["version"]):
        raise ValueError("Unexpected upstream version or license. Review before upgrading.")
    return data["version"], data["dist.integrity"]


def pin(folder):
    version = json.loads((folder / "package.json").read_text())["dependencies"][PACKAGE]
    lock = json.loads((folder / "package-lock.json").read_text())["packages"]
    entry = lock["node_modules/" + PACKAGE]
    if (entry["version"] != version or lock[""]["dependencies"][PACKAGE] != version
            or entry["license"] != "MIT" or not entry["integrity"].startswith("sha512-")):
        raise ValueError("Inconsistent npm lock or license")
    return version, entry["integrity"]


def digest(folder):
    result = hashlib.sha256()
    for path in sorted(folder.rglob("*")):
        if path.is_symlink():
            raise ValueError(f"Unexpected link inside generated skill: {path}")
        rel = path.relative_to(folder)
        if path.is_file() and str(rel) != MARKER and "__pycache__" not in rel.parts:
            result.update(rel.as_posix().encode() + b"\0" + hashlib.sha256(path.read_bytes()).digest())
    return result.hexdigest()


def installed(folder):
    if folder.is_symlink():
        raise ValueError(f"Refusing to replace symlink {folder}")
    if not folder.exists():
        return None
    if not (folder / MARKER).is_file():
        raise ValueError("Unmanaged skill found. Preserve it separately before installing.")
    data = json.loads((folder / MARKER).read_text())
    if data["package"] != PACKAGE or data["sha256"] != digest(folder):
        raise ValueError("Local changes detected. Preserve them before reinstalling.")
    return data["version"], data["integrity"]


def stage(work, expected):
    for name in ("package.json", "package-lock.json"):
        shutil.copyfile(TOOLS / name, work / name)
    if pin(work) != expected:
        if pin(work)[0] == expected[0]:
            raise ValueError("Registry integrity changed for an existing version")
        run(work, "npm", "install", "--package-lock-only", "--save-exact",
            f"{PACKAGE}@{expected[0]}", *FLAGS)
    if pin(work) != expected:
        raise ValueError("Registry and npm lock disagree")
    run(work, "npm", "ci", *FLAGS)
    cli = work / "node_modules" / PACKAGE / "dist/index.js"
    outputs = []
    for agent, parent in (("codex", ".agents"), ("claude", ".claude")):
        dest = work / agent
        dest.mkdir()
        run(dest, "node", str(cli), "init", "--ai", agent, "--offline")
        skill = dest / parent / "skills" / NAME
        digest(skill)
        doc = skill / "SKILL.md"
        content = doc.read_text().replace(".claude/skills/", ".agents/skills/")
        if f"name: {NAME}\n" not in content or not (skill / "data").is_dir():
            raise ValueError(f"Unexpected upstream layout for {agent}")
        doc.write_text(re.sub(r"^# .*", "# ui-ux-pro-max", content, count=1, flags=re.M))
        outputs.append(skill)
    skill, other = outputs
    if digest(skill) != digest(other):
        raise ValueError("Agent templates diverged. Review before sharing one skill.")
    sample = run(skill, sys.executable, "-B", "scripts/search.py", "grocery retail POS",
                 "--design-system", "-p", "KarsaProbe")
    if "KarsaProbe" not in sample:
        raise ValueError("Design system smoke test failed")
    shutil.copyfile(NOTICE, skill / "LICENSE.txt")
    meta = dict(package=PACKAGE, version=expected[0], integrity=expected[1], sha256=digest(skill))
    (skill / MARKER).write_text(json.dumps(meta, indent=2) + "\n")
    return skill


def publish(work, skill, previous):
    if installed(TARGET) != previous:
        raise ValueError("Installation changed during staging. Retry.")
    pairs = [(skill, TARGET)] + [(work / n, TOOLS / n) for n in ("package.json", "package-lock.json")]
    changes = []
    try:
        for src, dst in pairs:
            backup = work / ("old-" + dst.name)
            if dst.exists():
                dst.rename(backup)
            changes.append((src, dst, backup))
            src.rename(dst)
        check_links()
        if installed(TARGET) != pin(TOOLS):
            raise ValueError("Post-install version mismatch")
    except BaseException:
        for src, dst, backup in reversed(changes):
            if dst.exists():
                dst.rename(src)
            if backup.exists():
                backup.rename(dst)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["check", "sync", "install"])
    action = parser.parse_args().command
    check_links()
    locked, current = pin(TOOLS), installed(TARGET)
    print("Pinned:", locked[0], "Installed:", current[0] if current else "missing")
    expected = locked if action == "install" else latest()
    print("Pinned mode, freshness unknown" if action == "install" else "npm latest: " + expected[0])
    if current == expected == locked:
        print("Shared skill matches the selected release.")
        return
    if action == "check":
        raise ValueError("Missing. Run python3 scripts/uipro.py install" if current is None else
                         "Not the newest release. Go on with it, or upgrade with python3 scripts/uipro.py sync")
    with tempfile.TemporaryDirectory(dir=ROOT, prefix=".uipro-stage-") as tmp:
        work = Path(tmp)
        skill = stage(work, expected)
        publish(work, skill, current)
    print("Installed", NAME, expected[0], "for Codex and Claude Code. Restart active sessions.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.SubprocessError) as exc:
        raise SystemExit(f"Upstream verification failed: {exc}") from exc

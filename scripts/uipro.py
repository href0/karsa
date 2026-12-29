"""Install one shared UI/UX Pro Max skill through a staged npm CLI."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

from check_agent_links import ROOT, check_links

PROJECT = None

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


def valid_integrity(value):
    if not isinstance(value, str) or not value.startswith("sha512-"):
        return False
    try:
        return len(base64.b64decode(value[7:], validate=True)) == 64
    except ValueError:
        return False


def latest():
    # An empty metadata cache prevents offline fallback from masquerading as fresh.
    with tempfile.TemporaryDirectory() as cache:
        raw = run(ROOT, "npm", "view", PACKAGE + "@latest", "version",
                  "dist.integrity", "license", "--json", "--cache", cache, *FLAGS)
    data = json.loads(raw)
    if data["license"] != "MIT" or not re.fullmatch(r"\d+\.\d+\.\d+", data["version"]) or not valid_integrity(data["dist.integrity"]):
        raise ValueError("Unexpected upstream version or license. Review before upgrading.")
    return data["version"], data["dist.integrity"]


def pin(folder):
    version = json.loads((folder / "package.json").read_text())["dependencies"][PACKAGE]
    lock = json.loads((folder / "package-lock.json").read_text())["packages"]
    entry = lock["node_modules/" + PACKAGE]
    if (entry["version"] != version or lock[""]["dependencies"][PACKAGE] != version
            or not re.fullmatch(r"\d+\.\d+\.\d+", version)
            or entry["license"] != "MIT" or not valid_integrity(entry["integrity"])):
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


def required(folder):
    doc = folder / "SKILL.md"
    if not doc.is_file() or not (folder / "scripts/search.py").is_file() or not (folder / "data").is_dir():
        raise ValueError("Unusable upstream: required skill, search or data entry is missing")
    if not any(p.is_file() for p in (folder / "data").rglob("*")):
        raise ValueError("Unusable upstream: empty data")
    if f"name: {NAME}\n" not in doc.read_text().replace("\r\n", "\n"):
        raise ValueError("Unusable upstream: incorrect skill name")
    if not (folder / "LICENSE.txt").is_file() or (folder / "LICENSE.txt").read_bytes() != NOTICE.read_bytes():
        raise ValueError("Unusable upstream: missing or mismatched license")


def installed(folder):
    if folder.is_symlink():
        raise ValueError(f"Refusing to replace symlink {folder}")
    if not folder.exists():
        return None
    if not folder.is_dir() or (folder / MARKER).is_symlink() or not (folder / MARKER).is_file():
        raise ValueError("Unmanaged skill found. Preserve it separately before installing.")
    data = json.loads((folder / MARKER).read_text())
    if not isinstance(data, dict) or data.get("package") != PACKAGE or data.get("sha256") != digest(folder):
        raise ValueError("Local changes detected. Preserve them before reinstalling.")
    if not re.fullmatch(r"\d+\.\d+\.\d+", data.get("version", "")) or not valid_integrity(data.get("integrity")):
        raise ValueError("Unusable upstream: invalid marker")
    required(folder)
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
    run(work, "npm", "ci", "--prefer-offline", *FLAGS)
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
    required(skill)
    return skill


def publish(work, skill, previous, previous_pin=None):
    if installed(TARGET) != previous:
        raise ValueError("Installation changed during staging. Retry.")
    if previous_pin is not None and pin(TOOLS) != previous_pin:
        raise ValueError("Pin changed during staging. Retry.")
    pairs = [(skill, TARGET)] + [(work / n, TOOLS / n) for n in ("package.json", "package-lock.json")
                                if (work / n).read_bytes() != (TOOLS / n).read_bytes()]
    changes = []
    try:
        for src, dst in pairs:
            backup = work / ("old-" + dst.name)
            if dst.exists():
                dst.rename(backup)
            changes.append((src, dst, backup))
            src.rename(dst)
        if installed(TARGET) != pin(TOOLS):
            raise ValueError("Post-install version mismatch")
        repair_native()
    except BaseException:
        for src, dst, backup in reversed(changes):
            if dst.exists():
                dst.rename(src)
            if backup.exists():
                backup.rename(dst)
        raise


# The upstream skill's own instructions use native-relative script paths.
# Relative directory aliases keep those paths working with one unmodified data tree.
def project_paths(project, removal=False):
    global PROJECT, ROOT, TOOLS, TARGET, NOTICE
    PROJECT = project.resolve()
    ROOT = PROJECT / "karsa"
    if ROOT.is_symlink() or (ROOT / "manifest.json").is_symlink() or not (ROOT / "manifest.json").is_file():
        raise ValueError("Expected an initialized project with a local karsa manifest")
    for rel in ("tools/uipro", "skills", "licenses"):
        path = ROOT / rel
        # Do not write or read a payload or pins through foreign links.
        if path.resolve() != path or (not removal and not path.is_dir()):
            raise ValueError(f"Unsafe or missing toolkit directory: {rel}")
    TOOLS = ROOT / "tools/uipro"
    TARGET = ROOT / "skills" / NAME
    NOTICE = ROOT / "licenses/ui-ux-pro-max-MIT.txt"
    for file in (TOOLS / "package.json", TOOLS / "package-lock.json", NOTICE):
        if file.is_symlink() or (not removal and not file.is_file()):
            raise ValueError(f"Unsafe or missing upstream input: {file.name}")


def native_paths():
    if PROJECT is None:
        return []
    result = []
    for agent in (".agents", ".claude"):
        parent = (PROJECT / agent / "skills").resolve()
        if not parent.is_relative_to(PROJECT) or parent.is_relative_to(ROOT):
            raise ValueError(f"Native path leads outside its project skills: {parent}")
        path = parent / NAME
        if path not in result:
            result.append(path)
    return result


def alias_target(path):
    return os.path.relpath(TARGET, path.parent)


def owned_alias(path):
    return path.is_symlink() and os.readlink(path) == alias_target(path)


def native_state():
    missing = []
    for path in native_paths():
        if owned_alias(path):
            # A dangling managed alias is repairable by installing the payload.
            continue
        if path.exists() or path.is_symlink():
            raise ValueError(f"Unmanaged or incorrect native path: {path}; preserve it separately")
        missing.append(path)
    return missing


def repair_native():
    if PROJECT is None:
        check_links(ROOT)
        return
    missing = native_state()
    created = []
    try:
        for path in missing:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.symlink_to(alias_target(path), target_is_directory=True)
            created.append(path)
        if native_state() or not all(path.samefile(TARGET) for path in native_paths()):
            raise ValueError("Native paths are incomplete or resolve incorrectly")
    except BaseException:
        for path in created:
            if owned_alias(path):
                path.unlink()
        raise


def remove_local(dry=False):
    # Only remove exact managed aliases, and never follow an unrelated path.
    retain = False
    for path in native_paths():
        if owned_alias(path):
            print("Would remove" if dry else "Removing", path)
            if not dry:
                path.unlink()
        elif path.exists() or path.is_symlink():
            print("Keeping unmanaged or modified native entry:", path)
            if path.exists() and TARGET.exists() and path.samefile(TARGET):
                retain = True
    if retain:
        print("Keeping payload referenced by an unmanaged alias:", TARGET)
        return
    try:
        current = installed(TARGET)
    except (ValueError, OSError, KeyError, TypeError) as error:
        print("Keeping upstream payload:", error)
        return
    if current:
        print("Would remove" if dry else "Removing", TARGET)
        if not dry:
            shutil.rmtree(TARGET)


def local_state(locked, current):
    if current is None:
        raise ValueError("Missing upstream; run uipro.py install")
    if current != locked:
        raise ValueError("Mismatched local pin; run uipro.py install")
    if PROJECT is None:
        check_links(ROOT)
    elif native_state() or not all(path.samefile(TARGET) for path in native_paths()):
        raise ValueError("Missing native paths; run uipro.py install to repair")
    print("Local visual readiness: valid pinned", locked[0])
    print("Canonical skill and both native paths verified structurally; actual client discovery not tested.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["check", "freshness", "sync", "install", "remove"])
    parser.add_argument("--project", type=Path, help="Initialized project (used by the checkout CLI)")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    action = args.command
    if args.dry_run and action != "remove":
        parser.error("--dry-run is for remove")
    if args.project:
        project_paths(args.project, action == "remove")
    elif (ROOT / "manifest.json").is_file():
        project_paths(ROOT.parent, action == "remove")
    if action == "remove":
        remove_local(args.dry_run)
        return

    locked = pin(TOOLS)
    if action == "freshness":
        # Registry access is intentionally separate from local readiness.
        try:
            remote = latest()
        except (OSError, ValueError, KeyError, subprocess.SubprocessError) as error:
            raise ValueError(f"Remote freshness unknown: {error}; run check for local readiness") from error
        print("Pinned:", locked[0], "npm latest:", remote[0])
        if remote != locked:
            raise ValueError("Pinned release differs from npm latest; upgrade only with authorized sync")
        print("Remote freshness verified; run check for local readiness.")
        return

    current = installed(TARGET)
    print("Pinned:", locked[0], "Installed:", current[0] if current else "missing")
    if action == "check":
        local_state(locked, current)
        print("Remote freshness unknown (not queried).")
        return

    # Check conflict paths before staging / replacing any payload.
    if PROJECT is None:
        check_links(ROOT)
    else:
        native_state()
    expected = locked if action == "install" else latest()
    print("Pinned mode; remote freshness unknown" if action == "install" else "npm latest: " + expected[0])
    if current == expected == locked:
        repair_native()
    else:
        with tempfile.TemporaryDirectory(dir=ROOT, prefix=".uipro-stage-") as tmp:
            work = Path(tmp)
            skill = stage(work, expected)
            publish(work, skill, current, locked)
    local_state(expected, installed(TARGET))
    print("Restart active sessions if native entries changed.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as exc:
        raise SystemExit(f"Upstream verification failed: {exc}")

"""Run repository integrity and HTTP smoke tests from a clean process."""
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
POS = ROOT / "examples/raka-pos"


def check_docs():
    for path in ROOT.rglob("*.md"):
        if path.is_relative_to(ROOT / "skills/ui-ux-pro-max") or "node_modules" in path.parts:
            continue
        text = path.read_text()
        for link in re.findall(r"\]\(([^)]+)\)", text):
            if "://" not in link:
                assert (path.parent / link.split("#")[0]).exists(), (path, link)
    skills = list((ROOT / "skills").glob("karsa-*/SKILL.md"))
    assert skills
    for path in skills:
        content = path.read_text()
        assert content.startswith("---\nname: " + path.parent.name + "\ndescription: ")
        assert "## Completion check" in content
    for path in (ROOT / "examples").rglob("*.json"):
        json.loads(path.read_text())
    for html in (ROOT / "examples").rglob("*.html"):
        text = html.read_text()
        for src in re.findall(r'(?:href|src)="([^"]+)"', text):
            assert (html.parent / src).is_file(), src
        for body in re.findall(r"<script>(.*?)</script>", text, re.S):
            subprocess.run(["node", "--check"], input=body, text=True, check=True)
    subprocess.run(["node", "--check", str(POS / "studio/icons.js")], check=True)
    print(len(skills), "skills and local references checked")


def check_examples():
    subprocess.run(["node", str(ROOT / "scripts/check_studio.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/check_studio_text.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/check_gallery.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/check_mock.mjs")], check=True)
    for path in sorted((ROOT / "examples").glob("*/check.mjs")):
        subprocess.run(["node", str(path)], check=True)


def check_contracts():
    tool = ROOT / "tools/contract"
    if subprocess.run(["node", str(tool / "contract.mjs"), "check", "examples", "templates"], cwd=ROOT).returncode:
        raise SystemExit("Contract check failed, see the message above")
    subprocess.run(["node", str(tool / "test.mjs")], check=True)


def check_traces():
    tool = ROOT / "tools/trace"
    if subprocess.run(["node", str(tool / "trace.mjs"), "check", "examples"], cwd=ROOT).returncode:
        raise SystemExit("Trace check failed, see the message above")
    subprocess.run(["node", str(tool / "test.mjs")], check=True)
    # Every Raka test in TESTS.md is a case for all servers, a test of the service alone or a journey of the client page, and the reverse.
    written = set(re.findall(r"^\| (TC-\d+) \|", (POS / "TESTS.md").read_text(), re.M))
    run = {case["id"] for case in json.loads((POS / "provider-cases.json").read_text())["cases"]}
    run |= set(re.findall(r"^ +# (TC-\d+)", (POS / "service/test.py").read_text(), re.M))
    run |= set(re.findall(r'^ +id: "(TC-\d+)"', (POS / "client/journeys.mjs").read_text(), re.M))
    assert written == run, ("Raka tests differ between TESTS.md and what runs", sorted(written ^ run))


def check_client():
    subprocess.run(["node", str(ROOT / "tools/client/client.mjs"), "examples/raka-pos", "examples/raka-pos/client", "--global", "RakaApi", "--check"], cwd=ROOT, check=True)
    subprocess.run(["node", str(ROOT / "tools/client/test.mjs")], check=True)
    subprocess.run(["node", str(POS / "client/test.mjs")], check=True)


def check_journeys():
    subprocess.run(["node", str(ROOT / "tools/journey/test.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "tools/journey/journey.mjs"), str(POS)], check=True)


def check_cli():
    subprocess.run(["node", str(ROOT / "cli/test.mjs")], check=True)
    subprocess.run(["node", str(ROOT / "scripts/test_removal.mjs")], check=True)


def check_providers():
    subprocess.run(["node", str(ROOT / "tools/provider/test.mjs")], check=True)
    subprocess.run([sys.executable, str(POS / "service/test.py")], check=True)


def check_scripts():
    for name in ("next.py", "check_agent_links.py", "check_skills.py", "test_uipro.py"):
        subprocess.run([sys.executable, str(ROOT / "scripts" / name)], check=True)


if __name__ == "__main__":
    # A failed part does not hide the next one.
    failed = []
    for part in (check_scripts, check_docs, check_examples, check_contracts, check_traces, check_client, check_journeys, check_cli, check_providers):
        try:
            part()
        except (AssertionError, SystemExit, subprocess.CalledProcessError) as error:
            failed.append(f"{part.__name__}: {error}")
        sys.stdout.flush()
    print("NOT RUN: the interaction test of the studio needs a browser. Pull requests run it. After a change to studio/ or a prototype, run `python3 -m http.server` in the root and open /scripts/studio_regression.html")
    if failed:
        raise SystemExit("\nFAILED\n" + "\n".join(failed))

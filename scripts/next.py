"""Validate Karsa's work graph and optionally list candidates from GitHub."""
import argparse
import json
from pathlib import Path
import subprocess

DOCS = Path(__file__).resolve().parents[1] / "docs"


def validate(tasks):
    graph = {t["number"]: t["depends_on"] for t in tasks}
    if not graph or len(graph) != len(tasks):
        raise ValueError("Empty plan or duplicate issue number")
    done = set()

    def visit(n, path):
        if n not in graph or n in path:
            raise ValueError(f"Missing or cyclic dependency {path + [n]}")
        if n in done:
            return
        for parent in graph[n]:
            visit(parent, path + [n])
        done.add(n)

    for n in graph:
        visit(n, [])


def candidates(tasks, issues):
    live = {i["number"]: i for i in issues if "pull_request" not in i}
    missing = {t["number"] for t in tasks} - live.keys()
    if missing:
        raise ValueError(f"Unknown issue status for {sorted(missing)}")
    complete = {n for n, i in live.items()
                if i["state"] == "closed" and i.get("state_reason") == "completed"}
    result = []
    for task in tasks:
        issue = live[task["number"]]
        dependency_line = "**Depends on** " + (
            ", ".join(f"#{n}" for n in task["depends_on"]) or "None")
        if dependency_line not in (issue.get("body") or "").splitlines():
            raise ValueError(f"Review dependency drift on #{task['number']}")
        if issue["state"] == "open" and set(task["depends_on"]) <= complete:
            result.append(task)
    return sorted(result, key=lambda t: (
        tuple(map(int, t["version"].split("."))), t["priority"], t["number"]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    args = parser.parse_args()
    tasks = json.loads((DOCS / "plan.json").read_text())
    validate(tasks)
    plan = (DOCS / "PLAN.md").read_text()
    for t in tasks:
        n = t["number"]
        deps = ", ".join(f"#{i}" for i in t["depends_on"]) or "—"
        row = (f"| {t['version']} | [#{n}](https://github.com/href0/karsa/issues/{n}) "
               f"{t['title']} | {t['priority']} | {deps} |")
        if row not in plan.splitlines():
            raise ValueError(f"Stale plan row #{n}")
    print(f"{len(tasks)} planned issues, valid dependency graph and table")
    if not args.live:
        print("Offline check only. Live issue state unknown.")
        return
    raw = subprocess.check_output([
        "gh", "api", "--paginate", "--slurp",
        "repos/href0/karsa/issues?state=all&per_page=100"])
    ready = candidates(tasks, [i for page in json.loads(raw) for i in page])
    print("Candidates only. Check recent comments, PRs and merge evidence.")
    for t in ready:
        print(f"#{t['number']} [{t['version']}] {t['title']}")
        if t.get("decision"):
            print("  Decision required:", t["decision"])
    if not ready:
        print("No candidates. Inspect the tracker for blockers or completed work.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError) as exc:
        raise SystemExit(f"Could not verify the plan: {exc}") from exc

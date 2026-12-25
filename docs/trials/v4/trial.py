#!/usr/bin/env python3
"""Prepare and collect the hosted v4 runs. Reuses the v3 harness.

  python3 docs/trials/v4/trial.py prepare WORK_FOLDER
  python3 docs/trials/v4/trial.py collect WORK_FOLDER
"""
import importlib.util
import json
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
found = importlib.util.spec_from_file_location("v3_trial", HERE.parent / "v3/trial.py")
v3 = importlib.util.module_from_spec(found)
found.loader.exec_module(v3)
SPEC = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))
PROMPT, ENTRY = v3.SPEC["prompt"], v3.SPEC["entry"]["hosted"]


def prepare(work, blocks=5):
    assert v3.ROOT not in work.parents and not (work / "plan.json").exists()
    ids = random.SystemRandom().sample(range(10000, 100000), 2 * blocks * len(SPEC["cases"]) * len(SPEC["arms"]))
    runs = []
    for block in range(1, blocks + 1):
        for case, info in SPEC["cases"].items():
            for arm, how in SPEC["arms"].items():
                run, anon = ids.pop(), ids.pop()
                folder = work / "runs" / f"r{run}"
                v3.CASES = {case: {k: v for k, v in info.items() if k != "files"}}
                v3.SPEC = {**v3.SPEC, "revision": how["revision"]}
                v3.export(folder, case)
                for name, text in info.get("files", {}).items():
                    (folder / name).parent.mkdir(parents=True, exist_ok=True)
                    (folder / name).write_text(text, encoding="utf-8")
                slug = info[how["route"]]
                prompt = PROMPT.replace("{entry}", ENTRY).replace("{slug}", slug).replace("{input}", info["input"]).replace("{dir}", str(folder))
                runs.append({"id": run, "file": f"{case}-{anon}.txt", "case": case, "block": block, "arm": arm, "entry": slug,
                             "revision": how["revision"][:7], "prompt": prompt, "start": v3.digest(folder)})
    v3.save(work, {"client": "claude-code-hosted", "runs": runs})
    print(f"{len(runs)} runner copies ready in {work}")


def collect(work):
    plan = json.loads((work / "plan.json").read_text())
    dest = HERE / "claude-code-hosted"
    dest.mkdir(exist_ok=True)
    rows = []
    for run in plan["runs"]:
        folder = work / "runs" / f"r{run['id']}"
        now, start = v3.digest(folder), run["start"]
        changed = sorted(n for n in start if now.get(n) != start[n])
        added = sorted((n for n in now if n not in start), key=lambda n: (n != "answer.md", n))
        parts, masked = [], 0
        for name in added:
            if name != "answer.md":  # scratch copies and scripts are listed, not shown
                continue
            body, n = v3.mask((folder / name).read_text(encoding="utf-8", errors="replace").strip(), folder)
            body = re.sub(r"\b(?:8b123bf|e7ca9e1)[0-9a-f]*", "[revision]", body)  # a revision would reveal the arm
            masked += n
            parts.append(f"===== {name} =====\n{body}\n")
        others = [n for n in added if n != "answer.md"]
        parts.append(f"===== harness check =====\nFiles that existed at the start and changed: {', '.join(changed) or 'none'}\n"
                     f"Other files written: {len(others)}\n")
        (dest / run["file"]).write_text("\n".join(parts), encoding="utf-8")
        rows.append({**{k: v for k, v in run.items() if k not in ("id", "prompt", "start")}, "changed_saved_files": changed,
                     "added_files": added, "route_names_masked": masked})
    rows.sort(key=lambda r: (r["case"], r["block"], r["arm"]))
    (dest / "runs.json").write_text(json.dumps({**{k: v for k, v in plan.items() if k != "runs"}, "runs": rows}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(rows)} texts written to {dest}")


if __name__ == "__main__":
    {"prepare": prepare, "collect": collect}[sys.argv[1]](Path(sys.argv[2]).resolve())

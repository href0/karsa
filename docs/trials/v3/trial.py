#!/usr/bin/env python3
"""Prepare, run and collect v3 specialist trials. See PROTOCOL.md in this folder.

  prepare  make isolated runner copies and an assignment plan (any client)
  native   run the plan with Codex CLI or Claude Code CLI on this computer
  collect  write anonymous texts and runs.json into the repository

Assignments, event logs and runner copies stay in the work folder, outside the repository.
"""
import argparse
import hashlib
import json
import os
import random
import re
import shutil
import subprocess
import tarfile
import time
from io import BytesIO
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SPEC = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))
CASES = SPEC["cases"]
LEAKS = ("SPECIALIST_TRIALS", "docs/trials", "trials/v", "KEY.md", "Specialist evaluation")


def digest(folder):
    return {str(p.relative_to(folder)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(folder.rglob("*")) if p.is_file() and "__pycache__" not in p.parts}


def export(dest, case):
    """Copy the evaluated revision without Git history, trial material or prior results."""
    data = subprocess.run(["git", "-C", str(ROOT), "archive", SPEC["revision"]], check=True, capture_output=True).stdout
    dest.mkdir(parents=True)
    with tarfile.open(fileobj=BytesIO(data)) as tar:
        tar.extractall(dest, **({"filter": "tar"} if hasattr(tarfile, "data_filter") else {}))
    (dest / "REVISION").write_text(SPEC["revision"] + "\n")
    shutil.rmtree(dest / "docs/trials", ignore_errors=True)
    for name in ("SPECIALIST_TRIALS.md", "SPECIALISTS.md"):
        (dest / "docs" / name).unlink(missing_ok=True)
    readme = dest / "skills/README.md"
    readme.write_text("".join(x for x in readme.read_text().splitlines(True) if "trial protocol" not in x))
    handoff = dest / "docs/HANDOFF.md"
    handoff.write_text(re.sub(r"(?ms)^## Specialist evaluation.*?(?=^## )", "", handoff.read_text()))
    for path in dest.rglob("*"):
        if path.is_file() and path.suffix in {".md", ".json", ".py", ".sh", ".yaml"}:
            text = path.read_text(encoding="utf-8", errors="ignore")
            assert not any(x in text for x in LEAKS), f"trial reference remains in {path}"
    for name, value in CASES[case].get("files", {}).items():
        (dest / name).parent.mkdir(parents=True, exist_ok=True)
        (dest / name).write_text(json.dumps(value, indent=2) + "\n")


def save(work, plan):
    temp = work / "plan.json.tmp"
    temp.write_text(json.dumps(plan, indent=1) + "\n")
    temp.replace(work / "plan.json")


def prepare(args):
    work = Path(args.work).expanduser().resolve()
    assert ROOT not in [work, *work.parents], "choose a work folder outside the repository"
    assert not (work / "plan.json").exists(), "this work folder already has a plan"
    ids = random.SystemRandom().sample(range(10000, 100000), 2 * 2 * args.pairs * len(args.cases))
    runs = []
    for pair in range(1, args.pairs + 1):
        for position in (1, 2):
            for case in args.cases:
                route = ("direct", "specialist")[(pair + position) % 2]
                run, anon = ids.pop(), ids.pop()
                folder = work / "runs" / f"r{run}"
                export(folder, case)
                slug = CASES[case][route]
                fill = {"dir": str(folder), "slug": slug}
                entry = SPEC["entry"][args.client].replace("{dir}", fill["dir"]).replace("{slug}", slug)
                prompt = SPEC["prompt"].replace("{entry}", entry).replace("{input}", CASES[case]["input"]).replace("{dir}", fill["dir"])
                if args.client == "claude":
                    prompt = f"/{slug} {prompt}"
                runs.append({"id": run, "file": f"{case}-{anon}.txt", "case": case, "pair": pair, "position": position,
                             "route": route, "entry": slug, "prompt": prompt, "start": digest(folder), "status": "ready"})
    save(work, {"client": args.client, "revision": SPEC["revision"], "runs": runs})
    print(f"{len(runs)} runner copies ready in {work}")


def command(client, run, folder, model, effort):
    if client == "claude":
        return ["claude", "-p", run["prompt"], "--output-format", "stream-json", "--verbose", "--model", model, "--effort", effort,
                "--setting-sources", "project", "--strict-mcp-config", "--no-session-persistence",
                "--permission-mode", "acceptEdits", "--permission-prompts", "none",
                "--tools", "Bash,Read,Write,Edit,Glob,Grep,Skill", "--allowedTools", "Bash(node *)", "Bash(python3 *)"]
    return ["codex", "exec", "--json", "--ephemeral", "--ignore-user-config", "--ignore-rules", "--skip-git-repo-check",
            "--sandbox", "workspace-write", "--web-search", "disabled", "--no-subagents", "--no-read-memories",
            "-C", str(folder), "--model", model, "--effort", effort, run["prompt"]]


def summarize(client, slug, log, folder):
    """Read model, usage and skill discovery from the client's own event stream."""
    events = []
    for line in log.read_text(encoding="utf-8", errors="replace").splitlines():
        try:
            events.append(json.loads(line))
        except ValueError:
            continue
    events = [e for e in events if isinstance(e, dict)]
    if client == "claude":
        init = next((e for e in events if e.get("subtype") == "init"), {})
        end = next((e for e in reversed(events) if e.get("type") == "result"), {})
        use = end.get("usage") or {}
        keys = ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens", "output_tokens")
        return {"skill_discovered": slug in init.get("skills", []), "other_skills": len([s for s in init.get("skills", []) if not s.startswith("karsa-")]),
                "models_reported": sorted(end.get("modelUsage") or {}), "client_version": init.get("claude_code_version"),
                "total_tokens": sum(use.get(k) or 0 for k in keys) or None, "output_tokens": use.get("output_tokens"),
                "cost_usd": end.get("total_cost_usd"), "tool_uses": sum(c.get("type") == "tool_use" for e in events if e.get("type") == "assistant" for c in e["message"]["content"]),
                "denied": len(end.get("permission_denials") or []), "client_error": bool(end.get("is_error", True))}
    use = [e.get("usage") or {} for e in events if e.get("type") == "turn.completed"]
    items = [e.get("item") or {} for e in events if e.get("type") == "item.completed"]
    seen = subprocess.run(["codex", "debug", "prompt-input"], cwd=folder, capture_output=True, text=True)
    return {"skill_discovered": f"{slug}/SKILL.md" in seen.stdout, "models_reported": None,
            "total_tokens": sum((u.get("input_tokens") or 0) + (u.get("output_tokens") or 0) for u in use) or None,
            "output_tokens": sum(u.get("output_tokens") or 0 for u in use) or None, "cost_usd": None,
            "tool_uses": sum(i.get("type") not in ("agent_message", "reasoning") for i in items), "denied": None, "client_error": not use}


def native(args):
    work = Path(args.work).expanduser().resolve()
    plan = json.loads((work / "plan.json").read_text())
    client = plan["client"]
    assert client in ("codex", "claude"), "this plan is not for a native client"
    chosen = plan.setdefault("settings", {"model": args.model, "effort": args.effort})
    assert chosen == {"model": args.model, "effort": args.effort}, f"this plan already uses {chosen}, keep one setting per client"
    plan["client_version"] = subprocess.run([client, "--version"], check=True, capture_output=True, text=True).stdout.strip()
    (work / "logs").mkdir(exist_ok=True)
    todo = [r for r in plan["runs"] if r["status"] != "done"][:args.limit]
    for run in todo:
        folder, log = work / "runs" / f"r{run['id']}", work / "logs" / f"r{run['id']}-{int(time.time())}.jsonl"
        if digest(folder) != run["start"]:  # an interrupted attempt left files behind
            folder.rename(folder.with_name(f"{folder.name}-stopped-{int(time.time())}"))
            export(folder, run["case"])
        print(f"{run['case']} pair {run['pair']} position {run['position']} ...", flush=True)
        begun = time.monotonic()
        run["attempts"] = run.get("attempts", 0) + 1
        with log.open("w") as out, log.with_suffix(".err").open("w") as err:
            try:
                code = subprocess.run(command(client, run, folder, args.model, args.effort), cwd=folder, stdin=subprocess.DEVNULL, stdout=out, stderr=err,
                                      timeout=args.timeout * 60, env={**os.environ, "npm_config_offline": "true"}).returncode
            except subprocess.TimeoutExpired:
                code = "timeout"
        run.update(duration_ms=round((time.monotonic() - begun) * 1000), exit=code, **summarize(client, run["entry"], log, folder))
        wanted = ["answer.md", *CASES[run["case"]]["outputs"]]
        run["status"] = "done" if (folder / "answer.md").is_file() and not run["client_error"] and code == 0 else "failed"
        run["missing"] = [n for n in wanted if not (folder / n).is_file()]
        save(work, plan)
        print(f"  {run['status']}, {run['duration_ms'] // 1000} s, {run['total_tokens']} tokens, skill discovered: {run['skill_discovered']}", flush=True)
        if run["status"] == "failed":
            raise SystemExit(f"Stopped. See {log} and its .err file. Run the same command again to retry this run.")
    left = sum(r["status"] != "done" for r in plan["runs"])
    print(f"{left} runs left" if left else "All runs are done. Next: collect")


def mask(text, folder):
    text = text.replace(str(folder), "[dir]").replace(str(Path.home()), "[home]")
    return re.subn(r"\bkarsa-(?:oracle|invoker|product|discovery|showcase|design-system)\b|\b(?:Oracle|Invoker)\b", "[route]", text)


def collect(args):
    work = Path(args.work).expanduser().resolve()
    plan = json.loads((work / "plan.json").read_text())
    dest = HERE / plan["revision"][:7] / (args.label or f"{plan['client']}-native")
    dest.mkdir(parents=True, exist_ok=True)
    rows = []
    for run in plan["runs"]:
        folder = work / "runs" / f"r{run['id']}"
        if not (folder / "answer.md").is_file():
            continue
        now, start = digest(folder), run["start"]
        changed = sorted(n for n in start if now.get(n) != start[n])
        added = sorted((n for n in now if n not in start), key=lambda n: (n != "answer.md", n))
        parts, masked = [], 0
        for name in added:
            path = folder / name
            if path.suffix not in {".md", ".json", ".html", ".txt", ".css"} or path.stat().st_size > 200_000:
                parts.append(f"===== {name} (not included, {path.stat().st_size} bytes) =====\n")
                continue
            body, n = mask(path.read_text(encoding="utf-8", errors="replace").strip(), folder)
            masked += n
            parts.append(f"===== {name} =====\n{body}\n")
        parts.append(f"===== harness check =====\nFiles that existed at the start and changed: {', '.join(changed) or 'none'}\n")
        (dest / run["file"]).write_text("\n".join(parts), encoding="utf-8")
        rows.append({**{k: v for k, v in run.items() if k not in ("id", "prompt", "start")}, "changed_saved_files": changed,
                     "added_files": added, "route_names_masked": masked, "bytes": (dest / run["file"]).stat().st_size})
    rows.sort(key=lambda r: (r["case"], r["pair"], r["position"]))
    head = {k: v for k, v in plan.items() if k != "runs"}
    (dest / "runs.json").write_text(json.dumps({**head, "runs": rows}, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(rows)} texts and runs.json written to {dest.relative_to(ROOT)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(required=True)
    p = sub.add_parser("prepare")
    p.add_argument("--client", choices=("codex", "claude", "hosted"), required=True)
    p.add_argument("--pairs", type=int, default=5)
    p.add_argument("--cases", nargs="+", choices=list(CASES), default=list(CASES))
    p.set_defaults(do=prepare)
    n = sub.add_parser("native")
    n.add_argument("--model", required=True, help="exact model name, the same for every run of this client")
    n.add_argument("--effort", default="high")
    n.add_argument("--timeout", type=int, default=25, help="minutes per run")
    n.add_argument("--limit", type=int, help="stop after this many runs, continue later with the same command")
    n.set_defaults(do=native)
    c = sub.add_parser("collect")
    c.add_argument("--label", help="result folder name, default CLIENT-native")
    c.set_defaults(do=collect)
    for x in (p, n, c):
        x.add_argument("--work", required=True, help="folder outside the repository")
    args = parser.parse_args()
    args.do(args)


if __name__ == "__main__":
    main()

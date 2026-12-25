#!/usr/bin/env python3
"""Apply the reading registered in PROTOCOL.md to claude-code-hosted/. Prints JSON. Added after the runs."""
import json
from pathlib import Path
from statistics import mean, median

HERE = Path(__file__).resolve().parent
OUT = HERE / "claude-code-hosted"
CASES = json.loads((HERE / "cases.json").read_text(encoding="utf-8"))["cases"]
RUNS = json.loads((OUT / "runs.json").read_text(encoding="utf-8"))["runs"]
MARKS = {}
for reviewer in json.loads((OUT / "scores.json").read_text(encoding="utf-8")).values():
    for row in reviewer:
        MARKS.setdefault(row["file"], []).append(row)


def net(mark, only=None):
    if only:
        return sum(c for i, c in enumerate(mark["criteria"], 1) if i in only)
    return sum(mark["criteria"]) - len(mark["unsupported"]) - len(mark["scope_violations"])


result = {}
for case, info in CASES.items():
    controls = [i for i in range(1, info["criteria"] + 1) if i not in info["targeted"]]
    here = [r for r in RUNS if r["case"] == case]
    value = {(r["arm"], r["block"]): MARKS[r["file"]] for r in here}
    assert all(len(v) == 2 and all(len(m["criteria"]) == info["criteria"] for m in v) for v in value.values())
    blocks = sorted({r["block"] for r in here})

    def diff(a, b, only=None):
        return [mean(net(m, only) for m in value[a, k]) - mean(net(m, only) for m in value[b, k]) for k in blocks]

    critical = {arm: sum(any(m["critical"] for m in value[arm, k]) for k in blocks) for arm in ("before", "after", "specialist")}
    top = 3 * info["criteria"]
    full = {arm: sum(all(net(m) == top for m in value[arm, k]) for k in blocks) for arm in critical}
    first, second = diff("after", "before"), diff("specialist", "after")
    control = mean(diff("after", "before", controls))
    if full["before"] * 2 >= len(blocks):
        one = "not shown (saturated)"
    elif mean(first) <= -1 or critical["after"] - critical["before"] >= 2:
        one = "worse"
    elif mean(first) >= 1.5 and sum(d > 0 for d in first) >= 4 and control >= -0.5 and critical["after"] <= critical["before"]:
        one = "improved"
    else:
        one = "not shown"
    two = "still adds" if mean(second) >= 1.5 and sum(d > 0 for d in second) >= 4 else "no visible gain" if mean(second) < 1 else "unclear"
    gaps = [abs(a - b) for v in value.values() for a, b in zip(v[0]["criteria"], v[1]["criteria"])]
    result[case] = {
        "after_minus_before": {"reading": one, "blocks": first, "mean": mean(first), "targeted": mean(diff("after", "before", info["targeted"])), "controls": control},
        "specialist_minus_after": {"reading": two, "blocks": second, "mean": mean(second)},
        "mean_net": {arm: mean(net(m) for k in blocks for m in value[arm, k]) for arm in critical},
        "criteria": {arm: [round(mean(m["criteria"][i] for k in blocks for m in value[arm, k]), 2) for i in range(info["criteria"])] for arm in critical},
        "unsupported_per_text": {arm: mean(len(m["unsupported"]) for k in blocks for m in value[arm, k]) for arm in critical},
        "critical_runs": critical, "full_marks": full,
        "median_tokens": {arm: median(r["total_tokens"] for r in here if r["arm"] == arm) for arm in critical},
        "reviewer_scores_identical": f"{sum(g == 0 for g in gaps)} of {len(gaps)}", "two_or_more_apart": sum(g >= 2 for g in gaps)}
print(json.dumps(result, indent=1))

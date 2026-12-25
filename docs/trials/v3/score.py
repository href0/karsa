#!/usr/bin/env python3
"""Merge reviewer marks and apply the decision rule in PROTOCOL.md.

  python3 docs/trials/v3/score.py RESULT_FOLDER

RESULT_FOLDER holds runs.json and scores.json, where scores.json maps a reviewer letter to a list of marks.
Prints JSON. Added after the hosted runs and reviews, so that every client is counted the same way.
"""
import json
import sys
from pathlib import Path
from statistics import mean, median

CASES = json.loads((Path(__file__).parent / "cases.json").read_text(encoding="utf-8"))["cases"]
SPECIALIST_ONLY = {"O3": [5], "I3": [4, 5], "I4": [5]}  # criteria listed in the protocol


def net(mark, skip=()):
    return sum(c for i, c in enumerate(mark["criteria"], 1) if i not in skip) - len(mark["unsupported"]) - len(mark["scope_violations"])


def main(folder):
    runs = [r for r in json.loads((folder / "runs.json").read_text())["runs"] if r.get("skill_discovered", True)]
    marks = {}
    for reviewer, rows in json.loads((folder / "scores.json").read_text()).items():
        for row in rows:
            assert len(row["criteria"]) == CASES[row["file"][:2]]["criteria"] and set(row["criteria"]) <= {0, 1, 2, 3}, row["file"]
            marks.setdefault(row["file"], {})[reviewer] = row
    assert all(len(marks[r["file"]]) == 2 for r in runs), "every text needs two reviewers"
    out = {}
    for family in dict.fromkeys(c["family"] for c in CASES.values()):
        cases = [c for c in CASES if CASES[c]["family"] == family]
        diffs, reading, overhead, detail, gaps = {}, {}, [], {}, []
        critical = {"direct": 0, "specialist": 0}
        for case in cases:
            here = [r for r in runs if r["case"] == case]
            top = 3 * CASES[case]["criteria"]
            pairs = {}
            for r in here:
                two = list(marks[r["file"]].values())
                pairs.setdefault(r["pair"], {})[r["route"]] = (mean(net(m) for m in two), mean(net(m, SPECIALIST_ONLY.get(case, ())) for m in two), r["total_tokens"])
                critical[r["route"]] += any(m["critical"] for m in two)
                gaps += [abs(a - b) for a, b in zip(two[0]["criteria"], two[1]["criteria"])]
            full = {p: v for p, v in sorted(pairs.items()) if len(v) == 2}
            diffs[case] = [v["specialist"][0] - v["direct"][0] for v in full.values()]
            reading[case] = mean(v["specialist"][1] - v["direct"][1] for v in full.values())
            overhead += [v["specialist"][2] / v["direct"][2] - 1 for v in full.values() if v["specialist"][2] and v["direct"][2]]
            nets = {route: [mean(net(m) for m in marks[r["file"]].values()) for r in here if r["route"] == route] for route in ("direct", "specialist")}
            maxed = sum(all(net(m) == top for m in marks[r["file"]].values()) for r in here)
            detail[case] = {"max": top, "mean_direct": mean(nets["direct"]), "mean_specialist": mean(nets["specialist"]),
                            "direct_range": [min(nets["direct"]), max(nets["direct"])], "pair_differences": diffs[case],
                            "mean_difference": mean(diffs[case]), "texts_at_maximum": f"{maxed} of {len(here)}", "saturated": maxed * 2 >= len(here),
                            "mean_difference_without_specialist_only_criteria": reading[case]}
        every = [d for v in diffs.values() for d in v]
        by_case = [mean(v) for v in diffs.values()]
        extra = critical["specialist"] - critical["direct"]
        cost = median(overhead) if len(overhead) == len(every) else None
        split = mean(g >= 2 for g in gaps)
        gain = mean(every) >= 1.5 and sum(d > 0 for d in every) >= 0.8 * len(every) and min(by_case) >= 1
        if extra >= 2 or (max(by_case) <= 0 and cost is not None and cost > 0.10):
            verdict = "drop"
        elif split >= 0.30 or min(map(len, diffs.values())) < 4 or cost is None:
            verdict = "pending"
        elif gain and not critical["specialist"] and cost <= 0.25:
            verdict = "keep"
        elif gain or sum(m >= 1.5 for m in by_case) == 1:
            verdict = "revise"
        else:
            verdict = "pending"
        out[family] = {"decision": verdict, "mean_difference": mean(every), "positive_pairs": f"{sum(d > 0 for d in every)} of {len(every)}",
                       "median_token_overhead": cost, "runs_with_critical_error": critical,
                       "criterion_scores_two_or_more_apart": f"{sum(g >= 2 for g in gaps)} of {len(gaps)}", "cases": detail}
    print(json.dumps(out, indent=1))


main(Path(sys.argv[1]))

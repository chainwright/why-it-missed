"""Dump the Python reference's numbers so the TypeScript port can be compared
with it number for number (tests/run_cases.mjs runs this).

Read-only: imports devpost/spare-reference as it is (run with python3 -B so
no __pycache__ is written there) and prints one JSON object to stdout:
  cases:  for every case in cases.json, the reference diagnose() result
          (label, errors, effects, total, made, made_geometry, key_pin) and
          sentence(result, hand)
  leaves: for each of the 44 leaves in ALL_LEAVES, recommend()'s stand,
          target, laydown, made, margin, laydown_tol, best_margin, plus
          classify()
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(os.path.dirname(HERE), "devpost", "spare-reference")
sys.dont_write_bytecode = True
sys.path.insert(0, REF)

import causes  # noqa: E402
from system import ALL_LEAVES, classify, leave_name, recommend  # noqa: E402


def rh(s):
    return tuple(int(x) for x in s.split("-"))


def main():
    with open(os.path.join(REF, "cases.json")) as f:
        cases = json.load(f)
    out_cases = {}
    for c in cases:
        r = causes.diagnose(rh(c["rh_equivalent"]), c["start"], c["aim"], c["foul"],
                            expected_drift=c["expected_drift"], reported_made=c["reported_made"])
        out_cases[c["id"]] = {
            "label": r["label"],
            "errors": r["errors"],
            "effects": r["effects"],
            "total": r["total"],
            "made": r["made"],
            "made_geometry": r["made_geometry"],
            "key_pin": r["key_pin"],
            "sentence": causes.sentence(r, c["hand"]),
        }
    out_leaves = {}
    for lv in ALL_LEAVES:
        r = recommend(lv)
        out_leaves[leave_name(lv)] = {
            "stand": r["stand"], "target": r["target"], "laydown": r["laydown"],
            "made": r["made"], "margin": r["margin"],
            "laydown_tol": list(r["laydown_tol"]) if r["laydown_tol"] is not None else None,
            "best_margin": r["best_margin"], "classify": classify(r),
        }
    json.dump({"cases": out_cases, "leaves": out_leaves}, sys.stdout)


if __name__ == "__main__":
    main()

"""Labelled case set for the Lens's rule: a consistency check of the rule against the model it is built on.

Every case says how it was built (planted errors) and which label it should get.
The expected label is written down from HOW THE CASE WAS BUILT (which error we
planted, which one we made dominant); no case calls causes.py to get its label.
The cases and the rule do share one model, though, and not only the geometry:
the same plan (system.recommend: stand board and target), the same lever
arithmetic for how far an error moves the ball at the key pin, the same 1-board
band and the same 75 % threshold for a second cause, and the same geometry for
made / missed. So "769 of 769" means: the rule recovers every cause that was
planted in its own model world, and names nothing in the controls. It does not
mean the rule is right about a real bowler on a real lane; nothing here tests
that. (Header rewritten 26 Nov 2026 after a review found the first wording,
"names the right cause every time" and "the only shared piece is the geometry",
overstated. No code below this docstring was changed.)

verify = MODEL  -> the geometry model fully decides made/missed and the label;
                   tests check the Lens rule returns the expected label.
verify = HUMAN  -> the truth needs a bowler on a real lane (release, hook,
                   pin deflection, device accuracy, taught technique). We record
                   what the rule WILL say (`lens_says`) so a human can compare.

Run:  python3 cases.py   (writes cases.json and CASES.md)
"""
import json
import os
from collections import Counter

from geometry import Path, evaluate, mirror_leave
from system import DEFAULT_OFFSET, leave_name, recommend

HERE = os.path.dirname(os.path.abspath(__file__))
OFF = DEFAULT_OFFSET

CORE = [(p,) for p in range(1, 11)] + [(2, 8), (3, 9), (3, 6), (2, 4), (6, 10), (4, 7)]


def geom_made(rh_leave, foul, aim):
    return evaluate(Path(foul - OFF, aim), rh_leave)["made"]


def case(cid, group, hand, leave, rh_leave, start, aim, foul, planted, expected,
         verify="MODEL", lens_says=None, note="", reported_made=None, expected_drift=0.0):
    return {
        "id": cid, "group": group, "hand": hand, "leave": leave_name(leave),
        "rh_equivalent": leave_name(rh_leave),
        "start": start, "aim": aim, "foul": foul, "drift": round(foul - start, 2),
        "planted": planted, "expected": expected, "verify": verify,
        "lens_says": lens_says if lens_says is not None else expected,
        "reported_made": reported_made, "expected_drift": expected_drift, "note": note,
    }


def build():
    cases = []
    n = 0

    def nid():
        nonlocal n
        n += 1
        return f"C{n:03d}"

    for hand in ("R", "L"):
        for rh in CORE:
            leave = rh if hand == "R" else mirror_leave(rh)
            r = recommend(rh)
            S, T = r["stand"], r["target"]

            # --- negative control: textbook execution
            cases.append(case(nid(), "control:correct", hand, leave, rh, S, T, S,
                              "none", "MADE"))
            # --- drift only (start and aim on plan)
            for d in (-4, -3, -2, 2, 3, 4):
                exp = "MADE" if geom_made(rh, S + d, T) else "DRIFT"
                cases.append(case(nid(), "drift", hand, leave, rh, S, T, S + d,
                                  f"drift {d:+d}", exp))
            # --- wrong start, walked straight
            for s in (-3, -2, 2, 3):
                exp = "MADE" if geom_made(rh, S + s, T) else "START"
                cases.append(case(nid(), "start", hand, leave, rh, S + s, T, S + s,
                                  f"start {s:+d}", exp))
            # --- wrong target
            for a in (-2, -1, 1, 2):
                exp = "MADE" if geom_made(rh, S, T + a) else "AIM"
                cases.append(case(nid(), "aim", hand, leave, rh, S, T + a, S,
                                  f"aim {a:+d}", exp))
            # --- negative control: start error cancelled by drift (feet end on plan)
            cases.append(case(nid(), "control:cancel-start-drift", hand, leave, rh,
                              S + 3, T, S, "start +3, drift -3", "MADE"))
            # --- negative control: bowler's own valid line (start +2, aim moved to match)
            cases.append(case(nid(), "control:own-line", hand, leave, rh, S + 2, T + 1.5,
                              S + 2, "start +2, aim +1.5 (same pin-deck point)", "MADE"))
            # --- negative control: small errors under the band, nothing may be named
            m = geom_made(rh, S + 0.9, T - 0.4)
            cases.append(case(nid(), "control:sub-band", hand, leave, rh, S + 0.5, T - 0.4,
                              S + 0.9, "start +0.5, drift +0.4, aim -0.4",
                              "MADE" if m else "UNSURE",
                              note="all errors < 1 board; if it misses, no part may be blamed"))
            # --- two errors, opposite directions: blame only the one that pushed the miss
            m = geom_made(rh, S + 3, T + 1)
            cases.append(case(nid(), "two:opposite", hand, leave, rh, S, T + 1, S + 3,
                              "drift +3 (pin effect ~-9), aim +1 (~+4)",
                              "MADE" if m else "DRIFT"))
            # --- two errors, same direction, equal size -> MIXED
            m = geom_made(rh, S + 4, T)
            cases.append(case(nid(), "two:equal", hand, leave, rh, S + 2, T, S + 4,
                              "start +2, drift +2 (~-6 each)",
                              "MADE" if m else "MIXED:drift+start"))
            # --- two errors, same direction, drift dominant
            m = geom_made(rh, S + 4, T)
            cases.append(case(nid(), "two:drift-dominant", hand, leave, rh, S + 1, T, S + 4,
                              "start +1 (~-3), drift +3 (~-9)", "MADE" if m else "DRIFT"))
            # --- three errors: the biggest single error pushed the OTHER way.
            # start +3 (~-9) and drift +2 (~-6) push right, aim +2 (~+8) pushes
            # left, net ~-7: ball misses right. Aim must not be named (it fought
            # the miss); start is the larger of the two that caused it -> START.
            m = geom_made(rh, S + 5, T + 2)
            cases.append(case(nid(), "three:opposite-large", hand, leave, rh, S + 3, T + 2, S + 5,
                              "start +3 (~-9), drift +2 (~-6), aim +2 (~+8)",
                              "MADE" if m else "START"))
            # --- aim and drift of similar effect although aim is fewer boards:
            # 1.2 boards at 15 ft = ~4.8 boards at the pins (x4, similar
            # triangles); 2 boards of drift = ~6 (x3). 4.8/6 = 0.8 -> MIXED.
            # (A rule that treats aim like the feet, x3, would say DRIFT.)
            m = geom_made(rh, S + 2, T - 1.2)
            cases.append(case(nid(), "two:aim-lever", hand, leave, rh, S, T - 1.2, S + 2,
                              "drift +2 (~-6), aim -1.2 (~-4.8)",
                              "MADE" if m else "MIXED:aim+drift"))
            # --- two errors, same direction, aim dominant
            m = geom_made(rh, S + 1, T - 2)
            cases.append(case(nid(), "two:aim-dominant", hand, leave, rh, S, T - 2, S + 1,
                              "drift +1 (~-3), aim -2 (~-8)", "MADE" if m else "AIM"))

    # ------------------------------------------------ cases needing a human
    r10, r7 = recommend((10,)), recommend((7,))
    S, T = r10["stand"], r10["target"]
    cases.append(case(nid(), "human:hook", "R", (10,), (10,), S, T, S,
                      "spare ball hooked 4 boards", "UNSURE", verify="HUMAN",
                      reported_made=False,
                      note="start/aim/walk on plan, bowler reports the 10 standing; true cause is the release; only a bowler/video can confirm"))
    cases.append(case(nid(), "human:offset-changed", "R", (10,), (10,), S, T, S,
                      "ball laid down 3 boards further right than calibrated", "UNSURE",
                      verify="HUMAN", reported_made=False,
                      note="the Lens measures the body, not the ball; recalibration fixes it"))
    cases.append(case(nid(), "human:shoulders-open", "R", (7,), (7,), r7["stand"], r7["target"],
                      r7["stand"], "head faced the target, shoulders/swing did not", "UNSURE",
                      verify="HUMAN", reported_made=False,
                      note="aim is head direction; a coach would call this aim/body alignment"))
    cases.append(case(nid(), "human:measurement-bias", "R", (10,), (10,), S, T, S + 1.5,
                      "true walk straight; device reads +1.5 board drift; real miss from release",
                      "UNSURE", verify="HUMAN", lens_says="DRIFT", reported_made=False,
                      note="KNOWN BLIND SPOT: if head-to-foot error >= the 1-board band, the rule blames drift wrongly"))
    cases.append(case(nid(), "human:taught-drift", "R", (7,), (7,), r7["stand"], r7["target"],
                      r7["stand"] + 2, "walked 2 boards toward the target, as Mullen/USBC teaches for left-side spares",
                      "DRIFT", verify="HUMAN",
                      note="by OUR declared walk-straight rule this is drift; a coach following Mullen would move the start instead"))
    cases.append(case(nid(), "control:declared-drift", "R", (7,), (7,), r7["stand"] - 2, r7["target"],
                      r7["stand"], "bowler declared a 2-board toward-target walk in Setup and did it",
                      "MADE", expected_drift=2.0,
                      note="same walk as the case above, but declared: no blame"))
    r245 = recommend((2, 4, 5))
    cases.append(case(nid(), "human:deflection", "R", (2, 4, 5), (2, 4, 5), r245["stand"],
                      r245["target"], r245["stand"], "textbook line; ball must take 4 and 5 via deflection/pin action",
                      "MADE", verify="HUMAN",
                      note="model says all three touched directly with 0.3 board to spare; real result depends on deflection"))
    cases.append(case(nid(), "human:arrows-at-13ft", "R", (7,), (7,), r7["stand"], r7["target"],
                      r7["stand"], "lane's arrows at 13 ft, Lens assumed 15", "UNSURE",
                      verify="HUMAN", reported_made=False,
                      note="sensitivity table: our 7-pin line misses by 0.3 board with 13-ft arrows; Lens must anchor the real arrows"))
    return cases


def write():
    cs = build()
    with open(os.path.join(HERE, "cases.json"), "w") as f:
        json.dump(cs, f, indent=1)
    by_label = Counter(c["expected"] for c in cs)
    by_verify = Counter(c["verify"] for c in cs)
    by_group = Counter(c["group"] for c in cs)
    L = ["# Planted-cause case set (generated by cases.py, do not edit)\n",
         f"{len(cs)} cases. Verify: " + ", ".join(f"{k} {v}" for k, v in sorted(by_verify.items())),
         "Expected labels: " + ", ".join(f"{k} {v}" for k, v in sorted(by_label.items())),
         "Groups: " + ", ".join(f"{k} {v}" for k, v in sorted(by_group.items())), "",
         "Boards are the bowler's own numbering (from their gutter side). Stand/aim plan comes from CHECKER_TABLE.md (offset 6).",
         "`drift` = foul-line board minus start board. MODEL = geometry decides and the test checks the label. HUMAN = needs a bowler on a lane.\n",
         "## Cases that need a human\n",
         "| ID | Group | Leave | What happened | Right label | Rule will say | Note |",
         "|---|---|---|---|---|---|---|"]
    for c in cs:
        if c["verify"] == "HUMAN":
            L.append(f"| {c['id']} | {c['group']} | {c['leave']} | {c['planted']} | {c['expected']} | {c['lens_says']} | {c['note']} |")
    L += ["\n## All model-verified cases\n",
          "| ID | Hand | Group | Leave | Start | Aim | Foul | Drift | Planted | Expected |",
          "|---|---|---|---|---|---|---|---|---|---|"]
    for c in cs:
        if c["verify"] == "MODEL":
            L.append(f"| {c['id']} | {c['hand']} | {c['group']} | {c['leave']} | {c['start']:g} | {c['aim']:g} | "
                     f"{c['foul']:g} | {c['drift']:+g} | {c['planted']} | {c['expected']} |")
    with open(os.path.join(HERE, "CASES.md"), "w") as f:
        f.write("\n".join(L) + "\n")
    return cs


if __name__ == "__main__":
    cs = write()
    print(len(cs), "cases;", Counter(c["expected"] for c in cs))

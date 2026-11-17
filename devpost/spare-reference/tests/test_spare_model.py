"""Run from spare_model/:  python3 -m unittest discover -s tests -v   (exit code 0 = green)"""
import json
import math
import os
import sys
import unittest

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, ROOT)

import causes  # noqa: E402
import cases as cases_mod  # noqa: E402
from geometry import (ARROW_Y, BOARD_W, CONTACT_R, HEAD_PIN_Y, Path, contact,  # noqa: E402
                      evaluate, mirror_leave, pin_board, pin_xy)
from system import (ALL_LEAVES, classify, mullen, recommend,  # noqa: E402
                    stand_target_eval, three_six_nine_straight)


def rh(leave_str):
    return tuple(int(x) for x in leave_str.split("-"))


class Geometry(unittest.TestCase):
    def test_lane_constants(self):
        self.assertAlmostEqual(BOARD_W * 39, 41.5)
        self.assertAlmostEqual(pin_board(1), 20.0)
        self.assertAlmostEqual(pin_board(5), 20.0)
        # 10-pin is 18 in right of the head pin -> ~board 3.08
        self.assertAlmostEqual(pin_board(10), 20 - 18 / BOARD_W, places=6)
        self.assertAlmostEqual(pin_board(7) + pin_board(10), 40.0, places=6)
        self.assertAlmostEqual(pin_xy(7)[1] - HEAD_PIN_Y, 3 * 12 * math.sqrt(3) / 2, places=6)

    def test_straight_line_levers(self):
        # judges' arithmetic: 1 board at the foul line (target fixed) = 3 boards at 60 ft
        a, b = Path(20, 20), Path(21, 20)
        self.assertAlmostEqual(b.board_at(HEAD_PIN_Y) - a.board_at(HEAD_PIN_Y), -3.0)
        # 1 board at the arrows (laydown fixed) = 4 boards at 60 ft
        c = Path(20, 21)
        self.assertAlmostEqual(c.board_at(HEAD_PIN_Y) - a.board_at(HEAD_PIN_Y), 4.0)

    def test_contact_threshold(self):
        # straight down a board, ball just touching a pin at CONTACT_R
        px = pin_xy(1)[0]
        b_touch = (px - CONTACT_R + 0.01) / BOARD_W + 0.5
        b_miss = (px - CONTACT_R - 0.01) / BOARD_W + 0.5
        self.assertTrue(contact(Path(b_touch, b_touch), 1)[0])
        self.assertFalse(contact(Path(b_miss, b_miss), 1)[0])

    def test_gutter_blocks_contact(self):
        # a line that would "touch" the 10 only after leaving the lane must not count
        self.assertFalse(evaluate(Path(10, 2), (10,))["made"])

    def test_independent_single_pin_formula(self):
        """Second, simpler implementation: lateral offset at the pin's row,
        times cos(angle). Must agree with evaluate() away from the edge."""
        for p in range(1, 11):
            px, py = pin_xy(p)
            for lay in [x * 0.5 for x in range(2, 79)]:
                for tgt in (10, 15, 17.5, 20, 25):
                    x0 = (lay - 0.5) * BOARD_W
                    xt = (tgt - 0.5) * BOARD_W
                    slope = (xt - x0) / ARROW_Y
                    xp = x0 + slope * py
                    d = abs(xp - px) * math.cos(math.atan(slope))
                    on_lane = 0 <= x0 <= 41.5 and 0 <= xp <= 41.5
                    indep = d <= CONTACT_R and on_lane
                    r = evaluate(Path(lay, tgt), (p,))
                    if abs(d - CONTACT_R) > 0.1 and min(abs(xp), abs(41.5 - xp)) > 0.6:
                        self.assertEqual(indep, r["made"], (p, lay, tgt))

    def test_mirror(self):
        self.assertEqual(mirror_leave((10,)), (7,))
        self.assertEqual(mirror_leave((3, 6, 10)), (2, 4, 7))
        for lv in ALL_LEAVES:
            self.assertEqual(mirror_leave(mirror_leave(lv)), tuple(sorted(lv)))


class SpareSystem(unittest.TestCase):
    def test_judges_bug_reproduced(self):
        """3-6-9 with a straight ball: the 10-pin line overshoots by ~10 boards."""
        moves, _ = three_six_nine_straight(10.0)
        e = stand_target_eval((10,), *moves[(10,)])
        self.assertFalse(e["made"])
        self.assertLess(e["margin"], -9)
        self.assertFalse(stand_target_eval((7,), *moves[(7,)])["made"])
        self.assertFalse(stand_target_eval((6,), *moves[(6,)])["made"])

    def test_every_single_pin_converts_with_margin(self):
        for p in range(1, 11):
            r = recommend((p,))
            self.assertTrue(r["made"], p)
            self.assertGreaterEqual(r["margin"], 3.0, p)   # >= 3 boards at the pins
            self.assertEqual(classify(r), "MODEL")

    def test_offered_leaves_all_convert(self):
        for lv in ALL_LEAVES:
            r = recommend(lv)
            if classify(r) != "NOT_OFFERED":
                self.assertTrue(r["made"], lv)

    def test_requested_doubles_offered(self):
        for lv in [(2, 8), (3, 6), (6, 10), (4, 7), (3, 10), (2, 4, 5)]:
            self.assertNotEqual(classify(recommend(lv)), "NOT_OFFERED", lv)

    def test_splits_not_offered(self):
        for lv in [(7, 10), (4, 6), (6, 7, 10), (4, 7, 10), (8, 10), (7, 9)]:
            self.assertEqual(classify(recommend(lv)), "NOT_OFFERED", lv)

    def test_cross_lane_direction(self):
        # right-side pins: ball travels right (laydown board > pin board) and starts left of centre
        for p in (3, 6, 9, 10):
            r = recommend((p,))
            self.assertGreater(r["laydown"], pin_board(p))
        for p in (2, 4, 7, 8):
            r = recommend((p,))
            self.assertLess(r["laydown"], pin_board(p))
        self.assertGreater(recommend((10,))["stand"], 26)
        self.assertLess(recommend((7,))["stand"], 20)

    def test_two_boards_per_column(self):
        # straight ball, target held: one pin column (12 in = 5.64 boards) = ~1.9 boards at the foul line
        s10, s6, s3 = (recommend((p,))["laydown"] for p in (10, 6, 3))
        self.assertTrue(1.0 <= s10 - s6 <= 3.0)
        self.assertTrue(1.0 <= s6 - s3 <= 3.0)

    def test_mullen_ten_pin_needs_large_offset(self):
        # USBC clinic 10-pin line does not close at a 5-6 board ball offset (documented disagreement)
        for off in (4, 6, 8):
            self.assertFalse(stand_target_eval((10,), 35, 17.5, offset=off)["made"])
        self.assertTrue(stand_target_eval((7,), *mullen(17.5)[(7,)], offset=4)["made"])


class CaseSet(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cases = cases_mod.build()

    def run_rule(self, diag=None):
        diag = diag or causes.diagnose
        wrong = []
        for c in self.cases:
            r = diag(rh(c["rh_equivalent"]), c["start"], c["aim"], c["foul"],
                     expected_drift=c["expected_drift"], reported_made=c["reported_made"])
            if r["label"] != c["lens_says"]:
                wrong.append((c["id"], c["lens_says"], r["label"]))
        return wrong

    def test_rule_names_the_planted_cause(self):
        self.assertEqual(self.run_rule(), [])

    def test_model_cases_lens_equals_truth(self):
        for c in self.cases:
            if c["verify"] == "MODEL":
                self.assertEqual(c["lens_says"], c["expected"], c["id"])

    def test_negative_controls_never_name_a_cause(self):
        for c in self.cases:
            if c["group"].startswith("control"):
                self.assertIn(c["expected"], ("MADE", "UNSURE"), c["id"])

    def test_coverage(self):
        labels = {c["expected"] for c in self.cases}
        for lab in ("MADE", "DRIFT", "START", "AIM", "UNSURE", "MIXED:drift+start", "MIXED:aim+drift"):
            self.assertIn(lab, labels)
        self.assertIn("L", {c["hand"] for c in self.cases})
        self.assertGreaterEqual(sum(c["verify"] == "HUMAN" for c in self.cases), 5)

    def test_left_hand_equals_right_hand(self):
        by = {}
        for c in self.cases:
            if c["verify"] == "MODEL":
                key = (c["group"], c["rh_equivalent"], c["planted"])
                by.setdefault(key, []).append(c["expected"])
        for k, v in by.items():
            self.assertEqual(len(set(v)), 1, k)

    def test_case_set_catches_broken_rules(self):
        """Mutation check: each deliberately broken rule must fail some cases."""
        with open(os.path.join(ROOT, "causes.py")) as f:
            src = f.read()
        mutants = {
            "ignore direction": ("and eff[p] * total > 0", ""),
            "no measurement band": ("abs(errs[p]) >= band and", ""),
            "always blame drift": ("cands.sort(key=lambda p: -abs(eff[p]))",
                                   "cands.sort(key=lambda p: p != 'drift')"),
            "blame made shots": ("if made:", "if False:"),
            "aim treated like feet (x3)": ('kT * errs["aim"]', '(kT - 1) * errs["aim"]'),
            "never mixed": ("MIXED_RATIO = 0.75", "MIXED_RATIO = 9.0"),
        }
        for name, (a, b) in mutants.items():
            self.assertIn(a, src, name)
            ns = {"__name__": "mutant"}
            exec(compile(src.replace(a, b, 1), "mutant", "exec"), ns)
            self.assertGreater(len(self.run_rule(ns["diagnose"])), 0, f"mutant survived: {name}")

    def test_sentence(self):
        r = causes.diagnose((10,), recommend((10,))["stand"], 20, recommend((10,))["stand"] + 3)
        self.assertEqual(r["label"], "DRIFT")
        self.assertEqual(causes.sentence(r, "R"), "Your walk drifted 3 boards left.")
        self.assertEqual(causes.sentence(r, "L"), "Your walk drifted 3 boards right.")


class Artifacts(unittest.TestCase):
    def test_committed_tables_are_current(self):
        import checker
        rows = checker.our_table()
        with open(os.path.join(ROOT, "checker_table.csv")) as f:
            n = sum(1 for _ in f) - 1
        self.assertEqual(n, len(rows))
        with open(os.path.join(ROOT, "cases.json")) as f:
            self.assertEqual(json.load(f), json.loads(json.dumps(cases_mod.build())))


if __name__ == "__main__":
    unittest.main()

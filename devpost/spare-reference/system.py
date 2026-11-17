"""Spare systems: our straight-ball system and published ones, evaluated
with the geometry in geometry.py.

All boards are for a RIGHT-handed bowler (counted from the right gutter).
Left-handers: same numbers, mirrored leave (geometry.mirror_leave).

STAND board here = the board under the slide foot, the way coaches quote it
(the bowler starts on it and walks straight, so it is also the foul-line
board). The ball goes down `offset` boards to the RIGHT of the slide foot
(lower board number): laydown = stand - offset. Default offset 6 boards
(bowlingball.com: "5 or 6 boards"; BTM example: 6). It is personal and the
Lens must calibrate it; see the sensitivity table in the checker.
"""
from geometry import Path, evaluate, ARROW_Y, _PIN_LAT, _PIN_ROW

DEFAULT_OFFSET = 6.0
RIGHT_TARGET = 20.0   # centre (4th) arrow for right-side / centre leaves
LEFT_TARGET = 15.0    # 3rd arrow from the right for left-side leaves

SINGLES = [(p,) for p in range(1, 11)]
DOUBLES = [(2, 8), (3, 9), (3, 6), (2, 4), (6, 10), (4, 7), (3, 10), (2, 7),
           (1, 2), (1, 3), (2, 5), (3, 5), (5, 8), (5, 9)]
MULTI = [(2, 4, 5), (3, 5, 6), (2, 4, 5, 8), (3, 5, 6, 9), (3, 6, 10), (2, 4, 7),
         (1, 2, 4), (1, 3, 6), (1, 2, 4, 7), (1, 3, 6, 10)]
SPLITS = [(7, 10), (4, 6), (6, 7, 10), (4, 7, 10), (5, 7), (5, 10), (8, 10), (7, 9),
          (1, 2, 10), (1, 3, 7)]
ALL_LEAVES = SINGLES + DOUBLES + MULTI + SPLITS


def leave_name(leave):
    return "-".join(str(p) for p in leave)


def side_of(leave):
    lat = sum(_PIN_LAT[p] for p in leave) / len(leave)
    return "left" if lat > 0 else ("right" if lat < 0 else "centre")


def declared_target(leave):
    return LEFT_TARGET if side_of(leave) == "left" else RIGHT_TARGET


def best_laydown(leave, target, arrow_y=ARROW_Y, step=0.05):
    """Laydown board that maximises the worst margin (straight line, direct
    contact). Also returns the convertible laydown interval [lo, hi]."""
    best = None
    ok = []
    lay = 0.5
    while lay <= 39.5 + 1e-9:
        r = evaluate(Path(lay, target, arrow_y), leave)
        if best is None or r["margin"] > best[1]:
            best = (lay, r["margin"])
        if r["made"]:
            ok.append(lay)
        lay = round(lay + step, 4)
    lo, hi = (min(ok), max(ok)) if ok else (None, None)
    return best[0], best[1], lo, hi


def recommend(leave, offset=DEFAULT_OFFSET, arrow_y=ARROW_Y):
    """Our declared straight-ball recommendation for one leave.

    Returns dict: stand (integer board), target, laydown, made, margin,
    laydown tolerance (boards left/right of the recommended laydown that still
    convert), and the category used for flags."""
    target = declared_target(leave)
    lay_opt, m_opt, lo, hi = best_laydown(leave, target, arrow_y)
    stand = round((lay_opt + offset) * 2) / 2   # half boards, as coaches quote them
    if stand == int(stand):
        stand = int(stand)
    lay = stand - offset
    r = evaluate(Path(lay, target, arrow_y), leave)
    tol = None
    if lo is not None:
        tol = (round(lay - lo, 2), round(hi - lay, 2))
    return {
        "leave": leave, "side": side_of(leave), "target": target,
        "stand": stand, "laydown": lay, "made": r["made"], "margin": r["margin"],
        "pins": r["pins"], "laydown_tol": tol, "best_margin": m_opt,
    }


def classify(rec):
    """How much the model can vouch for a recommendation.

    MODEL      single pin, or every pin touched directly with >= 1 board spare
               margin -> the straight-line model is the whole story.
    HUMAN      touched directly but some pin by < 1 board, or several pins in
               a row (the ball deflects off the first pin, which we don't
               model) -> needs a bowler/coach check on a real lane.
    NOT_OFFERED no straight line touches every pin (splits, washouts) -> the
               Lens doesn't offer the leave.
    """
    n = len(rec["leave"])
    if rec["best_margin"] < 0:
        return "NOT_OFFERED"
    if not rec["made"]:
        return "HUMAN"          # only a sub-half-board line exists
    if n == 1:
        return "MODEL"
    if rec["margin"] >= 1.0:
        return "MODEL+DEFLECTION"   # direct line touches all, deflection unmodelled
    return "HUMAN"


# ---------------------------------------------------------------- published
def stand_target_eval(leave, stand, target, offset=DEFAULT_OFFSET, arrow_y=ARROW_Y):
    return evaluate(Path(stand - offset, target, arrow_y), leave)


def three_six_nine_straight(strike_target=10.0, offset=DEFAULT_OFFSET, arrow_y=ARROW_Y):
    """Classic 3-6-9 applied to a STRAIGHT ball (the bug the judges found).

    Strike line: a straight ball through `strike_target` into the pocket
    (board 17.5, between the 1 and 3 pins). Right-side pins: move feet left
    3/6/9 (3, 6, 10), same target; left side mirror right 3/6/9 (2, 4, 7)."""
    pocket = 17.5
    k = arrow_y / (60 * 12.0)
    # x(pins) = L + (T-L)/k  ->  L = (T/k - pocket) / (1/k - 1)
    lay_strike = (strike_target / k - pocket) / (1 / k - 1)
    stand_strike = lay_strike + offset
    moves = {(3,): +3, (6,): +6, (10,): +9, (2,): -3, (4,): -6, (7,): -9}
    out = {}
    for leave, mv in moves.items():
        out[leave] = (stand_strike + mv, strike_target)
    return out, stand_strike


# Michelle Mullen (USBC Gold coach), bowl.com 2019, plastic ball, right-hander:
# 10-pin: slide on ~35, target between 3rd and 4th arrows counted right to
# left (board 17.5); 6: 3 right; 3/9: 6 right. 7-pin: slide ~15, target
# "between the third and fourth arrows" (count direction not stated -> we test
# both readings); 4: 3 left; 2/8: 6 left; 4-7: 1.5 left; 2-4-5, 2-8: 6 left.
def mullen(seven_target):
    t10 = 17.5
    return {
        (10,): (35, t10), (6,): (32, t10), (3,): (29, t10), (9,): (29, t10),
        (6, 10): (33.5, t10),  # not in the article: halfway, our interpolation
        (7,): (15, seven_target), (4,): (18, seven_target), (2,): (21, seven_target),
        (8,): (21, seven_target), (4, 7): (16.5, seven_target),
        (2, 8): (21, seven_target), (2, 4, 5): (21, seven_target),
    }

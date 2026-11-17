"""Cause attribution for Spare Line: start / aim / drift / mixed / unsure.

Inputs are what the Lens measures (all in boards, the bowler's own numbering):
  start  board under the slide foot when the bowler locks the aim
  aim    board the locked head direction crosses at the arrows
  foul   board under the slide foot at the foul line
plus the calibrated ball offset and the declared system.

Rule (written before the case set, see CASES.md):
  1. If the spare was made (in the preview: by geometry; on a real lane: as
     the bowler reports) -> MADE. A made spare is never blamed on anything.
  2. Each part's error is turned into its effect at the key pin:
       start: (1 - y/A) * start_error     (about -3 x)
       drift: (1 - y/A) * drift_error     (about -3 x)
       aim:   (y/A) * aim_error           (about +4 x)
     y = distance to the key pin, A = distance to the arrows.
  3. A part can be named only if its own error is at least `band` boards
     (the measurement band) AND it pushed the ball the way the ball missed.
  4. None qualifies -> UNSURE ("not your start, aim or walk": release, hook,
     speed, or measurement). One clearly largest -> that part. The second
     within 75 % of the first -> MIXED.
"""
from geometry import ARROW_Y, Path, evaluate, pin_xy, pins_ahead_of
from system import DEFAULT_OFFSET, recommend

PARTS = ("start", "drift", "aim")
MIXED_RATIO = 0.75


def lever(leave, rec):
    rec_path = Path(rec["laydown"], rec["target"])
    key = pins_ahead_of(rec_path, leave)[0]
    y = rec_path.closest_y(*pin_xy(key))
    return 1 - y / ARROW_Y, y / ARROW_Y, key


def diagnose(leave, start, aim, foul, offset=DEFAULT_OFFSET, band=1.0,
             expected_drift=0.0, reported_made=None):
    rec = recommend(leave, offset)
    exp_start = rec["stand"] - expected_drift
    errs = {
        "start": start - exp_start,
        "drift": (foul - start) - expected_drift,
        "aim": aim - rec["target"],
    }
    kL, kT, key = lever(leave, rec)
    eff = {"start": kL * errs["start"], "drift": kL * errs["drift"], "aim": kT * errs["aim"]}
    total = sum(eff.values())
    made_geom = evaluate(Path(foul - offset, aim), leave)["made"]
    made = made_geom if reported_made is None else reported_made
    out = {"errors": errs, "effects": eff, "total": total, "made": made,
           "made_geometry": made_geom, "key_pin": key}
    if made:
        out["label"] = "MADE"
        return out
    cands = [p for p in PARTS if abs(errs[p]) >= band and eff[p] * total > 0]
    if not cands:
        out["label"] = "UNSURE"
        return out
    cands.sort(key=lambda p: -abs(eff[p]))
    if len(cands) > 1 and abs(eff[cands[1]]) >= MIXED_RATIO * abs(eff[cands[0]]):
        out["label"] = "MIXED:" + "+".join(sorted(cands[:2]))
    else:
        out["label"] = cands[0].upper()
    return out


def sentence(result, hand="R"):
    """One line for the Lens. Boards grow toward the bowler's left for R."""
    lab = result["label"]
    e = result["errors"]

    def side(v):
        left = v > 0
        if hand == "L":
            left = not left
        return "left" if left else "right"

    if lab == "MADE":
        return "Made."
    if lab == "UNSURE":
        return "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes."
    bits = {
        "start": f"you started {abs(e['start']):.0f} boards {side(e['start'])} of the mark",
        "drift": f"your walk drifted {abs(e['drift']):.0f} boards {side(e['drift'])}",
        "aim": f"you aimed {abs(e['aim']):.0f} boards {side(e['aim'])} of the target",
    }
    if lab.startswith("MIXED:"):
        a, b = lab[6:].split("+")
        return f"Two things: {bits[a]}, and {bits[b]}."
    s = bits[lab.lower()]
    return s[0].upper() + s[1:] + "."

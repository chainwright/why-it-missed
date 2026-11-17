"""Straight-ball lane geometry for Spare Line.

Coordinate system (right-handed bowler's view, standing at the foul line):
  x = inches from the RIGHT edge of the lane (0 .. LANE_WIDTH)
  y = inches past the foul line (0 at the foul line)
Boards are numbered 1..39 from the bowler's gutter side (right side for a
right-hander), so board b has its centre at x = (b - 0.5) * BOARD_W.
A left-hander uses the same board numbers counted from the left, so the
whole problem mirrors: pin 10 <-> 7, 6 <-> 4, 3 <-> 2, 9 <-> 8.

Sources for the constants: see RESEARCH.md. Every value is a nominal
regulation value; real lanes vary within tolerance.
"""
import math

LANE_WIDTH = 41.5                 # in (Wikipedia/USBC nominal, +/- 0.5 in)
BOARDS = 39
BOARD_W = LANE_WIDTH / BOARDS     # ~1.064 in
HEAD_PIN_Y = 60 * 12.0            # in, foul line to centre of head pin
PIN_SPACING = 12.0                # in, centre to centre
ROW_DY = PIN_SPACING * math.sqrt(3) / 2   # ~10.39 in between rows
BALL_DIAM = 8.5                   # in, USBC minimum (8.5-8.595); min = conservative
PIN_DIAM = 4.766                  # in, maximum pin width (belly)
CONTACT_R = (BALL_DIAM + PIN_DIAM) / 2    # ball-centre to pin-centre distance at touch
ARROW_Y = 15 * 12.0               # in; "about 15 ft" (rule allows 12-16 ft)

# lateral offset of each pin from the head pin, in inches, + = toward the
# bowler's LEFT (higher board number for a right-hander)
_PIN_LAT = {1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18}
_PIN_ROW = {1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3}
MIRROR = {1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7}


def board_to_x(board):
    return (board - 0.5) * BOARD_W


def x_to_board(x):
    return x / BOARD_W + 0.5


HEAD_X = board_to_x(20)  # = LANE_WIDTH / 2


def pin_xy(pin):
    """Pin centre (x, y) in inches for a RIGHT-handed bowler's board numbering."""
    return HEAD_X + _PIN_LAT[pin], HEAD_PIN_Y + _PIN_ROW[pin] * ROW_DY


def pin_board(pin):
    return x_to_board(pin_xy(pin)[0])


def mirror_leave(pins):
    return tuple(sorted(MIRROR[p] for p in pins))


class Path:
    """Straight ball path: ball centre crosses `laydown` board at the foul line
    and `target` board at the arrows (ARROW_Y unless overridden)."""

    def __init__(self, laydown, target, arrow_y=ARROW_Y):
        self.laydown = float(laydown)
        self.target = float(target)
        self.arrow_y = float(arrow_y)
        self.x0 = board_to_x(laydown)
        self.dxdy = (board_to_x(target) - self.x0) / arrow_y

    def x_at(self, y):
        return self.x0 + self.dxdy * y

    def board_at(self, y):
        return x_to_board(self.x_at(y))

    def perp_dist(self, px, py):
        # distance from point to the infinite line x = x0 + dxdy*y
        return abs(px - self.x_at(py)) / math.sqrt(1 + self.dxdy ** 2)

    def closest_y(self, px, py):
        # y of the point on the path nearest the pin (where contact happens)
        k = self.dxdy
        return (py + k * (px - self.x0)) / (1 + k * k)


def contact(path, pin):
    """Return (touches, contact_margin_boards, gutter_margin_boards).

    contact margin: how many boards the ball centre could move sideways and
    still touch the pin (negative = misses by that much).
    gutter margin: smallest distance (boards) from ball centre to a lane edge
    between the foul line and the contact point; negative = ball is in the
    gutter before it reaches the pin.
    """
    px, py = pin_xy(pin)
    d = path.perp_dist(px, py)
    contact_margin_in = CONTACT_R - d
    y_end = min(max(path.closest_y(px, py), 0.0), py)
    xs = [path.x_at(0.0), path.x_at(y_end)]   # straight line: extremes at ends
    gutter_in = min(min(x, LANE_WIDTH - x) for x in xs)
    touches = contact_margin_in >= 0 and gutter_in >= 0
    return touches, contact_margin_in / BOARD_W, gutter_in / BOARD_W


def evaluate(path, leave):
    """Direct-contact check for every standing pin (deflection NOT modelled).

    Returns dict with made (all pins directly touched), per-pin margins and
    the overall margin (min over pins of min(contact, gutter))."""
    per = {}
    for p in leave:
        t, cm, gm = contact(path, p)
        per[p] = {"touch": t, "contact_margin": cm, "gutter_margin": gm}
    made = all(v["touch"] for v in per.values())
    margin = min(min(v["contact_margin"], v["gutter_margin"]) for v in per.values())
    return {"made": made, "pins": per, "margin": margin}


def pins_ahead_of(path, leave):
    """Order in which the ball's line passes the pins (by contact y)."""
    return sorted(leave, key=lambda p: path.closest_y(*pin_xy(p)))

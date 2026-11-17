// Straight-ball lane geometry. A line-for-line port of
// devpost/spare-reference/geometry.py (11 Nov 2026). Same constants, same
// formulas, same order of operations. Plain module: no Lens API, so node can
// import it too (node strips the types; no enums, namespaces or parameter
// properties here on purpose).
//
// Coordinate system (right-handed bowler's view, standing at the foul line):
//   x = inches from the RIGHT edge of the lane (0 .. LANE_WIDTH)
//   y = inches past the foul line (0 at the foul line)
// Board b (1..39, counted from the bowler's gutter side) has its centre at
// x = (b - 0.5) * BOARD_W. A left-hander uses the same numbers from the left,
// so the whole problem mirrors: pin 10 <-> 7, 6 <-> 4, 3 <-> 2, 9 <-> 8.

export const LANE_WIDTH = 41.5;
export const BOARDS = 39;
export const BOARD_W = LANE_WIDTH / BOARDS;
export const HEAD_PIN_Y = 60 * 12.0;
export const PIN_SPACING = 12.0;
export const ROW_DY = (PIN_SPACING * Math.sqrt(3)) / 2;
export const BALL_DIAM = 8.5;
export const PIN_DIAM = 4.766;
export const CONTACT_R = (BALL_DIAM + PIN_DIAM) / 2;
export const ARROW_Y = 15 * 12.0;

// lateral offset of each pin from the head pin, inches, + = toward the
// bowler's LEFT (higher board number for a right-hander)
export const PIN_LAT: { [pin: number]: number } = { 1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18 };
export const PIN_ROW: { [pin: number]: number } = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3 };
export const MIRROR: { [pin: number]: number } = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };

export type Leave = number[];

export function board_to_x(board: number): number {
  return (board - 0.5) * BOARD_W;
}

export function x_to_board(x: number): number {
  return x / BOARD_W + 0.5;
}

export const HEAD_X = board_to_x(20);

/** Pin centre [x, y] in inches for a RIGHT-handed bowler's board numbering. */
export function pin_xy(pin: number): [number, number] {
  return [HEAD_X + PIN_LAT[pin], HEAD_PIN_Y + PIN_ROW[pin] * ROW_DY];
}

export function pin_board(pin: number): number {
  return x_to_board(pin_xy(pin)[0]);
}

export function mirror_leave(pins: Leave): Leave {
  return pins.map((p) => MIRROR[p]).sort((a, b) => a - b);
}

/** Straight ball path: ball centre crosses `laydown` board at the foul line
 * and `target` board at the arrows (ARROW_Y unless overridden). */
export class Path {
  laydown: number;
  target: number;
  arrow_y: number;
  x0: number;
  dxdy: number;

  constructor(laydown: number, target: number, arrow_y: number = ARROW_Y) {
    this.laydown = laydown;
    this.target = target;
    this.arrow_y = arrow_y;
    this.x0 = board_to_x(laydown);
    this.dxdy = (board_to_x(target) - this.x0) / arrow_y;
  }

  x_at(y: number): number {
    return this.x0 + this.dxdy * y;
  }

  board_at(y: number): number {
    return x_to_board(this.x_at(y));
  }

  perp_dist(px: number, py: number): number {
    // distance from point to the infinite line x = x0 + dxdy*y
    return Math.abs(px - this.x_at(py)) / Math.sqrt(1 + this.dxdy * this.dxdy);
  }

  closest_y(px: number, py: number): number {
    const k = this.dxdy;
    return (py + k * (px - this.x0)) / (1 + k * k);
  }
}

export type Contact = [boolean, number, number];

/** [touches, contact_margin_boards, gutter_margin_boards]; see geometry.py. */
export function contact(path: Path, pin: number): Contact {
  const [px, py] = pin_xy(pin);
  const d = path.perp_dist(px, py);
  const contact_margin_in = CONTACT_R - d;
  const y_end = Math.min(Math.max(path.closest_y(px, py), 0.0), py);
  const xs = [path.x_at(0.0), path.x_at(y_end)];
  let gutter_in = Infinity;
  for (const x of xs) gutter_in = Math.min(gutter_in, Math.min(x, LANE_WIDTH - x));
  const touches = contact_margin_in >= 0 && gutter_in >= 0;
  return [touches, contact_margin_in / BOARD_W, gutter_in / BOARD_W];
}

export interface PinResult {
  touch: boolean;
  contact_margin: number;
  gutter_margin: number;
}

export interface Evaluation {
  made: boolean;
  pins: { [pin: number]: PinResult };
  margin: number;
}

/** Direct-contact check for every standing pin (deflection NOT modelled). */
export function evaluate(path: Path, leave: Leave): Evaluation {
  const per: { [pin: number]: PinResult } = {};
  let made = true;
  let margin = Infinity;
  for (const p of leave) {
    const [t, cm, gm] = contact(path, p);
    per[p] = { touch: t, contact_margin: cm, gutter_margin: gm };
  }
  for (const p of leave) {
    const v = per[p];
    if (!v.touch) made = false;
    margin = Math.min(margin, Math.min(v.contact_margin, v.gutter_margin));
  }
  return { made: made, pins: per, margin: margin };
}

/** Order in which the ball's line passes the pins (by contact y). Stable,
 * like Python's sorted(). */
export function pins_ahead_of(path: Path, leave: Leave): Leave {
  const keyed = leave.map((p, i) => {
    const [px, py] = pin_xy(p);
    return { p: p, i: i, k: path.closest_y(px, py) };
  });
  keyed.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i));
  return keyed.map((e) => e.p);
}

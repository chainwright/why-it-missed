// Every lane dimension, in centimetres, from the reference's constants
// (Assets/Scripts/Spare/SpareGeometry.ts, a port of geometry.py). Plain
// module, no Lens API: node tests it (tests/lane_layout.test.mjs).
//
// LANE-LOCAL FRAME (the "Lane" root's local space; the root is never rotated):
//   origin = the foul line, at the lane's centre line, on the lane surface
//   +X     = the bowler's RIGHT as they face the pins
//   +Y     = up (the lane surface is y = 0)
//   -Z     = toward the pins (a camera with identity rotation looks down -Z)
//   so a point d cm past the foul line has z = -d; the approach is z > 0.
//
// BOARDS: a right-hander counts board 1 from the RIGHT gutter (+X), a
// left-hander from the LEFT gutter (-X). Board b's centre sits (b - 0.5)
// board widths in from that gutter; board 20 is the centre line (x = 0).
// Pins are physical: their positions do not depend on the hand.

import { ARROW_Y, BALL_DIAM, BOARDS, BOARD_W, HEAD_PIN_Y, LANE_WIDTH, PIN_DIAM, ROW_DY, board_to_x, pin_xy, x_to_board } from "../Spare/SpareGeometry";

export const IN = 2.54; // cm per inch
export const FT = 12 * IN;

export const LANE_WIDTH_CM = LANE_WIDTH * IN; // 105.41
export const BOARD_COUNT = BOARDS; // 39
export const BOARD_W_CM = BOARD_W * IN; // 2.7028
export const HALF_W_CM = LANE_WIDTH_CM / 2;

// along the lane (distances past the foul line are positive; z = -distance)
export const APPROACH_LEN_CM = 15 * FT; // 457.2 behind the foul line
export const ARROWS_DIST_CM = ARROW_Y * IN; // 457.2, the model's arrow line
export const LANE_DOTS_DIST_CM = 7 * FT; // 213.36 ("about 7 ft")
export const HEAD_PIN_DIST_CM = HEAD_PIN_Y * IN; // 1828.8
export const PIN_ROW_DY_CM = ROW_DY * IN; // 26.4 (10.39 in)
export const PIN_SPACING_CM = 12 * IN; // 30.48
// Lane surface ends at the back of the pin deck: 60 ft + 34 3/16 in (nominal).
export const LANE_END_DIST_CM = HEAD_PIN_DIST_CM + 34.1875 * IN;

// marks
// Arrows: seven, on boards 5..35. On real lanes they form a V (centre arrow
// farthest, outer pairs nearer). We draw them in ONE straight row at the
// model's arrow line (457.2 cm) because the rule measures the aim where the
// head direction crosses 15 ft; an arrow drawn nearer than that line would
// sit up to half a board off the board the rule reads (computed for a stand
// on board 31 aiming at an arrow 30 cm nearer: about 0.6 board). Stagger 0
// is a stated simplification, not a real-lane claim.
export const ARROW_BOARDS = [5, 10, 15, 20, 25, 30, 35];
export const ARROW_STAGGER_CM = 0;
export const ARROW_LEN_CM = 6 * IN; // arrow triangle length along the lane
export const ARROW_W_CM = BOARD_W_CM; // one board wide at the base
// Lane dots: ten, boards 3, 5, 8, 11, 14 from each side.
export const LANE_DOT_BOARDS = [3, 5, 8, 11, 14, 26, 29, 32, 35, 37];
export const LANE_DOT_DIAM_CM = 1 * IN;
// Approach dots: two rows, 12 ft and 15 ft behind the foul line, seven each.
export const APPROACH_DOT_ROWS_CM = [12 * FT, 15 * FT];
export const APPROACH_DOT_BOARDS = [5, 10, 15, 20, 25, 30, 35];
export const APPROACH_DOT_DIAM_CM = 1 * IN;
export const FOUL_LINE_W_CM = 1.0; // drawn width along the lane
export const BOARD_LINE_W_CM = 0.12; // faint line between boards
export const GUTTER_W_CM = 9.25 * IN; // 23.5, hinted only

// pins and ball
export const PIN_HEIGHT_CM = 15 * IN; // 38.1
export const PIN_DIAM_CM = PIN_DIAM * IN; // 12.1
export const BALL_DIAM_CM = BALL_DIAM * IN; // 21.59

export type Hand = "R" | "L";

/** Lane-local x (cm) of the CENTRE of board `board` (float allowed) for a hand. */
export function boardToX(board: number, hand: Hand): number {
  const fromGutter = board_to_x(board) * IN; // cm in from that hand's gutter
  return hand === "L" ? -HALF_W_CM + fromGutter : HALF_W_CM - fromGutter;
}

/** Float board number at lane-local x (cm) for a hand; inverse of boardToX. */
export function xToBoard(x: number, hand: Hand): number {
  const fromGutter = hand === "L" ? x + HALF_W_CM : HALF_W_CM - x;
  return x_to_board(fromGutter / IN);
}

/** z (lane-local) of a point `dist` cm past the foul line (negative dist = behind it). */
export function zAtDistance(dist: number): number {
  return -dist;
}

/** Pin centre on the deck, lane-local cm: {x, z}. From the port's pin_xy. */
export function pinPos(pin: number): { x: number; z: number } {
  const [xin, yin] = pin_xy(pin); // inches from the RIGHT edge, inches past the foul line
  return { x: HALF_W_CM - xin * IN, z: -yin * IN };
}

export interface V3 {
  x: number;
  y: number;
  z: number;
}

/** Float board under a lane-local point (head-to-foot offset 0 in the preview). */
export function boardUnderPoint(p: V3, hand: Hand): number {
  return xToBoard(p.x, hand);
}

/** cm from the foul line, positive BEHIND it (on the approach). */
export function distanceToFoulLine(p: V3): number {
  return p.z;
}

/**
 * Board where a view direction, projected on the floor plane, crosses the
 * arrows' line (ARROWS_DIST_CM past the foul line). NaN if it never does:
 * the projected heading has no component toward the pins, or the point is
 * already past the arrows.
 */
export function aimBoardAtArrows(p: V3, view: V3, hand: Hand): number {
  const zArrows = zAtDistance(ARROWS_DIST_CM);
  const fx = view.x;
  const fz = view.z;
  if (!(fz < -1e-9)) return NaN; // level heading not toward the pins
  if (!(p.z > zArrows)) return NaN; // already at or past the arrows
  const t = (zArrows - p.z) / fz; // > 0
  return xToBoard(p.x + t * fx, hand);
}

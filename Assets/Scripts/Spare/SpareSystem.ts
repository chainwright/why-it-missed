// The declared straight-ball spare system. A port of the parts of
// devpost/spare-reference/system.py the Lens uses: constants, leave lists,
// leave_name, side_of, declared_target, best_laydown, recommend, classify.
// (The published-system comparisons in system.py are research, not ported.)
//
// All boards are for a RIGHT-handed bowler (counted from the right gutter).
// Left-handers: same numbers, mirrored leave (mirror_leave).
// STAND = board under the slide foot. The ball goes down `offset` boards to
// the RIGHT of the slide foot: laydown = stand - offset.
//
// Plain module, no Lens API.

import { ARROW_Y, PIN_LAT, Path, evaluate } from "./SpareGeometry";
import type { Evaluation, Leave, PinResult } from "./SpareGeometry";
import { pyRound, pyRoundInt } from "./SparePyMath";

export const DEFAULT_OFFSET = 6.0;
export const RIGHT_TARGET = 20.0;
export const LEFT_TARGET = 15.0;

export const SINGLES: Leave[] = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10]];
export const DOUBLES: Leave[] = [[2, 8], [3, 9], [3, 6], [2, 4], [6, 10], [4, 7], [3, 10], [2, 7],
  [1, 2], [1, 3], [2, 5], [3, 5], [5, 8], [5, 9]];
export const MULTI: Leave[] = [[2, 4, 5], [3, 5, 6], [2, 4, 5, 8], [3, 5, 6, 9], [3, 6, 10], [2, 4, 7],
  [1, 2, 4], [1, 3, 6], [1, 2, 4, 7], [1, 3, 6, 10]];
export const SPLITS: Leave[] = [[7, 10], [4, 6], [6, 7, 10], [4, 7, 10], [5, 7], [5, 10], [8, 10], [7, 9],
  [1, 2, 10], [1, 3, 7]];
export const ALL_LEAVES: Leave[] = SINGLES.concat(DOUBLES, MULTI, SPLITS);

export function leave_name(leave: Leave): string {
  return leave.map((p) => String(p)).join("-");
}

export function side_of(leave: Leave): string {
  let s = 0;
  for (const p of leave) s += PIN_LAT[p];
  const lat = s / leave.length;
  return lat > 0 ? "left" : lat < 0 ? "right" : "centre";
}

export function declared_target(leave: Leave): number {
  return side_of(leave) === "left" ? LEFT_TARGET : RIGHT_TARGET;
}

/** [best laydown, its margin, lo, hi] over laydowns 0.5..39.5 in 0.05 steps;
 * the first maximum wins (strict >), lay advances by round(lay + step, 4). */
export function best_laydown(leave: Leave, target: number, arrow_y: number = ARROW_Y, step: number = 0.05):
  [number, number, number | null, number | null] {
  let bestLay = 0;
  let bestMargin = 0;
  let haveBest = false;
  let lo: number | null = null;
  let hi: number | null = null;
  let lay = 0.5;
  while (lay <= 39.5 + 1e-9) {
    const r = evaluate(new Path(lay, target, arrow_y), leave);
    if (!haveBest || r.margin > bestMargin) {
      bestLay = lay;
      bestMargin = r.margin;
      haveBest = true;
    }
    if (r.made) {
      // lays only grow, so min/max of the made list = first/last made lay
      if (lo === null) lo = lay;
      hi = lay;
    }
    lay = pyRound(lay + step, 4);
  }
  return [bestLay, bestMargin, lo, hi];
}

export interface Recommendation {
  leave: Leave;
  side: string;
  target: number;
  stand: number;
  laydown: number;
  made: boolean;
  margin: number;
  pins: { [pin: number]: PinResult };
  laydown_tol: [number, number] | null;
  best_margin: number;
}

function recommendUncached(leave: Leave, offset: number, arrow_y: number): Recommendation {
  const target = declared_target(leave);
  const [lay_opt, m_opt, lo, hi] = best_laydown(leave, target, arrow_y);
  const stand = pyRoundInt((lay_opt + offset) * 2) / 2; // half boards, as coaches quote them
  const lay = stand - offset;
  const r: Evaluation = evaluate(new Path(lay, target, arrow_y), leave);
  let tol: [number, number] | null = null;
  if (lo !== null && hi !== null) {
    tol = [pyRound(lay - lo, 2), pyRound(hi - lay, 2)];
  }
  return {
    leave: leave, side: side_of(leave), target: target,
    stand: stand, laydown: lay, made: r.made, margin: r.margin,
    pins: r.pins, laydown_tol: tol, best_margin: m_opt,
  };
}

// recommend() runs a 781-step search. The Lens caches the result per
// (leave, offset, arrow_y); the cached object is the same numbers the
// reference computes (checked by tests/run_cases.mjs against python).
const recCache: { [key: string]: Recommendation } = {};

export function recommend(leave: Leave, offset: number = DEFAULT_OFFSET, arrow_y: number = ARROW_Y): Recommendation {
  const key = leave_name(leave) + "|" + offset + "|" + arrow_y;
  let rec = recCache[key];
  if (rec === undefined) {
    rec = recommendUncached(leave, offset, arrow_y);
    recCache[key] = rec;
  }
  return rec;
}

/** MODEL / MODEL+DEFLECTION / HUMAN / NOT_OFFERED, as in system.py. */
export function classify(rec: Recommendation): string {
  const n = rec.leave.length;
  if (rec.best_margin < 0) return "NOT_OFFERED";
  if (!rec.made) return "HUMAN";
  if (n === 1) return "MODEL";
  if (rec.margin >= 1.0) return "MODEL+DEFLECTION";
  return "HUMAN";
}

// The roll and its result: which pins the ball touches, the diagnosis and
// the sentence. Plain module, no Lens API; node tests it
// (tests/spare_roll.test.mjs).
//
// Uses the port unchanged, the way the case set does: the rule always works
// on the RIGHT-HANDER'S EQUIVALENT leave (rhLeave) with the bowler's own
// board numbers (a left-hander counts from the left gutter). The pins that
// physically fall are the mirror of the rh pins for a left-hander.
//   laydown = foul - offset (default 6)
//   path    = Path(laydown, aim): through `aim` at the arrows
//   touched = contact(path, pin) for each standing pin (direct contact only,
//             the gutter rule included); made = every pin touched
//   label   = diagnose(rhLeave, start, aim, foul) (offset, declared walk)
//   words   = spoken(sentence(label, hand)) ("1 boards" -> "1 board"; UNSURE reworded)
//   next    = nextBall(label, plan start, plan target, declared walk, hand): the next move, "" for a make
//   shown   = words, then next on its own line: what the reveal draws
// The roll timeline (the Lens's ball) is here too, so node can check it.

import { ARROW_Y, HEAD_PIN_Y, LANE_WIDTH, MIRROR, Path, evaluate, pin_xy } from "./SpareGeometry";
import type { Leave } from "./SpareGeometry";
import { DEFAULT_OFFSET, recommend } from "./SpareSystem";
import { diagnose, nextBall, sentence, spoken } from "./SpareCauses";
import type { Diagnosis } from "./SpareCauses";
import { rhEquivalent } from "./SpareRound";
import type { Hand } from "./SpareRound";

const IN = 2.54;

/** Seconds from the foul line to ROLL_END_DIST_CM. */
export const ROLL_S = 2.5;
/** Where the ball's roll ends: the back of the pin deck (60 ft + 34 3/16 in), cm past the foul line. */
export const ROLL_END_DIST_CM = (HEAD_PIN_Y + 34.1875) * IN;
/** The reveal starts this long after the roll ends (the ball has passed every pin). */
export const REVEAL_DELAY_S = 0.5;
/** A touched pin tips over in this long, starting when the ball reaches it. */
export const PIN_FALL_S = 0.3;

export interface RollPin {
  /** the pin as the bowler sees it (physical pin number) */
  pin: number;
  /** the right-hander's-equivalent pin the rule used */
  rhPin: number;
  touch: boolean;
  /** cm past the foul line where the ball's line passes the pin (contact point, clamped to 0..pin) */
  reachDistCm: number;
  /** seconds after the release when the ball reaches it */
  reachS: number;
}

export interface RollResult {
  hand: Hand;
  leave: Leave;
  rhLeave: Leave;
  start: number;
  aim: number;
  foul: number;
  offset: number;
  expectedDrift: number;
  laydown: number;
  made: boolean;
  pins: RollPin[];
  /** pins left standing, as the bowler sees them, sorted */
  standing: Leave;
  /** cm past the foul line where the ball's centre leaves the lane; Infinity if it never does before the deck's end */
  gutterDistCm: number;
  /** the side it leaves on, in the bowler's numbering: "low" (board < 0.5) or "high" (board > 39.5), "" if never */
  gutterSide: string;
  diagnosis: Diagnosis;
  label: string;
  sentence: string;
  /** the next move, one line ("Next ball: start on 31."); "" for a make */
  next: string;
  /** what the reveal draws: the sentence, then the next-ball line on its own line */
  shown: string;
  /** the system's start board (stand minus the declared walk) and target: for the reveal only */
  planStart: number;
  planTarget: number;
}

export interface RollOptions {
  offset?: number;
  expectedDrift?: number;
  reportedMade?: boolean | null;
}

/** Board (the bowler's numbering, float) of the ball's centre `distCm` past the foul line. */
export function ballBoardAt(laydown: number, aim: number, distCm: number): number {
  return new Path(laydown, aim).board_at(distCm / IN);
}

/** Where the ball's centre first leaves the lane (board < 0.5 or > 39.5), cm; Infinity if not before `endCm`. */
export function gutterDistance(laydown: number, aim: number, endCm: number = ROLL_END_DIST_CM): { dist: number; side: string } {
  const path = new Path(laydown, aim);
  const x0 = path.x_at(0);
  if (x0 < 0) return { dist: 0, side: "low" };
  if (x0 > LANE_WIDTH) return { dist: 0, side: "high" };
  const k = path.dxdy;
  let y = Infinity;
  let side = "";
  if (k < 0) {
    y = -x0 / k;
    side = "low";
  } else if (k > 0) {
    y = (LANE_WIDTH - x0) / k;
    side = "high";
  }
  const d = y * IN;
  return d <= endCm ? { dist: d, side: side } : { dist: Infinity, side: "" };
}

export function computeRoll(hand: Hand, leave: Leave, start: number, aim: number, foul: number, opts: RollOptions = {}): RollResult {
  const offset = opts.offset === undefined ? DEFAULT_OFFSET : opts.offset;
  const expectedDrift = opts.expectedDrift === undefined ? 0 : opts.expectedDrift;
  const rh = rhEquivalent(leave, hand).sort((a, b) => a - b);
  const laydown = foul - offset;
  const path = new Path(laydown, aim, ARROW_Y);
  const ev = evaluate(path, rh);
  const speed = ROLL_END_DIST_CM / ROLL_S;
  const pins: RollPin[] = rh.map((p) => {
    const [px, py] = pin_xy(p);
    const reach = Math.min(Math.max(path.closest_y(px, py), 0), py) * IN;
    return { pin: hand === "L" ? MIRROR[p] : p, rhPin: p, touch: ev.pins[p].touch, reachDistCm: reach, reachS: reach / speed };
  });
  pins.sort((a, b) => a.pin - b.pin);
  const standing = pins.filter((q) => !q.touch).map((q) => q.pin).sort((a, b) => a - b);
  const g = gutterDistance(laydown, aim);
  const dg = diagnose(rh, start, aim, foul, {
    offset: offset, expected_drift: expectedDrift,
    reported_made: opts.reportedMade === undefined ? null : opts.reportedMade,
  });
  const rec = recommend(rh, offset);
  const words = spoken(sentence(dg, hand));
  const next = spoken(nextBall(dg.label, rec.stand - expectedDrift, rec.target, expectedDrift, hand));
  return {
    hand: hand, leave: leave.slice().sort((a, b) => a - b), rhLeave: rh, start: start, aim: aim, foul: foul,
    offset: offset, expectedDrift: expectedDrift, laydown: laydown, made: ev.made, pins: pins, standing: standing,
    gutterDistCm: g.dist, gutterSide: g.side, diagnosis: dg, label: dg.label, sentence: words,
    next: next, shown: next === "" ? words : words + "\n" + next,
    planStart: rec.stand - expectedDrift, planTarget: rec.target,
  };
}

/** The ball at `tS` seconds after the release: distance past the foul line (cm), clamped to the roll's end. */
export function ballDistanceAt(tS: number): number {
  return Math.min(Math.max(tS, 0), ROLL_S) * (ROLL_END_DIST_CM / ROLL_S);
}

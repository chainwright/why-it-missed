// Cause attribution: start / aim / drift / mixed / unsure. A port of
// devpost/spare-reference/causes.py (lever, diagnose, sentence), unchanged in
// behaviour.
//
// Inputs are what the Lens measures (boards, the bowler's own numbering):
//   start  board under the slide foot when the bowler locks the aim
//   aim    board the locked head direction crosses at the arrows
//   foul   board under the slide foot at the foul line
// Rule: made -> MADE (never blamed). Otherwise each part's error becomes its
// effect at the key pin (start, drift: (1 - y/A) x; aim: (y/A) x). A part can
// be named only if its error is >= band boards AND it pushed the ball the way
// it missed. None -> UNSURE; one clearly largest -> that part; the second
// within 75 % of the first -> MIXED.
//
// Plain module, no Lens API. tests/run_mutants.mjs text-replaces exact lines
// of this file; keep them unique.

import { ARROW_Y, Path, evaluate, pin_xy, pins_ahead_of } from "./SpareGeometry";
import type { Leave } from "./SpareGeometry";
import { DEFAULT_OFFSET, recommend } from "./SpareSystem";
import type { Recommendation } from "./SpareSystem";
import { pyFormat0f } from "./SparePyMath";

export const PARTS = ["start", "drift", "aim"];
export const MIXED_RATIO = 0.75;

export interface Parts {
  start: number;
  drift: number;
  aim: number;
}

export interface Diagnosis {
  errors: Parts;
  effects: Parts;
  total: number;
  made: boolean;
  made_geometry: boolean;
  key_pin: number;
  label: string;
}

export interface DiagnoseOptions {
  offset?: number;
  band?: number;
  expected_drift?: number;
  reported_made?: boolean | null;
}

/** [kL, kT, key pin]: the foot and aim levers at the first pin the planned line reaches. */
export function lever(leave: Leave, rec: Recommendation): [number, number, number] {
  const rec_path = new Path(rec.laydown, rec.target);
  const key = pins_ahead_of(rec_path, leave)[0];
  const [px, py] = pin_xy(key);
  const y = rec_path.closest_y(px, py);
  return [1 - y / ARROW_Y, y / ARROW_Y, key];
}

function partOf(o: Parts, p: string): number {
  return p === "start" ? o.start : p === "drift" ? o.drift : o.aim;
}

export function diagnose(leave: Leave, start: number, aim: number, foul: number, opts: DiagnoseOptions = {}): Diagnosis {
  const offset = opts.offset === undefined ? DEFAULT_OFFSET : opts.offset;
  const band = opts.band === undefined ? 1.0 : opts.band;
  const expected_drift = opts.expected_drift === undefined ? 0.0 : opts.expected_drift;
  const reported_made = opts.reported_made === undefined ? null : opts.reported_made;

  const rec = recommend(leave, offset);
  const exp_start = rec.stand - expected_drift;
  const errs: Parts = {
    start: start - exp_start,
    drift: (foul - start) - expected_drift,
    aim: aim - rec.target,
  };
  const [kL, kT, key] = lever(leave, rec);
  const eff: Parts = { start: kL * errs.start, drift: kL * errs.drift, aim: kT * errs.aim };
  const total = 0 + eff.start + eff.drift + eff.aim;
  const made_geom = evaluate(new Path(foul - offset, aim), leave).made;
  const made = reported_made === null ? made_geom : reported_made;
  const out: Diagnosis = {
    errors: errs, effects: eff, total: total, made: made,
    made_geometry: made_geom, key_pin: key, label: "",
  };
  if (made) {
    out.label = "MADE";
    return out;
  }
  const cands = PARTS.filter((p) => Math.abs(partOf(errs, p)) >= band && partOf(eff, p) * total > 0);
  if (cands.length === 0) {
    out.label = "UNSURE";
    return out;
  }
  // stable sort by -|effect|, like Python's cands.sort(key=lambda p: -abs(eff[p]))
  cands.sort((a, b) => -Math.abs(partOf(eff, a)) - -Math.abs(partOf(eff, b)));
  if (cands.length > 1 && Math.abs(partOf(eff, cands[1])) >= MIXED_RATIO * Math.abs(partOf(eff, cands[0]))) {
    out.label = "MIXED:" + cands.slice(0, 2).sort().join("+");
  } else {
    out.label = cands[0].toUpperCase();
  }
  return out;
}

/** One line for the Lens. Boards grow toward the bowler's left for R. */
export function sentence(result: Diagnosis, hand: string = "R"): string {
  const lab = result.label;
  const e = result.errors;

  const side = (v: number): string => {
    let left = v > 0;
    if (hand === "L") left = !left;
    return left ? "left" : "right";
  };

  if (lab === "MADE") return "Made.";
  if (lab === "UNSURE") {
    return "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes.";
  }
  const bits: { [part: string]: string } = {
    start: "you started " + pyFormat0f(Math.abs(e.start)) + " boards " + side(e.start) + " of the mark",
    drift: "your walk drifted " + pyFormat0f(Math.abs(e.drift)) + " boards " + side(e.drift),
    aim: "you aimed " + pyFormat0f(Math.abs(e.aim)) + " boards " + side(e.aim) + " of the target",
  };
  if (lab.indexOf("MIXED:") === 0) {
    const ab = lab.substring(6).split("+");
    return "Two things: " + bits[ab[0]] + ", and " + bits[ab[1]] + ".";
  }
  const s = bits[lab.toLowerCase()];
  return s.charAt(0).toUpperCase() + s.substring(1) + ".";
}

/** The port's UNSURE sentence, word for word (causes.py). The Lens does not show it: see spoken(). */
export const UNSURE_PORT = "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes.";
/**
 * UNSURE as the Lens shows it (session 9). The port's words claimed three things the rule cannot know: that
 * the three parts were "on plan" (UNSURE only means no part was both 1 board off and pushing the ball the way
 * it missed), that the miss "came from the release" (never measured), and "not your ... eyes" (never measured).
 */
export const UNSURE_SHOWN = "No clear cause in your start, aim or walk. This Lens does not measure the release.";

/**
 * What the Lens shows for a line of the port: "1 boards" -> "1 board", and the UNSURE sentence in the words
 * above. sentence() stays the exact port of causes.py (parity with the Python reference); only the display
 * goes through this. "11 boards" is untouched (word boundary before the 1).
 */
export function spoken(s: string): string {
  if (s === UNSURE_PORT) return UNSURE_SHOWN;
  return s.replace(/\b1 boards\b/g, "1 board");
}

/** A board as the Lens words it: "31", "29.5" (nearest half board). */
export function boardWords(board: number): string {
  const r = Math.round(board * 2) / 2;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

/**
 * The next move, one line under the sentence (session 9; judge round 2: the sentence named the cause and
 * stopped). It repeats the plan for the part(s) the rule named, with the plan's own board numbers:
 *   START -> "Next ball: start on 31."          DRIFT -> "Next ball: start on 31 and walk straight."
 *   AIM   -> "Next ball: aim at board 20."      MIXED -> both parts' moves
 *   UNSURE -> the whole plan ("start on 31, aim at board 20")     MADE -> "" (a make is never picked apart)
 * `planStart` is the system's start board (stand minus the declared walk), `planTarget` its board at the
 * arrows, `expectedDrift` the declared walk in the bowler's own numbering (0 = straight). The numbers are the
 * reference's geometry (not yet coach-checked: devpost/CLAIMS.md).
 */
export function nextBall(label: string, planStart: number, planTarget: number, expectedDrift: number = 0, hand: string = "R"): string {
  if (label === "MADE") return "";
  const start = "start on " + boardWords(planStart);
  const aim = "aim at board " + boardWords(planTarget);
  let walk = "walk straight";
  if (expectedDrift !== 0) {
    let left = expectedDrift > 0;
    if (hand === "L") left = !left;
    walk = "walk your usual " + boardWords(Math.abs(expectedDrift)) + (left ? " left" : " right");
  }
  let moves: string[];
  if (label === "START") moves = [start];
  else if (label === "DRIFT") moves = [start, walk];
  else if (label === "AIM") moves = [aim];
  else if (label.indexOf("MIXED:") === 0) {
    const ab = label.substring(6).split("+");
    const has = (p: string): boolean => ab.indexOf(p) >= 0;
    // a start or a walk fault is fixed from the start board; an aim fault at the arrows; the walk is said last
    moves = [];
    if (has("start") || (has("drift") && !has("aim"))) moves.push(start);
    if (has("aim")) moves.push(aim);
    if (has("drift")) moves.push(walk);
  } else return "Next ball: " + start + ", " + aim + "."; // UNSURE: the whole plan again
  return "Next ball: " + moves.join(" and ") + ".";
}

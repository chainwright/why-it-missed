// Where the reveal's marks, glow and sentence go. Plain module, no Lens API;
// node tests it (tests/reveal_layout.test.mjs). Lane-local cm
// (Lane/LaneLayout.ts: +x bowler's right, +y up, z = cm behind the foul
// line, so a point d cm past it has z = -d).
//
// The marks (on the lane's own boards):
//   start   "Start Strip"  solid strip on the start board, and "Plan Tick", a
//           hollow outline on the system's start board for this leave
//           (recommend().stand minus the declared walk), on one row just SHORT
//           of the lane dots (centre STRIP_DIST_CM = 197 cm past the foul
//           line; the dots are at 213.36 cm): the marks are offset from the
//           dots row, not drawn over the dots, so they never merge with them.
//   walk    "Walk Bracket" a thin bar just PAST the dots row (BRACKET_DIST_CM
//           = 229 cm) from the start board's centre to the foul board's
//           centre, with a leg at each end pointing back toward the bowler;
//           drift under half a board draws the minimal bracket (one board
//           wide, centred on the foul board).
//   aim     "Aim Dot" a filled oval at the arrows (457.2 cm) on the locked aim
//           board, and "Target Ring", a hollow oval on the system's target.
//           The dot is 3 boards across and stretched along the lane (the floor
//           is seen at about 18 deg from the foul line, so 3 x 3 boards would
//           read as a sliver: session 4 measured a 1-board dot at 13 x 4 px).
//           The ring is 5.6 boards across with a 0.6-board line, so its inner
//           edge is 0.7 board outside the dot all round (0.43 at the glow's
//           peak) and it is drawn AFTER the dot: session 6's ring (inner edge
//           0.05 board from the dot, drawn under it) read as one oval with the
//           dot when the aim was on target.
// The lane's own dots and arrows dim to LANE_MARK_DIM of their colour while
// marks are up (not for a make): session 6 measured amber marks at grey 227
// against lane dots 226 and arrows 224, i.e. told apart by shape and place
// only. Dimmed, the lane's marks stay visible (they are the reference the
// boards are counted from) but sit well under every reveal mark.
// Colour per PART: green when that part's error is under 1 board, amber at 1
// board or more; the part's two marks share it, the shapes differ (strip /
// tick / bracket / dot / ring). Greyscale: amber is BRIGHT, green is DIM
// (both well above the wood), so they differ in brightness, not only hue
// (session 4: the first pair was 5 grey levels apart).
// Glow: the part(s) the rule names (DRIFT -> walk, MIXED -> both, UNSURE ->
// none, MADE -> no marks at all).
// Timeline after the reveal starts: start blooms 0..0.3 s, walk 0.3..0.6,
// aim 0.6..0.9; then the glow and the sentence.

import { ARROWS_DIST_CM, BOARD_W_CM, LANE_DOTS_DIST_CM, boardToX } from "../Lane/LaneLayout";
import type { Hand, V3 } from "../Lane/LaneLayout";
import { FOV_H_DEG, FOV_V_DEG } from "../UI/UiLayout";
import type { RollResult } from "../Spare/SpareRoll";

export const STRIP_DIST_CM = Math.round(LANE_DOTS_DIST_CM - 16.36); // 197: centre of the start row, cm past the foul line
export const STRIP_LEN_CM = 18; // along the lane (ends at 206: 7.4 cm short of the dots row)
export const STRIP_W_BOARDS = 1; // the strip is one board wide
export const TICK_W_BOARDS = 1.7; // the plan tick's outline: wider than a board, so a strip inside it shows
export const TICK_LEN_CM = 24;
export const TICK_LINE_CM = 0.9;
export const BRACKET_DIST_CM = Math.round(LANE_DOTS_DIST_CM + 15.64); // 229: the bar's centre (15.6 cm past the dots row)
export const BRACKET_BAR_CM = 1.6; // bar thickness along the lane
export const BRACKET_LEG_CM = 9; // legs point back toward the bowler
export const BRACKET_LEG_W_CM = 0.9;
export const DOT_W_BOARDS = 3; // aim dot / ring across the lane
export const DOT_STRETCH = 2.6; // along-lane length / width
export const RING_W_BOARDS = 5.6;
export const RING_LINE_BOARDS = 0.6;
export const MIN_BRACKET_DRIFT = 0.5;

export const BLOOM_S = 0.3;
export const PART_ORDER = ["start", "walk", "aim"];
export const GLOW_AT_S = 3 * BLOOM_S;
/** Glow: brighter and up to this much larger, pulsing. */
export const GLOW_SCALE = 1.18;
export const GLOW_PERIOD_S = 1.2;

/** Linear RGBA. Amber bright, green dim, both light enough on the additive display. */
export const GREEN_RGBA = [0.3, 0.68, 0.36, 1];
export const AMBER_RGBA = [1.0, 0.8, 0.38, 1];
/** glow: the part's colour pushed toward white */
export const GLOW_MIX = 0.45;
/** The lane's own dots and arrows are drawn at this fraction of their colour while reveal marks are up. */
export const LANE_MARK_DIM = 0.5;

/**
 * 0..1: how far the lane's own marks have dimmed `age` s after the reveal
 * starts (with the first bloom). A make draws no marks, so nothing dims.
 * The lane's mark colour is its own colour x (1 - (1 - LANE_MARK_DIM) x this).
 */
export function laneMarkDim(label: string, age: number): number {
  if (label === "MADE" || !(age > 0)) return 0;
  return Math.min(age / BLOOM_S, 1);
}

/**
 * The stalk beside the sentence: as tall as the text block it carries
 * (`textHeightCm`, measured from the drawn text), never the whole band; none
 * for "Made." (session 6: a full-height pole beside one word read as a divider).
 */
export function stalkHeight(label: string, textHeightCm: number): number {
  if (label === "MADE" || !(textHeightCm > 0)) return 0;
  return textHeightCm;
}

export type Part = "start" | "walk" | "aim";
export type MarkKind = "strip" | "tick" | "bracket" | "dot" | "ring";

export interface Mark {
  name: string;
  part: Part;
  kind: MarkKind;
  /** the board the mark sits on (bracket: the start board) */
  board: number;
  /** bracket only: the foul board */
  board2: number;
  /** lane-local centre */
  x: number;
  z: number;
  /** across (x) and along (z) size, cm */
  w: number;
  len: number;
  amber: boolean;
  glow: boolean;
}

/** Errors per part, as the rule computes them (diagnose's errors). */
export function partErrors(r: RollResult): { start: number; walk: number; aim: number } {
  const e = r.diagnosis.errors;
  return { start: e.start, walk: e.drift, aim: e.aim };
}

/** The parts the label names. */
export function glowParts(label: string): Part[] {
  if (label === "START") return ["start"];
  if (label === "DRIFT") return ["walk"];
  if (label === "AIM") return ["aim"];
  if (label.indexOf("MIXED:") === 0) {
    return label.substring(6).split("+").map((p) => (p === "drift" ? "walk" : p) as Part);
  }
  return [];
}

export function isAmber(err: number): boolean {
  return Math.abs(err) >= 1;
}

/** The five marks for a miss; [] for a make. */
export function revealMarks(r: RollResult): Mark[] {
  if (r.label === "MADE") return [];
  const hand: Hand = r.hand;
  const err = partErrors(r);
  const glow = glowParts(r.label);
  const g = (p: Part): boolean => glow.indexOf(p) >= 0;
  const mk = (name: string, part: Part, kind: MarkKind, board: number, board2: number, x: number, dist: number, w: number, len: number): Mark => ({
    name: name, part: part, kind: kind, board: board, board2: board2, x: x, z: -dist, w: w, len: len,
    amber: isAmber(err[part]), glow: g(part),
  });
  const out: Mark[] = [];
  out.push(mk("Start Strip", "start", "strip", r.start, NaN, boardToX(r.start, hand), STRIP_DIST_CM, STRIP_W_BOARDS * BOARD_W_CM, STRIP_LEN_CM));
  out.push(mk("Plan Tick", "start", "tick", r.planStart, NaN, boardToX(r.planStart, hand), STRIP_DIST_CM, TICK_W_BOARDS * BOARD_W_CM, TICK_LEN_CM));
  const xa = boardToX(r.start, hand), xb = boardToX(r.foul, hand);
  const minimal = Math.abs(r.foul - r.start) < MIN_BRACKET_DRIFT;
  out.push(mk("Walk Bracket", "walk", "bracket", r.start, r.foul, minimal ? xb : (xa + xb) / 2, BRACKET_DIST_CM,
    minimal ? BOARD_W_CM : Math.abs(xb - xa), BRACKET_BAR_CM));
  out.push(mk("Aim Dot", "aim", "dot", r.aim, NaN, boardToX(r.aim, hand), ARROWS_DIST_CM, DOT_W_BOARDS * BOARD_W_CM, DOT_W_BOARDS * BOARD_W_CM * DOT_STRETCH));
  out.push(mk("Target Ring", "aim", "ring", r.planTarget, NaN, boardToX(r.planTarget, hand), ARROWS_DIST_CM, RING_W_BOARDS * BOARD_W_CM, RING_W_BOARDS * BOARD_W_CM * DOT_STRETCH));
  return out;
}

/** 0..1: how far a part's bloom has gone `t` s after the reveal starts. */
export function bloom(part: Part, t: number): number {
  const i = PART_ORDER.indexOf(part);
  return Math.min(Math.max((t - i * BLOOM_S) / BLOOM_S, 0), 1);
}

/** Glow pulse 0..1 at `t` s after the reveal starts (0 before GLOW_AT_S). */
export function glowPulse(t: number): number {
  if (t < GLOW_AT_S) return 0;
  return 0.5 - 0.5 * Math.cos(((t - GLOW_AT_S) / GLOW_PERIOD_S) * 2 * Math.PI);
}

// ---- words on the marks (session 9; judge round 2: "the reveal marks have no labels", "the plan tick carries no number")
// Small upright labels that face the eye, standing on the lane beside their mark:
//   "you"      under the start strip (the board the bowler started on), one row nearer the marks than "plan"
//   "plan 31"  under the plan tick (the board the system starts this leave on; the next-ball line names the same board)
//   "walk"     beside the walk bracket's foul-line end, on the side the walk went (the other side at the lane's edge)
//   "plan 20"  past the target ring (the system's board at the arrows)
//   "you"      past the aim dot, one row past "plan 20"
// "you" and "plan" stand in two rows, so they never collide when the bowler stood on the plan's board. All
// stand OUTSIDE the sentence's band (below the dots-row marks, past the arrows), so they cover neither a
// mark nor the sentence, and they bloom with their mark. A make has none.
/** Cap height of a label at the dots row / at the arrows (cm): about 0.8 deg and 0.7 deg from the foul line. */
export const LABEL_NEAR_CAP_CM = 3.2;
export const LABEL_FAR_CAP_CM = 6;
/** Where the labels stand, cm past the foul line (the start row's marks begin at 185; the ring ends at 477). */
export const LABEL_PLAN_DIST_CM = 163;
export const LABEL_YOU_DIST_CM = 174;
export const LABEL_RING_DIST_CM = 484;
export const LABEL_DOT_DIST_CM = 524;
/** "walk": level with the bracket's legs, this far clear of the bracket's end (cm), and its half width as placed. */
export const LABEL_WALK_DIST_CM = 224;
export const LABEL_WALK_GAP_CM = 1.5;
export const LABEL_WALK_HALF_W_CM = 4.2;
/** A label's centre is this many cap heights above the lane (its letters, descenders included, clear the floor). */
export const LABEL_CENTRE_UP = 0.8;

export interface MarkLabel {
  name: string;
  /** the mark it belongs to (Mark.name) */
  mark: string;
  part: Part;
  text: string;
  /** lane-local centre */
  x: number;
  y: number;
  z: number;
  capCm: number;
}

/** A board as a label words it: "31", "29.5". */
export function labelBoard(board: number): string {
  const r = Math.round(board * 2) / 2;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

/** The labels for a miss; [] for a make. */
export function markLabels(r: RollResult): MarkLabel[] {
  if (r.label === "MADE") return [];
  const hand: Hand = r.hand;
  const lab = (name: string, mark: string, part: Part, text: string, x: number, dist: number, cap: number): MarkLabel => ({
    name: name, mark: mark, part: part, text: text, x: x, y: cap * LABEL_CENTRE_UP, z: -dist, capCm: cap,
  });
  // "walk": outside the bracket's foul-line end, on the side the walk went; if that would leave the lane, outside its start end
  const xa = boardToX(r.start, hand), xb = boardToX(r.foul, hand);
  const minimal = Math.abs(r.foul - r.start) < MIN_BRACKET_DRIFT;
  const lo = minimal ? xb - BOARD_W_CM / 2 : Math.min(xa, xb), hi = minimal ? xb + BOARD_W_CM / 2 : Math.max(xa, xb);
  const out = BRACKET_LEG_W_CM / 2 + LABEL_WALK_GAP_CM + LABEL_WALK_HALF_W_CM;
  let side = minimal ? (xb > 0 ? -1 : 1) : (xb >= xa ? 1 : -1);
  const edge = (BOARD_W_CM * 39) / 2;
  if (Math.abs((side > 0 ? hi : lo) + side * (out + LABEL_WALK_HALF_W_CM)) > edge) side = -side;
  const walkX = (side > 0 ? hi : lo) + side * out;
  return [
    lab("Start Strip Label", "Start Strip", "start", "you", boardToX(r.start, hand), LABEL_YOU_DIST_CM, LABEL_NEAR_CAP_CM),
    lab("Plan Tick Label", "Plan Tick", "start", "plan " + labelBoard(r.planStart), boardToX(r.planStart, hand), LABEL_PLAN_DIST_CM, LABEL_NEAR_CAP_CM),
    lab("Walk Bracket Label", "Walk Bracket", "walk", "walk", walkX, LABEL_WALK_DIST_CM, LABEL_NEAR_CAP_CM),
    lab("Aim Dot Label", "Aim Dot", "aim", "you", boardToX(r.aim, hand), LABEL_DOT_DIST_CM, LABEL_FAR_CAP_CM),
    lab("Target Ring Label", "Target Ring", "aim", "plan " + labelBoard(r.planTarget), boardToX(r.planTarget, hand), LABEL_RING_DIST_CM, LABEL_FAR_CAP_CM),
  ];
}

// ---- the sentence on its stalk, and the buttons beside it
export const SENTENCE_AHEAD_CM = 120; // floor distance ahead of the eye
export const SENTENCE_CAP_CM = 4; // preferred cap height
// 2.4 cm (was 2.6): since session 9 the block also carries the next-ball line, so a two-cause sentence is seven
// or eight lines; 2.4 cm is the round card's cap height (1.1 deg at the block's distance)
export const SENTENCE_MIN_CAP_CM = 2.4; // long blocks step down to fit the band
// 33 cm (was 40): the row rack | text | buttons is 63 cm wide, and the frame is
// about 71 cm wide at the block (c4, session 6: the 70 cm row left the rack at
// u 0.022 and the buttons at u 0.978). c4 now measures u 0.070 .. 0.930 with a 63 cm row.
export const SENTENCE_WRAP_CM = 33; // text block width
// During the reveal the leave rack joins the sentence's row (session 6: the
// rack's 25 deg spot and the sentence's band are the same 20..32 deg slot from
// the foul line, so the first still had the text over the rack): scaled
// REVEAL_RACK_SCALE, its top level with the text's top, left of the text.
// Row, left to right: rack | gap | text | gap | buttons.
export const REVEAL_RACK_SCALE = 0.6;
// 4.5 cm (was 3): the made check hangs off the rack's top right corner, and at 3 cm its tip touched the "M"
// of "Made." (day-4 still 03). Now it is clear of the text by madeCheckClearCm() = 1.4 cm.
export const REVEAL_RACK_GAP_CM = 4.5;
/** The green check after a make: rack-local centre (cm, at rack scale 1) and size. */
export const MADE_CHECK_X_CM = 12.5;
export const MADE_CHECK_Y_CM = 7.5;
export const MADE_CHECK_SIZE_CM = 4.5;
/** the rack's full width and its extent above its centre at scale 1 (UiLayout: 20 cm, +9.5 cm) */
export const RACK_W_AT_1_CM = 20;
export const RACK_TOP_AT_1_CM = 9.5;
export const BUTTON_W_CM = 11;
export const BUTTON_H_CM = 10;
export const BUTTON_GAP_CM = 3;
export const BUTTONS_SIDE_GAP_CM = 4; // sentence block -> button column
/** Keep this much angle between the text block and the marks above / below it (deg). */
export const SENTENCE_CLEAR_DEG = 1.2;

const R2D = 180 / Math.PI;

/**
 * The band of depressions (deg below level) between the aim marks (above)
 * and the dots-row marks (below), from an eye at lane-local p. The sentence
 * block lives in it so it covers no mark.
 */
export function sentenceBand(p: V3): { top: number; bottom: number } {
  const h = p.y;
  const ringFar = p.z + ARROWS_DIST_CM - (RING_W_BOARDS * BOARD_W_CM * DOT_STRETCH) / 2; // nearest edge of the aim marks
  const nearMark = p.z + STRIP_DIST_CM + Math.max(STRIP_LEN_CM, TICK_LEN_CM) / 2; // far edge of the start row
  const bracketFar = p.z + BRACKET_DIST_CM + BRACKET_BAR_CM / 2;
  const top = Math.atan2(h, ringFar) * R2D + SENTENCE_CLEAR_DEG;
  const bottom = Math.atan2(h, Math.max(bracketFar, nearMark)) * R2D - SENTENCE_CLEAR_DEG;
  return { top: top, bottom: bottom };
}

export interface SentencePose {
  /** the block's top-centre anchor, lane-local */
  top: V3;
  /** the stalk's foot on the floor */
  foot: V3;
  /** the most block height (cm, in its plane) that stays in the band */
  maxHeightCm: number;
  /** button centres, lane-local, in the block's plane (Again above, Next leave below) */
  again: V3;
  next: V3;
  /** right vector (unit, lane-local) of the block's plane */
  right: V3;
  yawDeg: number;
}

/**
 * Place the sentence for an eye at p, heading yaw: the stalk stands
 * SENTENCE_AHEAD_CM ahead; the block's top sits at the band's top, the block
 * faces the eye, the buttons are a column beside it (to the right), top-aligned.
 * The whole thing is shifted left so block + buttons are centred on the heading.
 */
export function placeSentence(p: V3, yawDeg: number): SentencePose {
  const band = sentenceBand(p);
  const yr = yawDeg / R2D;
  const fwd = { x: Math.sin(yr), z: -Math.cos(yr) };
  const right = { x: Math.cos(yr), y: 0, z: Math.sin(yr) };
  const rackW = RACK_W_AT_1_CM * REVEAL_RACK_SCALE;
  const total = rackW + REVEAL_RACK_GAP_CM + SENTENCE_WRAP_CM + BUTTONS_SIDE_GAP_CM + BUTTON_W_CM;
  const shift = -total / 2 + rackW + REVEAL_RACK_GAP_CM + SENTENCE_WRAP_CM / 2; // the whole row centred on the heading
  const a = SENTENCE_AHEAD_CM;
  const topY = p.y - Math.tan(band.top / R2D) * a;
  const botY = p.y - Math.tan(band.bottom / R2D) * a;
  const cx = p.x + fwd.x * a + right.x * shift;
  const cz = p.z + fwd.z * a + right.z * shift;
  // the block faces the eye, tilted: its height in its own plane is about the vertical span / cos(mean depression)
  const mean = ((band.top + band.bottom) / 2) / R2D;
  const maxH = (topY - botY) * Math.cos(mean);
  const bx = SENTENCE_WRAP_CM / 2 + BUTTONS_SIDE_GAP_CM + BUTTON_W_CM / 2;
  const btn = (dy: number): V3 => ({ x: cx + right.x * bx, y: topY - dy, z: cz + right.z * bx });
  return {
    top: { x: cx, y: topY, z: cz }, foot: { x: cx, y: 0, z: cz }, maxHeightCm: maxH,
    again: btn(BUTTON_H_CM / 2), next: btn(BUTTON_H_CM * 1.5 + BUTTON_GAP_CM), right: right, yawDeg: yawDeg,
  };
}

/** Clear space (cm) between the made check's right tip and the text's left edge during the reveal. */
export function madeCheckClearCm(): number {
  // the check mesh reaches 0.5 x size right of its centre, plus half its stroke (0.16 x size / 2)
  const tip = (MADE_CHECK_X_CM + MADE_CHECK_SIZE_CM * (0.5 + 0.08)) * REVEAL_RACK_SCALE;
  return (RACK_W_AT_1_CM * REVEAL_RACK_SCALE) / 2 + REVEAL_RACK_GAP_CM - tip;
}

/** The rack's position in the sentence block's plane during the reveal (block-local cm: x right, y up from the text's top). */
export function revealRackLocal(): { x: number; y: number; scale: number } {
  return {
    x: -SENTENCE_WRAP_CM / 2 - REVEAL_RACK_GAP_CM - (RACK_W_AT_1_CM * REVEAL_RACK_SCALE) / 2,
    y: -RACK_TOP_AT_1_CM * REVEAL_RACK_SCALE, scale: REVEAL_RACK_SCALE,
  };
}

/** Is a direction (deg off the view axis, horizontal / vertical) inside the measured frame? */
export function insideFrame(hDeg: number, vDeg: number): boolean {
  return Math.abs(hDeg) <= FOV_H_DEG / 2 && Math.abs(vDeg) <= FOV_V_DEG / 2;
}

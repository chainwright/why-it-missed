// Where the reveal's marks, glow and sentence go. Plain module, no Lens API;
// node tests it (tests/reveal_layout.test.mjs). Lane-local cm
// (Lane/LaneLayout.ts: +x bowler's right, +y up, z = cm behind the foul
// line, so a point d cm past it has z = -d).
//
// The marks (on the lane's own boards):
//   walk    "Walk Bracket" a thin bar just SHORT of the lane dots (bar centre
//           BRACKET_DIST_CM = 209.6 cm past the foul line; the dots are at
//           213.36 cm) from the start board's centre to the foul board's
//           centre, with a leg at each end pointing back toward the bowler;
//           drift under half a board draws the minimal bracket (one board
//           wide, centred on the foul board).
//   start   "Start Strip"  solid strip on the start board, and "Plan Tick", a
//           hollow outline on the system's start board for this leave
//           (recommend().stand minus the declared walk), on one row just PAST
//           the dots (centre STRIP_DIST_CM = 224 cm). The marks are offset
//           from the dots row, not drawn over the dots, so they never merge
//           with them.
//           Session 10 (judge round 2, fix 11): until then the start row stood
//           SHORT of the dots (185..209 cm) with its words at 163 and 174 cm,
//           and the bracket past them. From the foul line that is 36..43 deg
//           below level: inside the frame at the scripted 28 deg look (which
//           reaches 46.3 deg), outside it at a 20 deg look (38.3 deg), the look
//           that also holds the pins. Everything at the feet now lies between
//           204 and 231 cm, which is inside the frame at both looks from
//           anywhere in the release zone (10 cm past the line to 40 cm behind).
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
// The two lines (session 10, "the ghost line"): the ball's path draws itself
// from the foul line to the deck in 0..0.45 s, the plan's path in 0.45..0.9 s;
// see ghostPaths() below.

import { ARROWS_DIST_CM, BOARD_W_CM, HALF_W_CM, LANE_DOTS_DIST_CM, boardToX } from "../Lane/LaneLayout";
import type { Hand, V3 } from "../Lane/LaneLayout";
import { FOV_H_DEG, FOV_V_DEG } from "../UI/UiLayout";
import { ROLL_END_DIST_CM, ballBoardAt, gutterDistance } from "../Spare/SpareRoll";
import type { RollResult } from "../Spare/SpareRoll";

export const STRIP_DIST_CM = Math.round(LANE_DOTS_DIST_CM + 10.64); // 224: centre of the start row, cm past the foul line
export const STRIP_LEN_CM = 10; // along the lane (219..229; was 18 while the row stood short of the dots)
export const STRIP_W_BOARDS = 1; // the strip is one board wide
export const TICK_W_BOARDS = 1.7; // the plan tick's outline: wider than a board, so a strip inside it shows
export const TICK_LEN_CM = 14; // 217..231: begins 2.4 cm past the dots (was 24)
export const TICK_LINE_CM = 0.9;
export const BRACKET_DIST_CM = 209.6; // the bar's centre: its far edge is 1.7 cm short of the dots (was 229, past them)
export const BRACKET_BAR_CM = 1.6; // bar thickness along the lane
export const BRACKET_LEG_CM = 4; // legs point back toward the bowler, to 204.8 cm (was 9)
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
// Small upright labels that face the eye, each standing BESIDE its own mark, level with it (session 10):
//   "you"      beside the start strip (the board the bowler started on)
//   "plan 31"  beside the plan tick (the board the system starts this leave on; the next-ball line names the same board)
//   "walk"     beside the walk bracket's foul-line end, on the side the walk went
//   "you"      beside the aim dot
//   "plan 20"  beside the target ring (the system's board at the arrows)
// A pair ("you" and "plan N" of one row) stands one on each side of its two marks, each on its own mark's
// side, so the words never meet and never cover a mark. No label stands in front of either line (the
// ball's path, the plan's path): as seen from the eye, a label that would is slid outward past the line.
// Until session 10 the labels stood in rows short of the start row (163 and 174 cm) and past the arrows
// (484 and 524 cm): the near rows are outside a 20 deg look, and the far rows stood on the lines.
// They bloom with their mark. A make has none.
/** Cap height of a label at the feet / at the arrows (cm): about 0.7 deg from the foul line both. */
export const LABEL_NEAR_CAP_CM = 3.2;
export const LABEL_FAR_CAP_CM = 6;
/** Where the labels stand, cm past the foul line: beside the bracket's legs, the start row, the ring. */
export const LABEL_WALK_DIST_CM = 206.5;
export const LABEL_START_DIST_CM = 221;
export const LABEL_AIM_DIST_CM = 450;
/** Clear space kept between a label's reserved width and the mark it stands beside (cm). */
export const LABEL_GAP_NEAR_CM = 1.5;
export const LABEL_GAP_FAR_CM = 3.5;
/** "walk": this far clear of the bracket's end (cm), and its half width as placed. */
export const LABEL_WALK_GAP_CM = 1.5;
export const LABEL_WALK_HALF_W_CM = 4.2;
/** Width reserved per character, in cap heights (measured in the preview: "walk" is 7.2 cm wide at 3.2 cm, 0.56 each). */
export const LABEL_CHAR_W = 0.6;
/** A label's centre is this many cap heights above the lane (its letters, descenders included, clear the floor). */
export const LABEL_CENTRE_UP = 0.8;
/** A label's top above the lane, in cap heights (centre + ascenders). */
export const LABEL_TOP_UP = 1.55;
/** Clear space kept between a label and a line it must not stand in front of (cm, each side of the line). */
export const LABEL_LINE_CLEAR_CM = 1.0;
/** How much nearer its own mark a label must come before it may stand on the other mark's side (cm). */
export const SAME_SIDE_COST_CM = 8;
/** The eye the labels are placed for when none is given: over the foul board, at the foul line. */
export const LABEL_EYE_H_CM = 150;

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
  /** half the width reserved for it (cm) */
  halfW: number;
}

/** A board as a label words it: "31", "29.5". */
export function labelBoard(board: number): string {
  const r = Math.round(board * 2) / 2;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

/** Half the width reserved for a label's text at a cap height (cm). */
export function labelHalfW(text: string, capCm: number): number {
  return (text.length * LABEL_CHAR_W * capCm) / 2;
}

interface Span { lo: number; hi: number }

/**
 * Where each line appears, across the lane, on the upright plane of a label standing `dist` cm past the
 * foul line with its top `topCm` above the lane, as seen from `eye`: the stretch of the line the label
 * would hide runs from its foot to where the sight line over its top lands. Padded by half the line's
 * width and LABEL_LINE_CLEAR_CM.
 */
function lineSpans(r: RollResult, eye: V3, dist: number, topCm: number): Span[] {
  const out: Span[] = [];
  const range = dist + eye.z;
  const far = (range * eye.y) / (eye.y - topCm) - eye.z;
  const pad = (PATH_W_BOARDS * BOARD_W_CM) / 2 + LABEL_LINE_CLEAR_CM;
  for (const l of pathLines(r)) {
    if (l.endCm <= dist) continue;
    const seen = (d: number): number => eye.x + ((boardToX(ballBoardAt(l.laydown, l.target, d), r.hand) - eye.x) * range) / (d + eye.z);
    const a = seen(dist), b = seen(Math.min(far, l.endCm));
    out.push({ lo: Math.min(a, b) - pad, hi: Math.max(a, b) + pad });
  }
  return out;
}

/** Centre of a label of half width `hw` standing `gap` outside lo..hi on `side`, slid outward past any span it would cover. */
function beside(lo: number, hi: number, side: number, hw: number, gap: number, spans: Span[]): number {
  let x = side > 0 ? hi + gap + hw : lo - gap - hw;
  for (let k = 0; k < 4; k++) {
    let moved = false;
    for (const s of spans) {
      if (x + hw > s.lo && x - hw < s.hi) {
        x = side > 0 ? s.hi + hw : s.lo - hw;
        moved = true;
      }
    }
    if (!moved) break;
  }
  return x;
}

/** How far a label reaches past the lane's edge (cm; 0 = on the lane). */
function overhang(x: number, hw: number): number {
  return Math.max(Math.abs(x) + hw - HALF_W_CM, 0);
}

/**
 * The two labels of one row (the bowler's mark at xa, half width ha; the plan's at xb, hb). Tried, in
 * this order of liking: one label each side of the pair, each on its own mark's side (either way round
 * when the two marks share a board); both on one side, the label of the mark on that side nearer. A
 * label that would stand in front of a line is slid outward past it. Of these, the way that keeps the
 * labels on the lane and nearest their own marks is taken.
 */
function placePair(xa: number, ha: number, xb: number, hb: number, wa: number, wb: number, gap: number, spans: Span[]): { a: number; b: number } {
  const lo = Math.min(xa - ha, xb - hb), hi = Math.max(xa + ha, xb + hb);
  const apartMarks = Math.abs(xa - xb) > 0.25 * BOARD_W_CM;
  const own = (x: number, w: number, xm: number, hm: number): number => Math.max(x - w - (xm + hm), xm - hm - (x + w));
  let best: { a: number; b: number } | null = null;
  let bestCost = Infinity;
  const take = (a: number, b: number, extra: number): void => {
    const cost = 10 * (overhang(a, wa) + overhang(b, wb)) + own(a, wa, xa, ha) + own(b, wb, xb, hb) + extra;
    if (cost < bestCost - 1e-9) {
      bestCost = cost;
      best = { a: a, b: b };
    }
  };
  for (const sa of [1, -1]) {
    // one each side
    if (!apartMarks || sa === (xa > xb ? 1 : -1)) take(beside(lo, hi, sa, wa, gap, spans), beside(lo, hi, -sa, wb, gap, spans), 0);
    // both on side sa: the inner label is the one whose mark is on that side (the bowler's own when they share a board)
    const aInner = !apartMarks || (sa > 0 ? xa > xb : xa < xb);
    const wi = aInner ? wa : wb, wo = aInner ? wb : wa;
    const xi = beside(lo, hi, sa, wi, gap, spans);
    const xo = beside(Math.min(lo, xi - wi), Math.max(hi, xi + wi), sa, wo, gap, spans);
    // (when the marks stand apart, the outer label ends up on the wrong side of the other mark: taken only if the
    // right side would put it more than SAME_SIDE_COST_CM further from its own mark)
    take(aInner ? xi : xo, aInner ? xo : xi, apartMarks ? SAME_SIDE_COST_CM : 0.5);
  }
  return best as unknown as { a: number; b: number };
}

/** The labels for a miss; [] for a make. `eye` (lane-local) is the eye the reveal is placed for. */
export function markLabels(r: RollResult, eye?: V3): MarkLabel[] {
  if (r.label === "MADE") return [];
  const hand: Hand = r.hand;
  const e: V3 = eye && isFinite(eye.x) && eye.y > 20 ? eye : { x: boardToX(r.foul, hand), y: LABEL_EYE_H_CM, z: 0 };
  const lab = (name: string, mark: string, part: Part, text: string, x: number, dist: number, cap: number, hw: number): MarkLabel => ({
    name: name, mark: mark, part: part, text: text, x: x, y: cap * LABEL_CENTRE_UP, z: -dist, capCm: cap, halfW: hw,
  });
  // "walk": outside the bracket's foul-line end, on the side the walk went; the other end if that would
  // leave the lane or stand in front of a line; slid outward past the line if both ends would
  const xa = boardToX(r.start, hand), xb = boardToX(r.foul, hand);
  const minimal = Math.abs(r.foul - r.start) < MIN_BRACKET_DRIFT;
  const blo = (minimal ? xb - BOARD_W_CM / 2 : Math.min(xa, xb)) - BRACKET_LEG_W_CM / 2, bhi = (minimal ? xb + BOARD_W_CM / 2 : Math.max(xa, xb)) + BRACKET_LEG_W_CM / 2;
  const went = minimal ? (xb > 0 ? -1 : 1) : (xb >= xa ? 1 : -1);
  const wSpans = lineSpans(r, e, LABEL_WALK_DIST_CM, LABEL_NEAR_CAP_CM * LABEL_TOP_UP);
  const hwW = LABEL_WALK_HALF_W_CM;
  let walkX = NaN, walkCost = Infinity;
  for (const side of [went, -went]) {
    const x = beside(blo, bhi, side, hwW, LABEL_WALK_GAP_CM, wSpans);
    const cost = 10 * overhang(x, hwW) + Math.abs(x - (side > 0 ? bhi + LABEL_WALK_GAP_CM + hwW : blo - LABEL_WALK_GAP_CM - hwW)) + (side === went ? 0 : 0.5);
    if (cost < walkCost - 1e-9) {
      walkCost = cost;
      walkX = x;
    }
  }
  // the start row: "you" (strip) and "plan N" (tick)
  const planN = "plan " + labelBoard(r.planStart), planT = "plan " + labelBoard(r.planTarget);
  const xs = boardToX(r.start, hand), xp = boardToX(r.planStart, hand);
  const near = placePair(xs, (STRIP_W_BOARDS * BOARD_W_CM) / 2, xp, (TICK_W_BOARDS * BOARD_W_CM) / 2,
    labelHalfW("you", LABEL_NEAR_CAP_CM), labelHalfW(planN, LABEL_NEAR_CAP_CM), LABEL_GAP_NEAR_CM,
    lineSpans(r, e, LABEL_START_DIST_CM, LABEL_NEAR_CAP_CM * LABEL_TOP_UP));
  // the arrows: "you" (dot) and "plan N" (ring)
  const xd = boardToX(r.aim, hand), xr = boardToX(r.planTarget, hand);
  const far = placePair(xd, (DOT_W_BOARDS * BOARD_W_CM) / 2, xr, (RING_W_BOARDS * BOARD_W_CM) / 2,
    labelHalfW("you", LABEL_FAR_CAP_CM), labelHalfW(planT, LABEL_FAR_CAP_CM), LABEL_GAP_FAR_CM,
    lineSpans(r, e, LABEL_AIM_DIST_CM, LABEL_FAR_CAP_CM * LABEL_TOP_UP));
  return [
    lab("Start Strip Label", "Start Strip", "start", "you", near.a, LABEL_START_DIST_CM, LABEL_NEAR_CAP_CM, labelHalfW("you", LABEL_NEAR_CAP_CM)),
    lab("Plan Tick Label", "Plan Tick", "start", planN, near.b, LABEL_START_DIST_CM, LABEL_NEAR_CAP_CM, labelHalfW(planN, LABEL_NEAR_CAP_CM)),
    lab("Walk Bracket Label", "Walk Bracket", "walk", "walk", walkX, LABEL_WALK_DIST_CM, LABEL_NEAR_CAP_CM, hwW),
    lab("Aim Dot Label", "Aim Dot", "aim", "you", far.a, LABEL_AIM_DIST_CM, LABEL_FAR_CAP_CM, labelHalfW("you", LABEL_FAR_CAP_CM)),
    lab("Target Ring Label", "Target Ring", "aim", planT, far.b, LABEL_AIM_DIST_CM, LABEL_FAR_CAP_CM, labelHalfW(planT, LABEL_FAR_CAP_CM)),
  ];
}

// ---- the two lines (session 10; judge round 2, fix 11: "nothing joins the 3-board error at the feet to the miss at the pin")
// After a miss, on the lane, from the foul line to the back of the pin deck:
//   the ball's path  AMBER  Path(laydown, aim): the straight line the roll and the rule already use
//                           (laydown = foul board - ball offset, through the locked aim at the arrows)
//   the plan's path  GREEN  Path(stand - ball offset, target): the same model fed the plan's numbers,
//                           i.e. the line the next-ball sentence asks for
// No new physics: both are SpareGeometry's Path, the ball's centre line, one board wide. A line ends
// where the roll ends (the back of the deck) or where the ball's centre leaves the lane's width.
// The colours are fixed by what the line IS (what happened / the plan), not by a part's error.
// Each line is three pieces: bright from the foul line to the far edge of the start row, FAINT from
// there to the near edge of the target ring (the stretch of lane the sentence, the rack and the buttons
// stand in front of: at full brightness the lines ran straight through the words), bright again from
// the arrows to the deck. A make draws none.
export const PATH_W_BOARDS = 1;
/** Each line draws itself, foul line to deck, in this long: the ball's path first, then the plan's. */
export const PATH_DRAW_S = GLOW_AT_S / 2; // 0.45: both lines are whole when the sentence comes
export const PATH_FAINT_FROM_CM = STRIP_DIST_CM + Math.max(STRIP_LEN_CM, TICK_LEN_CM) / 2; // 231
export const PATH_FAINT_TO_CM = ARROWS_DIST_CM - (RING_W_BOARDS * BOARD_W_CM * DOT_STRETCH) / 2; // 437.5
/** The faint stretch: the lane's wood (LaneBuilder's maple) plus this much of the way to the line's colour. */
export const PATH_FAINT_MIX = 0.35;
export const PATH_WOOD_RGBA = [0.46, 0.33, 0.2, 1];

export type PathWho = "ball" | "plan";

export interface PathLine {
  who: PathWho;
  /** the straight line: the board at the foul line and the board at the arrows (the bowler's numbering) */
  laydown: number;
  target: number;
  /** where it ends, cm past the foul line */
  endCm: number;
}

export interface PathPiece {
  name: string;
  who: PathWho;
  piece: string;
  /** lane-local x and cm past the foul line of its two ends */
  x0: number;
  d0: number;
  x1: number;
  d1: number;
  faint: boolean;
  rgba: number[];
  /** the whole line's length along the lane (cm), for the draw-in */
  endCm: number;
}

/** The two straight lines of a miss; [] for a make. */
export function pathLines(r: RollResult): PathLine[] {
  if (r.label === "MADE") return [];
  const planLaydown = r.planStart + r.expectedDrift - r.offset;
  const end = (laydown: number, target: number): number => Math.min(ROLL_END_DIST_CM, gutterDistance(laydown, target).dist);
  return [
    { who: "ball", laydown: r.laydown, target: r.aim, endCm: end(r.laydown, r.aim) },
    { who: "plan", laydown: planLaydown, target: r.planTarget, endCm: end(planLaydown, r.planTarget) },
  ];
}

export function faintColour(rgba: number[]): number[] {
  return [0, 1, 2].map((i) => PATH_WOOD_RGBA[i] + (rgba[i] - PATH_WOOD_RGBA[i]) * PATH_FAINT_MIX).concat([1]);
}

/** The pieces to draw for a miss (plan first: it is drawn under the ball's path); [] for a make. */
export function ghostPaths(r: RollResult): PathPiece[] {
  const out: PathPiece[] = [];
  const names = ["Near", "Mid", "Far"];
  for (const l of pathLines(r).slice().reverse()) {
    const cuts = [0, PATH_FAINT_FROM_CM, PATH_FAINT_TO_CM, l.endCm];
    const base = l.who === "ball" ? AMBER_RGBA : GREEN_RGBA;
    for (let k = 0; k < 3; k++) {
      const d0 = Math.min(cuts[k], l.endCm), d1 = Math.min(cuts[k + 1], l.endCm);
      if (!(d1 > d0 + 1e-6)) continue;
      out.push({
        name: (l.who === "ball" ? "Ball Path " : "Plan Path ") + names[k], who: l.who, piece: names[k],
        x0: boardToX(ballBoardAt(l.laydown, l.target, d0), r.hand), d0: d0,
        x1: boardToX(ballBoardAt(l.laydown, l.target, d1), r.hand), d1: d1,
        faint: k === 1, rgba: k === 1 ? faintColour(base) : base, endCm: l.endCm,
      });
    }
  }
  return out;
}

/** 0..1: how much of a whole line is drawn `age` s after the reveal starts. */
export function pathGrow(who: PathWho, age: number): number {
  const t0 = who === "ball" ? 0 : PATH_DRAW_S;
  return Math.min(Math.max((age - t0) / PATH_DRAW_S, 0), 1);
}

/** 0..1: how much of one piece is drawn (the line grows from the foul line). */
export function pieceGrow(p: PathPiece, age: number): number {
  return Math.min(Math.max((pathGrow(p.who, age) * p.endCm - p.d0) / (p.d1 - p.d0), 0), 1);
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

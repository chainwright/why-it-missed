// The round card: what it says and where its cells go. Plain module, no Lens
// API; node tests it (tests/round_tally.test.mjs).
//
// The card stands in the sentence's place after the round's sixth reveal
// ("See round"). One column per round played: round 1 alone after round 1,
// round 1 beside round 2 after round 2. Rows, top to bottom:
//   (header)          Round 1   Round 2
//   Made              3 of 6    5 of 6
//   Misses by cause
//   Start             1         0
//   Aim               0         1
//   Walk              2         0
//   Two causes        0         0
//   No clear cause    0         0
// Plain counts from Flow/RoundTally.ts. No score, no rating, no praise.
// One button beside it: "Round 2" after round 1, "Start over" after round 2.
// Session 9: when any leave on show was planted or walked by a script, one
// line stands above the table: "Demo round: shots planted by script". A round
// a person walked carries no caption.

import { CAUSE_KEYS, RoundTally } from "../Flow/RoundTally";
import type { CauseKey, RoundCounts } from "../Flow/RoundTally";
import { BUTTONS_SIDE_GAP_CM, BUTTON_H_CM, BUTTON_W_CM, SENTENCE_AHEAD_CM, sentenceBand } from "./RevealLayout";
import type { V3 } from "../Lane/LaneLayout";

export const CARD_CAP_CM = 2.4; // cap height of every cell
export const CARD_ROW_CM = 3.3; // row pitch (top to top)
export const CARD_LABEL_W_CM = 21; // the label column
export const CARD_COL_W_CM = 11; // one round's column
export const CARD_COL_GAP_CM = 2;

/** The caption of a scripted round. Fixed copy, in code on purpose. */
export const CARD_CAPTION_DEMO = "Demo round: shots planted by script";
/** The caption's cap height and how far its line's top sits above the table's top (cm, in the card's plane). */
export const CARD_CAPTION_CAP_CM = 1.8;
export const CARD_CAPTION_RISE_CM = 3.0;

export type CardRowKey = "header" | "sub" | CauseKey;

export interface CardRowDef {
  key: CardRowKey;
  label: string;
}

/** Fixed copy, in code on purpose. */
export const CARD_ROWS: CardRowDef[] = [
  { key: "header", label: "" },
  { key: "made", label: "Made" },
  { key: "sub", label: "Misses by cause" },
  { key: "start", label: "Start" },
  { key: "aim", label: "Aim" },
  { key: "walk", label: "Walk" },
  { key: "mixed", label: "Two causes" },
  { key: "unsure", label: "No clear cause" },
];

/** The rounds a card shows when it opens after round `round`: [1], then [1, 2]. */
export function cardRounds(round: number): number[] {
  const out: number[] = [];
  for (let r = 1; r <= round; r++) out.push(r);
  return out;
}

/** One cell: the header names the round, "Made" is "3 of 6", a cause is its count. */
export function cardCell(key: CardRowKey, round: number, c: RoundCounts): string {
  if (key === "header") return "Round " + round;
  if (key === "sub") return "";
  if (key === "made") return c.made + " of " + c.leaves;
  return String(c[key]);
}

export interface CardRow {
  key: CardRowKey;
  label: string;
  /** one cell per round shown */
  cells: string[];
}

export interface CardTable {
  rounds: number[];
  rows: CardRow[];
  /** "" for rounds a person walked; CARD_CAPTION_DEMO when any leave on show was scripted */
  caption: string;
}

export function cardTable(tally: RoundTally, rounds: number[]): CardTable {
  const counts = rounds.map((r) => tally.counts(r));
  return {
    rounds: rounds.slice(),
    rows: CARD_ROWS.map((d) => ({ key: d.key, label: d.label, cells: rounds.map((r, i) => cardCell(d.key, r, counts[i])) })),
    caption: tally.anyScripted(rounds) ? CARD_CAPTION_DEMO : "",
  };
}

/** The cause rows' keys, in card order (for tests). */
export const CARD_CAUSE_KEYS: CauseKey[] = CAUSE_KEYS.slice();

/** Width of the table (labels + columns), cm. */
export function cardTableWidth(nCols: number): number {
  return CARD_LABEL_W_CM + nCols * (CARD_COL_GAP_CM + CARD_COL_W_CM);
}

/** Height of the table, cm (top of the first row to the bottom of the last, descenders included: 1.4 x cap). */
export function cardHeight(): number {
  return (CARD_ROWS.length - 1) * CARD_ROW_CM + CARD_CAP_CM * 1.4;
}

export interface CardPose {
  /** top-centre of the whole row (table + button), lane-local; the card's plane faces the eye */
  top: V3;
  /** unit right vector of the card's plane, lane-local */
  right: V3;
  yawDeg: number;
  /** card-local x (cm, + = right) of the label column's left edge and of each round column's left edge */
  labelX: number;
  colX: number[];
  /** card-local centre of the one button (x right, y down from the top is negative) */
  buttonX: number;
  buttonY: number;
  totalW: number;
}

const R2D = 180 / Math.PI;

/**
 * Place the card for an eye at p heading yaw: SENTENCE_AHEAD_CM ahead, its
 * top where the sentence's top was (the top of the band under the arrows),
 * table and button together centred on the heading.
 */
export function placeCard(p: V3, yawDeg: number, nCols: number): CardPose {
  const band = sentenceBand(p);
  const yr = yawDeg / R2D;
  const fwd = { x: Math.sin(yr), z: -Math.cos(yr) };
  const right = { x: Math.cos(yr), y: 0, z: Math.sin(yr) };
  const tableW = cardTableWidth(nCols);
  const totalW = tableW + BUTTONS_SIDE_GAP_CM + BUTTON_W_CM;
  const x0 = -totalW / 2;
  const colX: number[] = [];
  for (let i = 0; i < nCols; i++) colX.push(x0 + CARD_LABEL_W_CM + CARD_COL_GAP_CM + i * (CARD_COL_W_CM + CARD_COL_GAP_CM));
  return {
    top: { x: p.x + fwd.x * SENTENCE_AHEAD_CM, y: p.y - Math.tan(band.top / R2D) * SENTENCE_AHEAD_CM, z: p.z + fwd.z * SENTENCE_AHEAD_CM },
    right: right, yawDeg: yawDeg, labelX: x0, colX: colX,
    buttonX: totalW / 2 - BUTTON_W_CM / 2, buttonY: -BUTTON_H_CM / 2, totalW: totalW,
  };
}

// The leaves the Lens offers, the two fixed rounds, the leave rack's dots,
// and the plant API (set up a leave or a reference case by number). Plain
// module, no Lens API; node tests it (tests/spare_round.test.mjs).
//
// Leaves are held two ways:
//   rhLeave    the right-hander's equivalent: what the system and the rule use
//              (recommend, diagnose). Board numbers are the bowler's own.
//   leave      the pins actually standing, as the bowler sees them. For a
//              left-hander it is the mirror of rhLeave (10 <-> 7, 6 <-> 4,
//              3 <-> 2, 9 <-> 8); the board numbers stay the same, counted
//              from the left gutter.

import { mirror_leave, PIN_LAT, PIN_ROW } from "./SpareGeometry";
import type { Leave } from "./SpareGeometry";
import { DEFAULT_OFFSET, recommend } from "./SpareSystem";
import { CASES } from "./SpareCasesData";
import type { CaseRow } from "./SpareCasesData";

export type Hand = "R" | "L";

/** The 16 offered leaves (right-hander's numbering), the reference's CORE list, same order. */
export const OFFERED: Leave[] = [[1], [2], [3], [4], [5], [6], [7], [8], [9], [10],
  [2, 8], [3, 9], [3, 6], [2, 4], [6, 10], [4, 7]];

// Two fixed rounds of six (right-hander's numbering; a left-hander gets the
// mirrors). Both rounds deal the SAME six leaves in the same order.
// - The six: the round opens on the 10 pin (the brief's moment) and pairs each
//   corner with its mirror so both sides of the lane come up: 10 and 7 (the
//   two tightest singles: planned-line margin 3.6 / 3.9 boards), 6 and 4 (the
//   next column in), and two easy doubles, 3-9 and 2-8 (margins 5.5 / 5.8).
//   So a round has two tight leaves, one per side, and four easier ones.
// - Why the same six twice (session 9, 26 Nov 2026): the first build dealt six
//   OTHER leaves in round 2 (3, 2, 9, 8, 6-10, 4-7). Judge round 2 pointed out
//   that the round card then compares two different sets of leaves, so
//   "3 of 6 -> 5 of 6" says nothing about the bowler. With the same six, round
//   2's column answers "the same leaves again: what changed?".
// - Not in the rounds: 1 and 5 (the same line as each other, the easiest:
//   stand 26, target 20), 3, 2, 9, 8, and the doubles 3-6, 2-4, 6-10, 4-7.
//   They stay offered leaves (OFFERED, the plant API) and are in the case set.
// Margins are from CHECKER_TABLE.md (offset 6).
export const ROUND_1: Leave[] = [[10], [7], [6], [4], [3, 9], [2, 8]];
export const ROUND_2: Leave[] = ROUND_1.map((l) => l.slice());
export const ROUNDS: Leave[][] = [ROUND_1, ROUND_2];

/** The pins standing for this hand (left-hander: the mirror). */
export function bowlerLeave(rhLeave: Leave, hand: Hand): Leave {
  return hand === "L" ? mirror_leave(rhLeave) : rhLeave.slice();
}

/** Right-hander's equivalent of the pins a bowler of `hand` sees. */
export function rhEquivalent(leave: Leave, hand: Hand): Leave {
  return hand === "L" ? mirror_leave(leave) : leave.slice();
}

/** The name shown to the bowler: "10 pin" for a single, "6-10" for a double. */
export function leaveName(leave: Leave): string {
  if (leave.length === 1) return leave[0] + " pin";
  return leave.join("-");
}

/** True if `rhLeave` is one of the 16 offered leaves. */
export function isOffered(rhLeave: Leave): boolean {
  const key = rhLeave.join("-");
  for (const l of OFFERED) if (l.join("-") === key) return true;
  return false;
}

export interface RackDot {
  pin: number;
  /** 0 = head pin row (nearest the bowler) .. 3 = back row */
  row: number;
  /** across, in pin spacings, + = bowler's right: 7 is -1.5, 10 is +1.5 */
  across: number;
  lit: boolean;
}

/** Rack triangle order as a bowler sees it: back row first, left to right. */
export const RACK_ORDER = [7, 8, 9, 10, 4, 5, 6, 2, 3, 1];

/** The ten rack dots for the pins actually standing (`leave` as the bowler sees it). */
export function rackDots(leave: Leave): RackDot[] {
  return RACK_ORDER.map((p) => ({
    pin: p,
    row: PIN_ROW[p],
    across: -PIN_LAT[p] / 12,
    lit: leave.indexOf(p) >= 0,
  }));
}

export interface Plant {
  hand: Hand;
  /** pins standing, as the bowler sees them */
  leave: Leave;
  /** right-hander's equivalent, what the rule uses */
  rhLeave: Leave;
  start: number;
  aim: number;
  foul: number;
  /** the case's expected label (for plantLeave: the plan, "MADE") */
  expected: string;
  expectedDrift: number;
  reportedMade: boolean | null;
}

/**
 * The textbook shot for a leave: aim at the target and reach the foul line on
 * the stand board for this ball offset. With a declared walk (boards, the
 * bowler's numbering) the start is the stand minus the walk, so the declared
 * walk ends on the stand board. Defaults: offset 6, walk 0 (start = stand).
 */
export function plantLeave(leave: Leave, hand: Hand, offset: number = DEFAULT_OFFSET, declaredWalk: number = 0): Plant {
  const rh = rhEquivalent(leave, hand);
  const rec = recommend(rh, offset);
  return {
    hand: hand, leave: leave.slice(), rhLeave: rh,
    start: rec.stand - declaredWalk, aim: rec.target, foul: rec.stand,
    expected: "MADE", expectedDrift: declaredWalk, reportedMade: null,
  };
}

function parseLeave(s: string): Leave {
  return s.split("-").map((x) => parseInt(x, 10));
}

/** The reference case `caseId` (e.g. "C219") as a plant; null if there is no such case. */
export function plantCase(caseId: string): Plant | null {
  let row: CaseRow | null = null;
  for (const r of CASES) {
    if (r[0] === caseId) {
      row = r;
      break;
    }
  }
  if (row === null) return null;
  return {
    hand: row[1] === "L" ? "L" : "R",
    leave: parseLeave(row[2]),
    rhLeave: parseLeave(row[3]),
    start: row[4],
    aim: row[5],
    foul: row[6],
    expected: row[7],
    expectedDrift: row[9],
    reportedMade: row[10],
  };
}

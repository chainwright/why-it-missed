// The round tally: what each leave of a round came to. Plain module, no Lens
// API; node tests it (tests/round_tally.test.mjs).
//
// A round is ROUND_LEN (6) leaves. Each leave counts ONCE, with the result of
// its FIRST roll: "Again" re-throws the same leave for practice and changes
// nothing here (a count that a retry could improve would not say how often
// the first ball misses). The rule's label decides the bucket, nothing else:
//   MADE -> made      START -> start     AIM -> aim       DRIFT -> walk
//   MIXED:a+b -> mixed (two causes, counted once)          UNSURE -> unsure
// So for every round: made + start + aim + walk + mixed + unsure = leaves.
// Plain counts. No score, no rating.
//
// Session 9: each counted leave also keeps whether its shot was SCRIPTED (a
// reference case planted by id, or the head moved by a script and not by a
// person). The round card says so in a caption when any leave it shows was
// (judge round 2: a planted "3 of 6 -> 5 of 6" read as a learner's gain).

export const ROUND_LEN = 6;

export type CauseKey = "made" | "start" | "aim" | "walk" | "mixed" | "unsure";
export const CAUSE_KEYS: CauseKey[] = ["made", "start", "aim", "walk", "mixed", "unsure"];

/** The bucket for a rule label; null for a label the rule does not produce. */
export function causeKey(label: string): CauseKey | null {
  if (label === "MADE") return "made";
  if (label === "START") return "start";
  if (label === "AIM") return "aim";
  if (label === "DRIFT") return "walk";
  if (label === "UNSURE") return "unsure";
  if (label.indexOf("MIXED:") === 0) return "mixed";
  return null;
}

export interface RoundCounts {
  /** leaves counted so far in the round (0..ROUND_LEN) */
  leaves: number;
  made: number;
  /** leaves - made */
  missed: number;
  start: number;
  aim: number;
  walk: number;
  mixed: number;
  unsure: number;
}

export class RoundTally {
  /** labels[round - 1][index]: the first roll's label for that leave, null until it is rolled */
  readonly labels: (string | null)[][] = [];
  /** scripted[round - 1][index]: was that leave's counted roll planted or walked by a script? */
  readonly scripted: boolean[][] = [];
  readonly len: number;

  constructor(rounds: number = 2, len: number = ROUND_LEN) {
    this.len = len;
    for (let r = 0; r < rounds; r++) {
      const row: (string | null)[] = [];
      const srow: boolean[] = [];
      for (let i = 0; i < len; i++) {
        row.push(null);
        srow.push(false);
      }
      this.labels.push(row);
      this.scripted.push(srow);
    }
  }

  /** Has leave `index` (0-based) of round `round` (1-based) been counted? */
  has(round: number, index: number): boolean {
    const row = this.labels[round - 1];
    return row !== undefined && index >= 0 && index < this.len && row[index] !== null;
  }

  /**
   * Count the result of a roll. True if it was counted; false if that leave
   * already has a result (an "Again" roll), the position is outside the
   * rounds (a planted leave), or the label is not one the rule produces.
   * `scripted`: the shot was planted or walked by a script (kept with the leave).
   */
  record(round: number, index: number, label: string, scripted: boolean = false): boolean {
    const row = this.labels[round - 1];
    if (row === undefined || !(index >= 0 && index < this.len) || Math.floor(index) !== index) return false;
    if (row[index] !== null || causeKey(label) === null) return false;
    row[index] = label;
    this.scripted[round - 1][index] = scripted;
    return true;
  }

  /** Was any counted leave of these rounds (1-based) scripted? */
  anyScripted(rounds: number[]): boolean {
    for (const r of rounds) {
      const row = this.scripted[r - 1];
      if (row === undefined) continue;
      for (let i = 0; i < row.length; i++) if (row[i] && this.labels[r - 1][i] !== null) return true;
    }
    return false;
  }

  counts(round: number): RoundCounts {
    const c: RoundCounts = { leaves: 0, made: 0, missed: 0, start: 0, aim: 0, walk: 0, mixed: 0, unsure: 0 };
    const row = this.labels[round - 1];
    if (row === undefined) return c;
    for (const l of row) {
      if (l === null) continue;
      const k = causeKey(l);
      if (k === null) continue;
      c.leaves += 1;
      c[k] += 1;
    }
    c.missed = c.leaves - c.made;
    return c;
  }

  /** Every leave of the round has a result. */
  complete(round: number): boolean {
    return this.counts(round).leaves === this.len;
  }

  reset(): void {
    for (const row of this.labels) for (let i = 0; i < row.length; i++) row[i] = null;
    for (const row of this.scripted) for (let i = 0; i < row.length; i++) row[i] = false;
  }
}

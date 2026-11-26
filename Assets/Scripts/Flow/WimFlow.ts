// The Lens's flow: CHOOSING (a leave is up, nothing locked) -> LOCKED (start
// and aim held by the dwell lock) -> ROLLING -> REVEAL -> (after the round's
// sixth leave) ROUND_CARD. Plain module, no
// Lens API; node tests it (tests/wim_flow.test.mjs). WhyItMissedMain feeds it
// the per-frame lane state (Lane/LaneState.ts) and draws what it says.
//
// Uses, unchanged: Spare/SpareRound.ts (leaves, rounds, plant API) and
// Spare/DwellLock.ts (the 1.0 s rule). Hooks left for later sessions:
// nextLeave() (the "Next leave" button), again() (the "Again" button) and
// planted (the plant the demo autopilot and the reveal will read).
//
// Rounds (session 7): a round is six leaves (SpareRound ROUND_1, then
// ROUND_2). Each leave's FIRST roll is counted in `tally` (Flow/RoundTally.ts)
// when its reveal starts; an "Again" roll is practice and is not counted. On
// the sixth leave's reveal the "next" button reads "See round" and opens the
// round card (ROUND_CARD); from the card it reads "Round 2" after round 1 and
// "Start over" after round 2 (which clears the counts). Session 9: round 2
// deals the same six leaves as round 1, and each counted leave keeps whether
// its shot was scripted (the card's caption).
//
// Setup (session 8): the Lens opens on SETUP (WhyItMissedMain calls openSetup()
// at start): hand, ball offset and declared walk are set there, nothing locks,
// no readout shows; start() goes to CHOOSING on round 1's first leave. Any
// deal / plant also leaves SETUP (tests and the autopilot).
//
// Nothing here knows the system's boards: the plan (stand / target) is never
// put in the state, so nothing downstream can draw it before the roll.

import { DwellLock } from "../Spare/DwellLock";
import { ReleaseDetect } from "../Spare/ReleaseDetect";
import { REVEAL_DELAY_S, ROLL_S, computeRoll } from "../Spare/SpareRoll";
import type { RollResult } from "../Spare/SpareRoll";
import type { DwellPose } from "../Spare/DwellLock";
import { ROUNDS, bowlerLeave, leaveName, plantCase as roundPlantCase, plantLeave as roundPlantLeave, rhEquivalent } from "../Spare/SpareRound";
import type { Plant } from "../Spare/SpareRound";
import { RoundTally } from "./RoundTally";
import { HALF_W_CM } from "../Lane/LaneLayout";
import type { Hand } from "../Lane/LaneLayout";
import type { WimState } from "../Lane/LaneState";

export type Phase = "SETUP" | "CHOOSING" | "LOCKED" | "ROLLING" | "REVEAL" | "ROUND_CARD";

// Setup (session 8): what the bowler sets before round 1. Fixed in code on purpose.
/**
 * Ball offset: boards between the slide foot and the ball (the reference's default 6; published 5 to 7).
 * WHOLE boards on purpose: the system quotes stands in half boards (stand = round to 0.5 of best laydown +
 * offset), so a half-board offset moves the planned line by half a board on the leaves whose best laydown is
 * on a quarter board (3-6, 2-4, ...: tests/setup_layout.test.mjs saw 14 such cases with a 0.5 step). With whole
 * boards every offered leave keeps exactly the line the case set checked; only the stand board moves.
 */
export const OFFSET_MIN = 4;
export const OFFSET_MAX = 8;
export const OFFSET_STEP = 1;
/** Declared walk: whole boards the bowler knows they end left or right of their start. */
export const WALK_MAX = 5;
export const WALK_STEP = 1;

// Setup's three sentences, in a bowler's own words (session 9; judge round 2: "Ball offset" and "My walk"
// meant nothing to the league bowler and the coach who read the panel cold). Each is at most two lines.
/** "Right-handed" / "Left-handed". */
export function handText(hand: Hand): string {
  return hand === "R" ? "Right-handed" : "Left-handed";
}

/** The declared walk: "I usually walk straight", "I usually drift / 2 boards left" (the sentence's own side rule). */
export function walkText(declaredWalk: number, hand: Hand): string {
  if (declaredWalk === 0) return "I usually walk straight";
  let left = declaredWalk > 0;
  if (hand === "L") left = !left;
  const n = Math.abs(declaredWalk);
  return "I usually drift\n" + n + (n === 1 ? " board" : " boards") + (left ? " left" : " right");
}

/** The ball offset: "Ball lands 6 boards / right of my slide foot" (a left-hander's ball lands to the left). */
export function offsetText(offset: number, hand: Hand = "R"): string {
  const n = offset % 1 === 0 ? String(offset) : offset.toFixed(1);
  return "Ball lands " + n + " boards\n" + (hand === "R" ? "right" : "left") + " of my slide foot";
}

// The one "next" button's words, fixed in code on purpose.
export const NEXT_LEAVE_LABEL = "Next leave";
export const SEE_ROUND_LABEL = "See round";
export const ROUND_2_LABEL = "Round 2";
export const START_OVER_LABEL = "Start over";

export interface FlowState {
  phase: Phase;
  hand: Hand;
  /** pins standing, as the bowler sees them (left-hander: mirrored) */
  leave: number[];
  /** the right-hander's equivalent (what the rule uses) */
  rhLeave: number[];
  /** as shown on the rack: "10 pin", "6-10" */
  leaveName: string;
  /** 1 or 2 (0 when a leave or case was planted outside the rounds) */
  round: number;
  /** 0..5 within the round (-1 when planted outside the rounds) */
  leaveIndex: number;
  /** the case id when planted with plantCase, else null */
  plantedCase: string | null;
  /** measured at the lock (float boards, the hand's numbering); NaN until locked. Shown nowhere. */
  start: number;
  aim: number;
  /** Lens time of the lock, NaN until locked */
  lockTime: number;
  /** seconds the current dwell window has been still */
  stillFor: number;
  /** ticks requested since start (one per lock) */
  tickCount: number;
  /** the board-under-you readout: "" = hidden */
  readout: string;
  /** leaves dealt since the Lens started (1 = the first leave) */
  leavesDealt: number;
  /** float board under the slide foot at the release (NaN until released). Shown nowhere before the reveal. */
  foul: number;
  /** Lens time of the release / of the reveal's start; NaN until then */
  releaseTime: number;
  revealTime: number;
  /** releases since start (one per roll) */
  rollCount: number;
  /** did the roll on show count toward its round? (false: an "Again" roll, or a leave planted outside the rounds) */
  rollCounted: boolean;
}

/** Board to the nearest half board, as shown: "31", "29.5". */
export function formatBoard(board: number): string {
  const r = Math.round(board * 2) / 2;
  return r % 1 === 0 ? String(r) : r.toFixed(1);
}

/** Is the camera over the lane's width (lane-local x)? */
export function onLaneWidth(x: number): boolean {
  return isFinite(x) && Math.abs(x) <= HALF_W_CM;
}

/**
 * The readout text for a frame: the board under the slide foot while
 * CHOOSING, on the lane's width and behind the foul line; "" otherwise.
 * It shows where the bowler is, never where they should be.
 */
export function readoutText(phase: Phase, s: WimState): string {
  if (phase !== "CHOOSING") return "";
  if (!onLaneWidth(s.camLocal.x)) return "";
  if (!(s.distanceToFoulLine >= 0)) return "";
  if (!isFinite(s.boardUnderFoot)) return "";
  return formatBoard(s.boardUnderFoot);
}

export function poseOf(s: WimState): DwellPose {
  return {
    t: s.time, x: s.camLocal.x, z: s.distanceToFoulLine, headingDeg: s.yawDeg,
    onLaneWidth: onLaneWidth(s.camLocal.x), aimBoard: s.aimBoardAtArrows,
  };
}

export interface FlowStep {
  /** true on exactly the frame the lock happens: play the tick once */
  justLocked: boolean;
  /** true on exactly the release frame (the roll starts) */
  justReleased: boolean;
  /** true on exactly the frame the reveal starts */
  justRevealed: boolean;
  /** true when the leave changed this frame (show the new pins) */
  leaveChanged: boolean;
  /** true on exactly the first frame of ROUND_CARD (the reveal clears, the card shows) */
  cardOpened: boolean;
}

export class WimFlow {
  readonly state: FlowState;
  private lock: DwellLock;
  private release: ReleaseDetect;
  private leaveDirty = true;
  private cardDirty = false;
  /** the rounds' counts: each leave's first roll (Flow/RoundTally.ts) */
  readonly tally: RoundTally = new RoundTally(ROUNDS.length, ROUNDS[0].length);
  /** the roll's result, set at the release (null before). It holds the plan (for the reveal only). */
  roll: RollResult | null = null;
  /** ball offset (boards from the slide foot to the ball, on the ball side); set in Setup */
  offset = 6;
  /** the declared walk, in the bowler's own board numbering (foul - start the bowler expects); set in Setup */
  declaredWalk = 0;
  /** the plant the later autopilot / reveal reads (the plan for a dealt leave, the case for a planted case) */
  planted: Plant;
  /**
   * Session 9: is a script, not a person, moving the head this frame? WhyItMissedMain sets it every frame from
   * the camera's DeviceTracking component (off = scripted). A flow on its own (node tests) claims nothing: false.
   */
  scripted = false;
  /** was the shot on its way scripted at its lock or its release, or planted by case id? Kept with the round's count. */
  private shotScripted = false;

  constructor(hand: Hand = "R") {
    this.lock = new DwellLock(hand);
    this.release = new ReleaseDetect(hand);
    this.state = {
      phase: "CHOOSING", hand: hand, leave: [], rhLeave: [], leaveName: "", round: 1, leaveIndex: 0,
      plantedCase: null, start: NaN, aim: NaN, lockTime: NaN, stillFor: 0, tickCount: 0, readout: "", leavesDealt: 0,
      foul: NaN, releaseTime: NaN, revealTime: NaN, rollCount: 0, rollCounted: false,
    };
    this.planted = roundPlantLeave([10], hand, this.offset, this.declaredWalk);
    this.deal(1, 0);
  }

  /** Deal leave `index` (0..5) of round `round` (1 or 2) for the current hand; back to CHOOSING. */
  deal(round: number, index: number): void {
    const rh = ROUNDS[round - 1][index];
    this.setLeave(bowlerLeave(rh, this.state.hand), this.state.hand, round, index, null);
  }

  /** Open Setup: counts cleared, round 1's first leave dealt, nothing locks until start(). Settings are kept. */
  openSetup(): void {
    this.tally.reset();
    this.deal(1, 0);
    this.state.phase = "SETUP";
  }

  /** Setup's "Start": on to CHOOSING on the leave already dealt. No-op outside SETUP. */
  start(): void {
    if (this.state.phase !== "SETUP") return;
    this.unlock();
    this.leaveDirty = true;
  }

  /** Setup: the ball offset, clamped to OFFSET_MIN..OFFSET_MAX on OFFSET_STEP. Returns the value set. */
  setOffset(v: number): number {
    const r = Math.round(v / OFFSET_STEP) * OFFSET_STEP;
    this.offset = Math.min(Math.max(r, OFFSET_MIN), OFFSET_MAX);
    this.replant();
    return this.offset;
  }

  /**
   * Setup: the declared walk as the bowler says it: `boardsLeft` whole boards
   * to their LEFT (negative = right), clamped to +-WALK_MAX. Stored in the
   * bowler's own numbering (R: boards grow to the left; L: to the right).
   */
  setWalkLeft(boardsLeft: number): number {
    const r = Math.min(Math.max(Math.round(boardsLeft / WALK_STEP) * WALK_STEP, -WALK_MAX), WALK_MAX);
    this.declaredWalk = this.state.hand === "R" ? r : -r;
    if (this.declaredWalk === 0) this.declaredWalk = 0; // no -0
    this.replant();
    return r;
  }

  /** The declared walk as boards to the bowler's left (negative = right). */
  walkLeft(): number {
    const v = this.state.hand === "R" ? this.declaredWalk : -this.declaredWalk;
    return v === 0 ? 0 : v;
  }

  private replant(): void {
    if (this.state.plantedCase === null) this.planted = roundPlantLeave(this.state.leave, this.state.hand, this.offset, this.declaredWalk);
  }

  /** Is the leave on show the last of its round? */
  lastOfRound(): boolean {
    const r = this.state.round;
    return r >= 1 && r <= ROUNDS.length && this.state.leaveIndex === ROUNDS[r - 1].length - 1;
  }

  /** What the one "next" button says now. */
  nextLabel(): string {
    if (this.state.phase === "ROUND_CARD") return this.state.round >= ROUNDS.length ? START_OVER_LABEL : ROUND_2_LABEL;
    if (this.state.phase === "REVEAL" && this.lastOfRound()) return SEE_ROUND_LABEL;
    return NEXT_LEAVE_LABEL;
  }

  /**
   * The "next" button. On the reveal of a round's last leave: open the round
   * card. On the card: the first leave of round 2, or (after round 2) start
   * over. Otherwise the next leave of the round (walking past a round's end
   * without its card goes on to the next round; past round 2 it starts over).
   */
  nextLeave(): void {
    if (this.state.phase === "ROUND_CARD") {
      if (this.state.round >= ROUNDS.length) this.startOver();
      else this.deal(this.state.round + 1, 0);
      return;
    }
    if (this.state.phase === "REVEAL" && this.lastOfRound()) {
      this.state.phase = "ROUND_CARD";
      this.cardDirty = true;
      return;
    }
    let r = this.state.round < 1 ? 1 : this.state.round;
    let i = this.state.leaveIndex + 1;
    if (i >= ROUNDS[r - 1].length) {
      i = 0;
      if (r >= ROUNDS.length) {
        this.startOver();
        return;
      }
      r = r + 1;
    }
    this.deal(r, i);
  }

  /** Clear both rounds' counts and deal round 1, leave 1. */
  startOver(): void {
    this.tally.reset();
    this.deal(1, 0);
  }

  /** "Again": the same leave, unlocked, back to CHOOSING (the reveal clears). Not offered on the round card. */
  again(): void {
    if (this.state.phase === "ROUND_CARD") return;
    this.unlock();
    this.leaveDirty = true;
  }

  /**
   * Switch hands: same round position, the mirrored leave, unlocked. The
   * declared walk keeps its PHYSICAL side (2 boards left stays 2 boards left),
   * so its sign in the bowler's numbering flips. In SETUP it stays in SETUP.
   */
  setHand(hand: Hand): void {
    const rh = this.state.rhLeave.slice();
    const setup = this.state.phase === "SETUP";
    if (hand !== this.state.hand && this.declaredWalk !== 0) this.declaredWalk = -this.declaredWalk;
    this.state.hand = hand;
    this.newHand(hand);
    this.setLeave(bowlerLeave(rh, hand), hand, this.state.round, this.state.leaveIndex, null);
    if (setup) this.state.phase = "SETUP";
  }

  /** Plant a leave (pins as the bowler sees them) for a hand: tests and the later autopilot. */
  plantLeave(leave: number[], hand: Hand): Plant {
    if (hand !== this.state.hand) {
      this.state.hand = hand;
      this.newHand(hand);
    }
    this.setLeave(leave.slice(), hand, 0, -1, null);
    return this.planted;
  }

  /** Plant reference case `caseId` (hand, leave; start/aim/foul/expected are in `planted`). Null if unknown. */
  plantCase(caseId: string): Plant | null {
    const p = roundPlantCase(caseId);
    if (p === null) return null;
    if (p.hand !== this.state.hand) {
      this.state.hand = p.hand;
      this.newHand(p.hand);
    }
    this.setLeave(p.leave, p.hand, 0, -1, caseId);
    this.planted = p;
    return p;
  }

  /**
   * Plant reference case `caseId` on the leave ALREADY DEALT in the round
   * (same hand, same pins), keeping the round position, so its roll counts in
   * the round: the demo autopilot and LEAF c5. Null (nothing changes) if there
   * is no such case or it is for another hand or leave.
   */
  plantRoundCase(caseId: string): Plant | null {
    const p = roundPlantCase(caseId);
    if (p === null || this.state.round < 1 || p.hand !== this.state.hand) return null;
    if (p.leave.slice().sort((a, b) => a - b).join("-") !== this.state.leave.join("-")) return null;
    this.unlock();
    this.state.plantedCase = caseId;
    this.planted = p;
    this.leaveDirty = true;
    return p;
  }

  /** Feed one frame of lane state. Call once per frame, after updateState. */
  update(s: WimState): FlowStep {
    const leaveChanged = this.leaveDirty;
    this.leaveDirty = false;
    const cardOpened = this.cardDirty;
    this.cardDirty = false;
    let justLocked = false;
    let justReleased = false;
    let justRevealed = false;
    if (this.state.phase === "SETUP" || this.state.phase === "REVEAL" || this.state.phase === "ROUND_CARD") {
      // stays until Start / Again / the next button
    } else if (this.state.phase === "ROLLING") {
      if (s.time - this.state.releaseTime >= ROLL_S + REVEAL_DELAY_S - 1e-6) {
        this.state.phase = "REVEAL";
        this.state.revealTime = s.time;
        // the round's count: this leave's first roll only (false for an Again roll or a leave outside the rounds)
        this.state.rollCounted = this.roll !== null && this.tally.record(this.state.round, this.state.leaveIndex, this.roll.label,
          this.shotScripted || this.state.plantedCase !== null);
        justRevealed = true;
      }
    } else if (this.state.phase === "LOCKED") {
      const r = this.release.update(poseOf(s));
      if (r.justReleased && r.foul !== undefined) {
        this.state.phase = "ROLLING";
        this.state.foul = r.foul;
        this.state.releaseTime = s.time;
        this.state.rollCount += 1;
        this.shotScripted = this.shotScripted || this.scripted;
        this.roll = computeRoll(this.state.hand, this.state.leave, this.state.start, this.state.aim, r.foul,
          { offset: this.offset, expectedDrift: this.declaredWalk });
        justReleased = true;
      }
    } else if (this.state.phase === "CHOOSING") {
      const r = this.lock.update(poseOf(s));
      this.state.stillFor = r.stillFor;
      if (r.justLocked) {
        this.state.phase = "LOCKED";
        this.state.start = r.start === undefined ? NaN : r.start;
        this.state.aim = r.aim === undefined ? NaN : r.aim;
        this.state.lockTime = s.time;
        this.state.tickCount += 1;
        this.shotScripted = this.scripted;
        justLocked = true;
      }
    }
    this.state.readout = readoutText(this.state.phase, s);
    return { justLocked: justLocked, justReleased: justReleased, justRevealed: justRevealed, leaveChanged: leaveChanged, cardOpened: cardOpened };
  }

  /** Seconds since the release (NaN before). */
  rollTime(now: number): number {
    return now - this.state.releaseTime;
  }

  /** Seconds since the reveal started (NaN before). */
  revealAge(now: number): number {
    return now - this.state.revealTime;
  }

  private newHand(hand: Hand): void {
    this.lock = new DwellLock(hand);
    this.release = new ReleaseDetect(hand);
  }

  private unlock(): void {
    this.lock.reset();
    this.release.reset();
    this.roll = null;
    this.shotScripted = false;
    this.cardDirty = false;
    this.state.rollCounted = false;
    this.state.foul = NaN;
    this.state.releaseTime = NaN;
    this.state.revealTime = NaN;
    this.state.phase = "CHOOSING";
    this.state.start = NaN;
    this.state.aim = NaN;
    this.state.lockTime = NaN;
    this.state.stillFor = 0;
  }

  private setLeave(leave: number[], hand: Hand, round: number, index: number, caseId: string | null): void {
    this.state.leave = leave.slice().sort((a, b) => a - b);
    this.state.rhLeave = rhEquivalent(leave, hand).sort((a, b) => a - b);
    this.state.leaveName = leaveName(this.state.leave);
    this.state.round = round;
    this.state.leaveIndex = index;
    this.state.plantedCase = caseId;
    this.state.leavesDealt += 1;
    if (caseId === null) this.planted = roundPlantLeave(this.state.leave, hand, this.offset, this.declaredWalk);
    this.leaveDirty = true;
    this.unlock();
  }
}

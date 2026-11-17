// The Lens's flow, first states only: CHOOSING (a leave is up, nothing
// locked) and LOCKED (start and aim held by the dwell lock). Plain module, no
// Lens API; node tests it (tests/wim_flow.test.mjs). WhyItMissedMain feeds it
// the per-frame lane state (Lane/LaneState.ts) and draws what it says.
//
// Uses, unchanged: Spare/SpareRound.ts (leaves, rounds, plant API) and
// Spare/DwellLock.ts (the 1.0 s rule). Hooks left for later sessions:
// nextLeave() (the "Next leave" button), again() (the "Again" button) and
// planted (the plant the demo autopilot and the reveal will read).
//
// Nothing here knows the system's boards: the plan (stand / target) is never
// put in the state, so nothing downstream can draw it before the roll.

import { DwellLock } from "../Spare/DwellLock";
import type { DwellPose } from "../Spare/DwellLock";
import { ROUNDS, bowlerLeave, leaveName, plantCase as roundPlantCase, plantLeave as roundPlantLeave, rhEquivalent } from "../Spare/SpareRound";
import type { Plant } from "../Spare/SpareRound";
import { HALF_W_CM } from "../Lane/LaneLayout";
import type { Hand } from "../Lane/LaneLayout";
import type { WimState } from "../Lane/LaneState";

export type Phase = "CHOOSING" | "LOCKED";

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
  /** true when the leave changed this frame (show the new pins) */
  leaveChanged: boolean;
}

export class WimFlow {
  readonly state: FlowState;
  private lock: DwellLock;
  private leaveDirty = true;
  /** the plant the later autopilot / reveal reads (the plan for a dealt leave, the case for a planted case) */
  planted: Plant;

  constructor(hand: Hand = "R") {
    this.lock = new DwellLock(hand);
    this.state = {
      phase: "CHOOSING", hand: hand, leave: [], rhLeave: [], leaveName: "", round: 1, leaveIndex: 0,
      plantedCase: null, start: NaN, aim: NaN, lockTime: NaN, stillFor: 0, tickCount: 0, readout: "", leavesDealt: 0,
    };
    this.planted = roundPlantLeave([10], hand);
    this.deal(1, 0);
  }

  /** Deal leave `index` (0..5) of round `round` (1 or 2) for the current hand; back to CHOOSING. */
  deal(round: number, index: number): void {
    const rh = ROUNDS[round - 1][index];
    this.setLeave(bowlerLeave(rh, this.state.hand), this.state.hand, round, index, null);
  }

  /** Hook for "Next leave" (later session): the next leave of the round, then round 2. */
  nextLeave(): void {
    let r = this.state.round < 1 ? 1 : this.state.round;
    let i = this.state.leaveIndex + 1;
    if (i >= ROUNDS[r - 1].length) {
      i = 0;
      r = r >= ROUNDS.length ? 1 : r + 1;
    }
    this.deal(r, i);
  }

  /** Hook for "Again" (later session): the same leave, unlocked. */
  again(): void {
    this.unlock();
  }

  /** Switch hands: same round position, the mirrored leave, unlocked. */
  setHand(hand: Hand): void {
    const rh = this.state.rhLeave.slice();
    this.state.hand = hand;
    this.lock = new DwellLock(hand);
    this.setLeave(bowlerLeave(rh, hand), hand, this.state.round, this.state.leaveIndex, null);
  }

  /** Plant a leave (pins as the bowler sees them) for a hand: tests and the later autopilot. */
  plantLeave(leave: number[], hand: Hand): Plant {
    if (hand !== this.state.hand) {
      this.state.hand = hand;
      this.lock = new DwellLock(hand);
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
      this.lock = new DwellLock(p.hand);
    }
    this.setLeave(p.leave, p.hand, 0, -1, caseId);
    this.planted = p;
    return p;
  }

  /** Feed one frame of lane state. Call once per frame, after updateState. */
  update(s: WimState): FlowStep {
    const leaveChanged = this.leaveDirty;
    this.leaveDirty = false;
    let justLocked = false;
    if (this.state.phase === "CHOOSING") {
      const r = this.lock.update(poseOf(s));
      this.state.stillFor = r.stillFor;
      if (r.justLocked) {
        this.state.phase = "LOCKED";
        this.state.start = r.start === undefined ? NaN : r.start;
        this.state.aim = r.aim === undefined ? NaN : r.aim;
        this.state.lockTime = s.time;
        this.state.tickCount += 1;
        justLocked = true;
      }
    }
    this.state.readout = readoutText(this.state.phase, s);
    return { justLocked: justLocked, leaveChanged: leaveChanged };
  }

  private unlock(): void {
    this.lock.reset();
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
    if (caseId === null) this.planted = roundPlantLeave(this.state.leave, hand);
    this.leaveDirty = true;
    this.unlock();
  }
}

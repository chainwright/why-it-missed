// The dwell lock: standing still for DWELL_S locks the start board and the
// aim board. A small state machine fed one pose per frame. Plain module, no
// Lens API; node tests it (tests/dwell_lock.test.mjs).
//
// Still = position within POS_BAND_CM and heading within HEADING_BAND_DEG of
// where the current window began. Moving outside either band restarts the
// window from the new pose. The whole window must lie in the lock zone (at
// least LOCK_MIN_BEHIND_FOUL_CM behind the foul line, on the lane's width,
// and a heading that crosses the arrows on the lane: aimBoard finite and
// inside 0.5..39.5); leaving the zone restarts the window too. After a lock
// it stays locked until reset().
//
// The bands are UNPROVEN on a device: the preview has no tracking jitter, so
// these numbers only say what the preview does. Real head tracking may need
// wider bands (see the brief's risk "Precision (feel unproven)").
// tests/dwell_lock.test.mjs text-replaces exact lines of this file; keep them unique.

import { xToBoard } from "../Lane/LaneLayout";
import type { Hand } from "../Lane/LaneLayout";

/** Seconds of stillness that lock start and aim. */
export const DWELL_S = 1.0;
/** Position band (cm, on the floor plane) around the window's first pose. Unproven on a device. */
export const POS_BAND_CM = 1.5;
/** Heading band (degrees of yaw) around the window's first pose. Unproven on a device. */
export const HEADING_BAND_DEG = 0.25;
/** The lock zone starts this far behind the foul line (cm). */
export const LOCK_MIN_BEHIND_FOUL_CM = 150;

/** Frame times are float sums; a window of DWELL_S minus this still counts as DWELL_S. */
export const TIME_EPS_S = 1e-6;

export interface DwellPose {
  /** Lens time, seconds (getTime) */
  t: number;
  /** lane-local x, cm (+ = bowler's right) */
  x: number;
  /** distance behind the foul line, cm (positive on the approach) */
  z: number;
  /** yaw, degrees */
  headingDeg: number;
  /** is the camera over the lane's width? */
  onLaneWidth: boolean;
  /** board where the heading crosses the arrows; NaN if it never does */
  aimBoard: number;
}

export interface DwellResult {
  locked: boolean;
  /** true on exactly the frame the lock happens */
  justLocked: boolean;
  /** float board under the camera at the lock frame (the hand's numbering) */
  start?: number;
  /** float aim board at the lock frame */
  aim?: number;
  /** seconds the current window has been still (frozen at the lock) */
  stillFor: number;
}

function headingDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

export function inLockZone(p: DwellPose): boolean {
  if (!p.onLaneWidth) return false;
  if (!(p.z >= LOCK_MIN_BEHIND_FOUL_CM)) return false;
  return isFinite(p.aimBoard) && p.aimBoard >= 0.5 && p.aimBoard <= 39.5;
}

export class DwellLock {
  hand: Hand;
  private hasWindow = false;
  private w0: DwellPose = { t: 0, x: 0, z: 0, headingDeg: 0, onLaneWidth: false, aimBoard: NaN };
  private locked = false;
  private lockStart = NaN;
  private lockAim = NaN;
  private lockStill = 0;

  constructor(hand: Hand = "R") {
    this.hand = hand;
  }

  /** Forget everything; the next pose starts a new window. */
  reset(): void {
    this.hasWindow = false;
    this.locked = false;
    this.lockStart = NaN;
    this.lockAim = NaN;
    this.lockStill = 0;
  }

  isLocked(): boolean {
    return this.locked;
  }

  update(p: DwellPose): DwellResult {
    if (this.locked) {
      return { locked: true, justLocked: false, start: this.lockStart, aim: this.lockAim, stillFor: this.lockStill };
    }
    if (!this.hasWindow) this.startWindow(p);
    const moved = Math.hypot(p.x - this.w0.x, p.z - this.w0.z) > POS_BAND_CM || headingDiff(p.headingDeg, this.w0.headingDeg) > HEADING_BAND_DEG;
    if (moved) this.startWindow(p);
    if (!inLockZone(p)) this.startWindow(p);
    const stillFor = p.t - this.w0.t;
    if (stillFor >= DWELL_S - TIME_EPS_S) {
      this.locked = true;
      this.lockStart = xToBoard(p.x, this.hand);
      this.lockAim = p.aimBoard;
      this.lockStill = stillFor;
      return { locked: true, justLocked: true, start: this.lockStart, aim: this.lockAim, stillFor: stillFor };
    }
    return { locked: false, justLocked: false, stillFor: stillFor };
  }

  private startWindow(p: DwellPose): void {
    this.hasWindow = true;
    this.w0 = { t: p.t, x: p.x, z: p.z, headingDeg: p.headingDeg, onLaneWidth: p.onLaneWidth, aimBoard: p.aimBoard };
  }
}

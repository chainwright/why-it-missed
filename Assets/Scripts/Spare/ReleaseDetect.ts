// The release: after the lock, stopping at the foul line rolls the ball.
// A small state machine fed one pose per frame (the same DwellPose as the
// dwell lock). Plain module, no Lens API; node tests it
// (tests/release_detect.test.mjs).
//
// Zone (chosen 17 Nov 2026, session 6): the head is at most
// RELEASE_ZONE_BEHIND_CM = 40 cm BEHIND the foul line and at most
// RELEASE_ZONE_PAST_CM = 10 cm PAST it (distanceToFoulLine in [-10, 40]),
// over the lane's width. Still = the dwell lock's own bands (POS_BAND_CM,
// HEADING_BAND_DEG, imported, not copied) around the window's first pose,
// for RELEASE_STILL_S = 0.5 s. Walking through the zone without stopping
// restarts the window every frame, so it releases nothing. The release
// happens once; foul = the board under the slide foot on the release frame
// (head-to-foot offset 0 in the preview). Heading is not required to aim
// anywhere: the aim was locked at the dwell.
// tests/release_detect.test.mjs text-replaces exact lines of this file; keep them unique.

import { HEADING_BAND_DEG, POS_BAND_CM, TIME_EPS_S } from "./DwellLock";
import type { DwellPose } from "./DwellLock";
import { xToBoard } from "../Lane/LaneLayout";
import type { Hand } from "../Lane/LaneLayout";

/** Seconds of stillness at the foul line that release the ball. */
export const RELEASE_STILL_S = 0.5;
/** The zone reaches this far behind the foul line (cm). */
export const RELEASE_ZONE_BEHIND_CM = 40;
/** ... and this far past it (cm). */
export const RELEASE_ZONE_PAST_CM = 10;

export interface ReleaseResult {
  released: boolean;
  /** true on exactly the release frame */
  justReleased: boolean;
  /** float board under the slide foot at the release frame (the hand's numbering) */
  foul?: number;
  /** seconds the current window has been still */
  stillFor: number;
}

function headingDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

export function inReleaseZone(p: DwellPose): boolean {
  if (!p.onLaneWidth) return false;
  return p.z <= RELEASE_ZONE_BEHIND_CM && p.z >= -RELEASE_ZONE_PAST_CM;
}

export class ReleaseDetect {
  hand: Hand;
  private hasWindow = false;
  private w0: DwellPose = { t: 0, x: 0, z: 0, headingDeg: 0, onLaneWidth: false, aimBoard: NaN };
  private released = false;
  private foul = NaN;
  private still = 0;

  constructor(hand: Hand = "R") {
    this.hand = hand;
  }

  reset(): void {
    this.hasWindow = false;
    this.released = false;
    this.foul = NaN;
    this.still = 0;
  }

  isReleased(): boolean {
    return this.released;
  }

  update(p: DwellPose): ReleaseResult {
    if (this.released) return { released: true, justReleased: false, foul: this.foul, stillFor: this.still };
    if (!this.hasWindow) this.startWindow(p);
    const moved = Math.hypot(p.x - this.w0.x, p.z - this.w0.z) > POS_BAND_CM || headingDiff(p.headingDeg, this.w0.headingDeg) > HEADING_BAND_DEG;
    if (moved) this.startWindow(p);
    if (!inReleaseZone(p)) this.startWindow(p);
    const stillFor = p.t - this.w0.t;
    if (inReleaseZone(p) && stillFor >= RELEASE_STILL_S - TIME_EPS_S) {
      this.released = true;
      this.foul = xToBoard(p.x, this.hand);
      this.still = stillFor;
      return { released: true, justReleased: true, foul: this.foul, stillFor: stillFor };
    }
    return { released: false, justReleased: false, stillFor: stillFor };
  }

  private startWindow(p: DwellPose): void {
    this.hasWindow = true;
    this.w0 = { t: p.t, x: p.x, z: p.z, headingDeg: p.headingDeg, onLaneWidth: p.onLaneWidth, aimBoard: p.aimBoard };
  }
}

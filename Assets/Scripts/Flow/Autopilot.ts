// The demo/test autopilot's plan: drive the head through a planted case.
// start pose (the case's start board, START_Z_CM behind the foul line, the
// heading that crosses the arrows at the case's aim board, pitch -28) ->
// hold HOLD_S -> walk WALK_S to the case's foul board at the foul line ->
// stop. Plain module, no Lens API; the LEAF driver (Assets/Tests/Leaf) sets
// the camera from poseAt(). Nothing here is drawn.

import { ARROWS_DIST_CM, boardToX } from "../Lane/LaneLayout";
import type { Hand } from "../Lane/LaneLayout";

export const START_Z_CM = 430;
export const HOLD_S = 1.2;
export const WALK_S = 2.0;
export const EYE_Y_CM = 150;
export const PITCH_DEG = -28;

export interface AutoPose {
  x: number;
  y: number;
  z: number;
  yawDeg: number;
  pitchDeg: number;
  phase: "hold" | "walk" | "stop";
}

/** Yaw (deg, + = right) from lane-local (x, z) so the floor heading crosses the arrows at board `aim`. */
export function yawToAim(x: number, z: number, aim: number, hand: Hand): number {
  const dx = boardToX(aim, hand) - x;
  const dz = z + ARROWS_DIST_CM;
  return (Math.atan2(dx, dz) * 180) / Math.PI;
}

export function poseAt(hand: Hand, start: number, aim: number, foul: number, t: number): AutoPose {
  const xs = boardToX(start, hand);
  const yaw = yawToAim(xs, START_Z_CM, aim, hand);
  if (t < HOLD_S) return { x: xs, y: EYE_Y_CM, z: START_Z_CM, yawDeg: yaw, pitchDeg: PITCH_DEG, phase: "hold" };
  const f = Math.min((t - HOLD_S) / WALK_S, 1);
  const xf = boardToX(foul, hand);
  return { x: xs + (xf - xs) * f, y: EYE_Y_CM, z: START_Z_CM * (1 - f), yawDeg: yaw, pitchDeg: PITCH_DEG, phase: f < 1 ? "walk" : "stop" };
}

// The plain state object the Lens exposes every frame (for LEAF and later
// steps). Computed from the camera's pose in the LANE-LOCAL frame
// (LaneLayout.ts). Plain module, no Lens API: node tests it.

import { aimBoardAtArrows, boardUnderPoint, distanceToFoulLine } from "./LaneLayout";
import type { Hand, V3 } from "./LaneLayout";

export interface WimState {
  hand: Hand;
  /** float board under the camera (head-to-foot offset 0 in the preview), hand's numbering */
  boardUnderFoot: number;
  /** cm from the foul line, positive BEHIND it */
  distanceToFoulLine: number;
  /** board where the floor-projected heading crosses the arrows (457.2 cm); NaN if never */
  aimBoardAtArrows: number;
  /** camera position, lane-local cm (y = eye height above the lane surface) */
  camLocal: V3;
  /** degrees; 0 = straight down the lane, + = turned to the bowler's right */
  yawDeg: number;
  /** degrees; + = looking up, - = looking down */
  pitchDeg: number;
  /** Lens time (getTime) of this sample, seconds */
  time: number;
  /** frame index since start */
  frame: number;
  /** false until the lane has been placed under the camera */
  placed: boolean;
}

export const HEAD_TO_FOOT_OFFSET_BOARDS = 0; // preview: camera stands over the slide foot

export function emptyState(hand: Hand): WimState {
  return {
    hand: hand, boardUnderFoot: NaN, distanceToFoulLine: NaN, aimBoardAtArrows: NaN,
    camLocal: { x: NaN, y: NaN, z: NaN }, yawDeg: NaN, pitchDeg: NaN, time: 0, frame: 0, placed: false,
  };
}

const DEG = 180 / Math.PI;

/** Fill `s` from a lane-local camera position and view direction (any length). */
export function updateState(s: WimState, camLocal: V3, viewLocal: V3, time: number): WimState {
  s.camLocal = { x: camLocal.x, y: camLocal.y, z: camLocal.z };
  s.boardUnderFoot = boardUnderPoint(camLocal, s.hand) + HEAD_TO_FOOT_OFFSET_BOARDS;
  s.distanceToFoulLine = distanceToFoulLine(camLocal);
  s.aimBoardAtArrows = aimBoardAtArrows(camLocal, viewLocal, s.hand);
  s.yawDeg = Math.atan2(viewLocal.x, -viewLocal.z) * DEG;
  s.pitchDeg = Math.atan2(viewLocal.y, Math.sqrt(viewLocal.x * viewLocal.x + viewLocal.z * viewLocal.z)) * DEG;
  s.time = time;
  s.frame += 1;
  return s;
}

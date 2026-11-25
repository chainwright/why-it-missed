// The off-view arrow: when the reveal's marks are outside the view, a small
// arrow at the edge of the view points back to the dots row (and one soft
// chime plays, once per reveal). Plain module, no Lens API; node tests it
// (tests/off_view.test.mjs).
//
// Everything is in CAMERA space (cm): +x right, +y up, the camera looks down
// -z. The frame is the measured preview frame (UI/UiLayout.ts: 32.28 deg wide,
// 36.59 deg high). The arrow is head-locked: it sits on the plane ARROW_DIST_CM
// in front of the eye, ARROW_INSET_CM inside the frame's edge, on the line from
// the view's centre toward the target, and points along that line.
//
// It never shows before the roll (nothing of the system is drawn then), never
// for a make (no marks to look back at), and hides as soon as the dots row is
// back in view.

import { FOV_H_DEG, FOV_V_DEG } from "../UI/UiLayout";
import { LANE_DOTS_DIST_CM, boardToX } from "../Lane/LaneLayout";
import type { V3 } from "../Lane/LaneLayout";
import type { RollResult } from "../Spare/SpareRoll";

export const ARROW_DIST_CM = 100;
/** From the frame's edge to the arrow's centre, cm on the arrow's plane. */
export const ARROW_INSET_CM = 5;
/** The arrow head: length along its direction and width across it (cm). 4.5 cm at 100 cm is 2.6 deg. */
export const ARROW_LEN_CM = 4.5;
export const ARROW_W_CM = 4.5;
/** Once the arrow is up, the target must be this far (deg) inside the frame before it hides: no flicker at the edge. */
export const OFFVIEW_HYST_DEG = 2;

const D2R = Math.PI / 180;

/** Half extents of the frame on the plane 1 cm in front of the eye (tangents), less `slackDeg` on every side. */
export function frameHalf(slackDeg: number = 0): { u: number; v: number } {
  return { u: Math.tan((FOV_H_DEG / 2 - slackDeg) * D2R), v: Math.tan((FOV_V_DEG / 2 - slackDeg) * D2R) };
}

/** Is a camera-space point in front of the eye and inside the frame less `slackDeg`? */
export function inView(cam: V3, slackDeg: number = 0): boolean {
  if (!(cam.z < -1e-6)) return false;
  const h = frameHalf(slackDeg);
  return Math.abs(cam.x / -cam.z) <= h.u && Math.abs(cam.y / -cam.z) <= h.v;
}

/**
 * Should the arrow be up this frame? It comes up when the target leaves the
 * frame and goes when the target is OFFVIEW_HYST_DEG inside it again.
 */
export function arrowOn(wasOn: boolean, cam: V3): boolean {
  if (!isFinite(cam.x) || !isFinite(cam.y) || !isFinite(cam.z)) return false;
  return wasOn ? !inView(cam, OFFVIEW_HYST_DEG) : !inView(cam, 0);
}

export interface ArrowPlace {
  /** the arrow's centre, camera space */
  x: number;
  y: number;
  z: number;
  /** direction it points, deg in the view plane: 0 = right, 90 = up, 180 = left, -90 = down */
  angleDeg: number;
}

/**
 * Where the arrow sits and where it points for a target at camera-space
 * `cam`. In front of the eye the direction is the target's own direction on
 * the view plane. Behind the eye it points straight SIDEWAYS, to the side the
 * target is on (straight behind: to the right): a person turns round, they do
 * not look back through their feet (the first c7 run had the arrow pointing
 * down when the bowler faced away from the pins).
 */
export function arrowPlace(cam: V3): ArrowPlace {
  let dx = cam.x >= 0 ? 1 : -1, dy = 0;
  if (cam.z < -1e-6) {
    dx = cam.x / -cam.z;
    dy = cam.y / -cam.z;
  }
  let len = Math.hypot(dx, dy);
  if (!(len > 1e-9)) {
    dx = 1;
    dy = 0;
    len = 1;
  }
  dx /= len;
  dy /= len;
  const h = frameHalf(0);
  const ax = h.u * ARROW_DIST_CM - ARROW_INSET_CM;
  const ay = h.v * ARROW_DIST_CM - ARROW_INSET_CM;
  const k = Math.min(Math.abs(dx) > 1e-9 ? ax / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-9 ? ay / Math.abs(dy) : Infinity);
  return { x: dx * k, y: dy * k, z: -ARROW_DIST_CM, angleDeg: Math.atan2(dy, dx) / D2R };
}

/** What the arrow points back to: the dots row, at the middle of the walk bracket (lane-local). */
export function revealTarget(r: RollResult): V3 {
  return { x: (boardToX(r.start, r.hand) + boardToX(r.foul, r.hand)) / 2, y: 0, z: -LANE_DOTS_DIST_CM };
}

/** Does this result have marks to point back to? (A make draws none.) */
export function hasMarks(r: RollResult | null): boolean {
  return r !== null && r.label !== "MADE";
}

/**
 * The arrow head, in the XY plane facing +z, pointing +x, centred on the
 * origin: a chevron (a triangle with a notch at the back). position3 normal3 uv2.
 */
export function arrowHeadMesh(len: number = ARROW_LEN_CM, w: number = ARROW_W_CM): { verts: number[]; indices: number[] } {
  const tip = len / 2, back = -len / 2, notch = -len / 2 + len * 0.35;
  const verts = [
    tip, 0, 0, 0, 0, 1, 1, 0.5,
    back, w / 2, 0, 0, 0, 1, 0, 1,
    notch, 0, 0, 0, 0, 1, 0.35, 0.5,
    back, -w / 2, 0, 0, 0, 1, 0, 0,
  ];
  // CCW seen from +z
  return { verts: verts, indices: [0, 1, 2, 0, 2, 3] };
}

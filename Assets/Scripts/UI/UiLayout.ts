// Where the leave rack, the board readout and the corner tag go. Plain
// module, no Lens API; node tests it (tests/ui_layout.test.mjs). All
// positions are LANE-LOCAL cm (Lane/LaneLayout.ts: +x bowler's right, +y up,
// -z toward the pins, z = cm behind the foul line).
//
// Numbers that bind placement were MEASURED in the preview (session 4,
// devpost/BUILD_LOG.md "Day-1 unknowns"): eye height 150 cm, Lens camera
// field of view 36.59 deg high x 32.28 deg wide.

import { ARROWS_DIST_CM, ARROW_LEN_CM, HALF_W_CM, LANE_DOTS_DIST_CM } from "../Lane/LaneLayout";
import type { Hand, V3 } from "../Lane/LaneLayout";

export const FOV_V_DEG = 36.59;
export const FOV_H_DEG = 32.28;
/** The brief's working look: down the lane, about 28 deg below level. */
export const WORKING_PITCH_DEG = -28;

// ---- leave rack
/** Distance from the eye to the rack's centre (cm). */
export const RACK_DIST_CM = 120;
/** Preferred depression of the rack's centre below eye level (deg). */
export const RACK_DEPRESSION_DEG = 25;
/** Sideways from the heading (deg), toward the bowler's nearer gutter: out of the lane line. */
export const RACK_SIDE_DEG = 10;
/** Rack dot pitch (centre to centre, cm) and dot diameter: back row 7..10 spans 3 x pitch + dot = 20 cm. */
export const RACK_PITCH_CM = 5.6;
export const RACK_DOT_CM = 3.2;
export const RACK_WIDTH_CM = 3 * RACK_PITCH_CM + RACK_DOT_CM; // 20.0
/** Leave name under the dots: cap height (cm) and its centre below the rack centre. */
export const RACK_NAME_CAP_CM = 2.4;
export const RACK_NAME_Y_CM = -11.0;
/**
 * The hint under the name while the bowler is choosing (session 9; judge round 2: nothing said "pick a board,
 * stand still"). Two lines; it goes at the lock. Fixed copy, in code on purpose.
 */
export const HINT_TEXT = "Pick your board and arrow.\nHold still to lock.";
export const HINT_CAP_CM = 1.4;
/** Top of the hint's block, below the rack's centre (the old one-time label's slot). */
export const HINT_Y_CM = -12.9;
/** The hint wraps nowhere: its two lines are set; this is the half width kept for it (cm). */
export const HINT_HALF_W_CM = 14;
// The one-time stand-in label that stood here until session 9 ("Stand-in lane. On a real lane, two pinches
// anchor the real boards.") is now the last line of the Setup panel, which is also shown once: with the hint
// AND the label the rack was 20.8 cm deep below its centre, and from 8 spots on the approach no placement kept
// it clear of both the dots row and the arrows (tests/ui_layout.test.mjs; 16.5 cm is the most that does).
/** The rack's extent above / below its centre (cm): dots top +9.5; the hint's bottom is MEASURED in the preview by c1. Used for clearance. */
export const RACK_TOP_CM = 9.5;
export const RACK_BOTTOM_CM = 16.5;
/** Lazy follow: re-place after this much step (floor plane) or turn. */
export const FOLLOW_STEP_CM = 10;
export const FOLLOW_TURN_DEG = 8;
/** Clearance kept between the rack's edge and the dots row / arrows, as seen from the eye (deg). */
export const RACK_CLEAR_DEG = 1.0;

// ---- board readout
/** On the floor, this far ahead of the slide foot (toward the pins). */
export const READOUT_AHEAD_CM = 60;
/** Cap height of the number on the floor (cm). */
export const READOUT_CAP_CM = 6;
/** Lifted this much off the lane surface (it writes no depth anyway). */
export const READOUT_LIFT_CM = 0.3;

// ---- corner tag (head-locked)
export const TAG_DIST_CM = 100;
export const TAG_CAP_CM = 0.9;
/** Inset from the frame's bottom-left corner, cm at TAG_DIST_CM. */
export const TAG_INSET_CM = 1.5;

// Fixed copy, in code on purpose. The tag's last words say who moves the head (session 9; judge round 2
// found "your walk is the keyboard" on stills where a test script had set every pose):
//   a person at the keyboard and mouse (the camera's DeviceTracking is on)  -> TAG_PERSON
//   a script sets the head pose (DeviceTracking off: LEAF, the demo autopilot) -> TAG_SCRIPTED
// session 11: the lane now stands in a stand-in centre (Lane/CentreMeshes.ts); the tag names both on every frame
export const TAG_LEAD = "Lens Studio preview · stand-in lane and centre ·";
export const TAG_PERSON = "your walk is the keyboard";
export const TAG_SCRIPTED = "scripted walk (test)";

/** The corner tag as drawn: two lines, so it stays in the frame's left half. */
export function tagText(scripted: boolean): string {
  return TAG_LEAD + "\n" + (scripted ? TAG_SCRIPTED : TAG_PERSON);
}

const D2R = Math.PI / 180;
const R2D = 180 / Math.PI;

/** Depression (deg below level) of a floor point `ahead` cm in front of an eye `h` cm up. */
export function floorDepression(h: number, ahead: number): number {
  return Math.atan2(h, ahead) * R2D;
}

/** Depressions (deg) of the marks the rack must not cover, from an eye at lane-local p. */
export function markDepressions(p: V3): number[] {
  const h = p.y;
  const out: number[] = [];
  const dots = p.z + LANE_DOTS_DIST_CM;
  if (dots > 0) out.push(floorDepression(h, dots));
  const a0 = p.z + ARROWS_DIST_CM;
  if (a0 > 0) {
    out.push(floorDepression(h, a0));
    out.push(floorDepression(h, a0 + ARROW_LEN_CM));
  }
  return out;
}

/** The rack's angular extent above / below its centre at RACK_DIST_CM (deg). */
export const RACK_TOP_DEG = Math.atan2(RACK_TOP_CM, RACK_DIST_CM) * R2D;
export const RACK_BOTTOM_DEG = Math.atan2(RACK_BOTTOM_CM, RACK_DIST_CM) * R2D;
/** Lowest centre depression that keeps the rack inside the frame at the working pitch. */
export const RACK_MAX_DEP_DEG = -WORKING_PITCH_DEG + FOV_V_DEG / 2 - RACK_BOTTOM_DEG - 0.5;
/** Highest centre depression we accept (above it the rack climbs into the lane view). */
export const RACK_MIN_DEP_DEG = 15;

/**
 * The rack's centre depression from an eye at p: RACK_DEPRESSION_DEG when
 * that keeps the dots row and the arrows clear of the rack's height band;
 * otherwise the nearest depression (0.25 deg steps) inside
 * [RACK_MIN_DEP_DEG, RACK_MAX_DEP_DEG] that does. Falls back to
 * RACK_DEPRESSION_DEG if none does (reported by `clear: false`).
 */
export function rackDepression(p: V3): { dep: number; clear: boolean } {
  const marks = markDepressions(p);
  const ok = (d: number): boolean => {
    for (const m of marks) if (m > d - RACK_TOP_DEG - RACK_CLEAR_DEG && m < d + RACK_BOTTOM_DEG + RACK_CLEAR_DEG) return false;
    return true;
  };
  if (ok(RACK_DEPRESSION_DEG)) return { dep: RACK_DEPRESSION_DEG, clear: true };
  for (let k = 1; k <= 200; k++) {
    for (const s of [1, -1]) {
      const d = RACK_DEPRESSION_DEG + s * k * 0.25;
      if (d < RACK_MIN_DEP_DEG || d > RACK_MAX_DEP_DEG) continue;
      if (ok(d)) return { dep: d, clear: true };
    }
  }
  return { dep: RACK_DEPRESSION_DEG, clear: false };
}

/** Which side the rack goes: toward the bowler's nearer gutter (-1 left, +1 right); centre -> away from the ball side. */
export function rackSide(p: V3, hand: Hand): number {
  if (p.x < -0.5) return -1;
  if (p.x > 0.5) return 1;
  return hand === "R" ? -1 : 1;
}

export interface RackPose {
  /** rack centre, lane-local cm */
  pos: V3;
  /** the eye it was placed from (for the lazy follow) */
  eye: V3;
  yawDeg: number;
  depDeg: number;
  side: number;
  clear: boolean;
}

/** Unit floor direction for a yaw (deg, + = right): (sin, 0, -cos). */
export function yawDir(yawDeg: number): V3 {
  return { x: Math.sin(yawDeg * D2R), y: 0, z: -Math.cos(yawDeg * D2R) };
}

/** Place the rack for an eye at p with heading yaw. */
export function placeRack(p: V3, yawDeg: number, hand: Hand): RackPose {
  const side = rackSide(p, hand);
  const d = rackDepression(p);
  const dir = yawDir(yawDeg + side * RACK_SIDE_DEG);
  const c = Math.cos(d.dep * D2R) * RACK_DIST_CM;
  return {
    pos: { x: p.x + dir.x * c, y: p.y - Math.sin(d.dep * D2R) * RACK_DIST_CM, z: p.z + dir.z * c },
    eye: { x: p.x, y: p.y, z: p.z }, yawDeg: yawDeg, depDeg: d.dep, side: side, clear: d.clear,
  };
}

function yawDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

/** Lazy follow: re-place after FOLLOW_STEP_CM of step or FOLLOW_TURN_DEG of turn since the last placement. */
export function rackNeedsReplace(last: RackPose | null, p: V3, yawDeg: number): boolean {
  if (last === null) return true;
  if (!isFinite(yawDeg)) return false;
  return Math.hypot(p.x - last.eye.x, p.z - last.eye.z) > FOLLOW_STEP_CM || yawDiff(yawDeg, last.yawDeg) > FOLLOW_TURN_DEG;
}

/** Rack-local position (cm, x right, y up as the bowler faces it) of a rack dot. */
export function rackDotLocal(row: number, across: number): { x: number; y: number } {
  const rowH = RACK_PITCH_CM * Math.sqrt(3) / 2;
  return { x: across * RACK_PITCH_CM, y: (row - 1.5) * rowH + 0.6 };
}

/** The readout's spot on the floor (lane-local), READOUT_AHEAD_CM toward the pins from the slide foot. */
export function readoutPos(p: V3): V3 {
  return { x: p.x, y: READOUT_LIFT_CM, z: p.z - READOUT_AHEAD_CM };
}

/** Camera-local position (cm) of the corner tag's bottom-left anchor: the frame's bottom-left corner, inset. */
export function tagAnchor(): { x: number; y: number; z: number } {
  const halfW = Math.tan((FOV_H_DEG / 2) * D2R) * TAG_DIST_CM;
  const halfH = Math.tan((FOV_V_DEG / 2) * D2R) * TAG_DIST_CM;
  return { x: -halfW + TAG_INSET_CM, y: -halfH + TAG_INSET_CM, z: -TAG_DIST_CM };
}

/** Is a lane-local x on the lane's width? */
export function xOnLane(x: number): boolean {
  return Math.abs(x) <= HALF_W_CM;
}

// ---- rack dot meshes (vertex layout as LaneMeshes: position3 normal3 uv2), in the XY plane, facing +Z
export interface UiMesh {
  verts: number[];
  indices: number[];
}

/** Filled disc of diameter `diam`, centred on the origin. */
export function discMesh(diam: number, segments: number = 20): UiMesh {
  const m: UiMesh = { verts: [0, 0, 0, 0, 0, 1, 0.5, 0.5], indices: [] };
  const r = diam / 2;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    m.verts.push(Math.cos(a) * r, Math.sin(a) * r, 0, 0, 0, 1, 0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2);
    if (i > 0) m.indices.push(0, i, i + 1);
  }
  return m;
}

/** Outline ring: outer diameter `diam`, line width `w`. */
export function ringMesh(diam: number, w: number, segments: number = 20): UiMesh {
  const m: UiMesh = { verts: [], indices: [] };
  const ro = diam / 2, ri = diam / 2 - w;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    m.verts.push(c * ro, s * ro, 0, 0, 0, 1, 0, 0);
    m.verts.push(c * ri, s * ri, 0, 0, 0, 1, 0, 0);
    if (i > 0) {
      const k = 2 * i;
      m.indices.push(k - 2, k, k - 1, k - 1, k, k + 1);
    }
  }
  return m;
}

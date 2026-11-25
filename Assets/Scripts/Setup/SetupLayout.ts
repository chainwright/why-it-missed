// The Setup panel (before round 1): what it says and where its parts go.
// Plain module, no Lens API; node tests it (tests/setup_layout.test.mjs).
//
// Three rows and one button, then the system in two lines:
//   Hand          Right          [Switch]
//   Ball offset   [-]  6 boards  [+]            [ Start ]
//   My walk       [<]  straight  [>]
//   Hold the target, move your feet about 2 boards per pin.
//   This Lens holds the target and moves your feet. If you move your target,
//   it will call that aim.
// Nothing here is a stand board or a target for a leave: the two lines are the
// brief's general system, shown before any leave is chosen.
//
// PANEL-LOCAL cm: origin = the panel's top-centre, +x right, +y up (so
// everything is at y <= 0), in a plane that faces the eye. The panel stands
// SETUP_AHEAD_CM ahead of the eye on the heading; its top is SETUP_TOP_UP_DEG
// above eye level, so its centre is "a little below eye level" (about 6 deg)
// and the whole panel is inside the frame at a level look (the frame is
// 36.59 deg high: +-18.3 deg). If the bowler is looking down the lane when
// Setup opens (the first preview run had the camera 28 deg down and showed
// only the panel's last line), the top is lowered just enough to keep the
// whole panel in the frame (setupTopUpDeg).
// Not measured in this session: the "measure my walk (3 shots)" step of the
// brief is not built; the declared walk is set by hand.

import { BUTTON_H_CM, BUTTON_W_CM } from "../Reveal/RevealLayout";
import { FOV_V_DEG } from "../UI/UiLayout";
import type { V3 } from "../Lane/LaneLayout";

export const SETUP_AHEAD_CM = 120;
export const SETUP_TOP_UP_DEG = 2;
/** Lazy follow: re-place after this much step or turn (larger than the rack's: a panel with buttons should hold still). */
export const SETUP_FOLLOW_STEP_CM = 30;
export const SETUP_FOLLOW_TURN_DEG = 20;

export const SETUP_ROW_H_CM = 7;
export const SETUP_ROW_GAP_CM = 1.5;
// 12 cm (was 17): c6 measured the labels at 5.4 / 9.7 / 8.3 cm, and the 62 cm panel reached u 0.036 .. 0.953 (limit 0.04)
export const SETUP_LABEL_W_CM = 12;
export const SETUP_LABEL_GAP_CM = 2;
export const SETUP_SMALL_W_CM = 7; // the - / + / < / > / Switch buttons (7 x 7 cm)
export const SETUP_VALUE_W_CM = 12;
export const SETUP_CTRL_GAP_CM = 1;
export const SETUP_START_GAP_CM = 4;
export const SETUP_CAP_CM = 2.2; // labels and values
// 2.0 cm (was 1.6): the lines measured 37.1 / 32.2 cm wide at 1.6, so they have room to be larger
export const SETUP_NOTE_CAP_CM = 2.0;
export const SETUP_NOTE_GAP_CM = 2; // rows -> first note line
export const SETUP_NOTE_LINE_CM = 3.7; // first note's top -> second note's top
/** Height kept for the two-line second note (cm): measured as drawn by LEAF c6. */
export const SETUP_NOTE2_H_CM = 5.0;

// Fixed copy, in code on purpose. The two notes are the brief's words.
export const SETUP_HAND_LABEL = "Hand";
export const SETUP_OFFSET_LABEL = "Ball offset";
export const SETUP_WALK_LABEL = "My walk";
export const SETUP_NOTE_1 = "Hold the target, move your feet about 2 boards per pin.";
// one fixed line break: on one line the sentence was as wide as the whole panel, so it is set in two
export const SETUP_NOTE_2 = "This Lens holds the target and moves your feet.\nIf you move your target, it will call that aim.";
export const SETUP_START_LABEL = "Start";
export const SETUP_SWITCH_LABEL = "Switch";
export const SETUP_MINUS_LABEL = "-";
export const SETUP_PLUS_LABEL = "+";
export const SETUP_WALK_LEFT_LABEL = "<";
export const SETUP_WALK_RIGHT_LABEL = ">";
export const HAND_RIGHT_TEXT = "Right";
export const HAND_LEFT_TEXT = "Left";

export const SETUP_ROOT_NAME = "Setup Panel";
export const SETUP_START_NAME = "Setup Start Button";
export const SETUP_SWITCH_NAME = "Setup Hand Button";
export const SETUP_OFFSET_MINUS_NAME = "Setup Offset Minus Button";
export const SETUP_OFFSET_PLUS_NAME = "Setup Offset Plus Button";
export const SETUP_WALK_LEFT_NAME = "Setup Walk Left Button";
export const SETUP_WALK_RIGHT_NAME = "Setup Walk Right Button";

export const SETUP_ROWS = 3;

/** Width of the controls block (button, value, button) and of the whole panel, cm. */
export const SETUP_CTRL_W_CM = SETUP_SMALL_W_CM * 2 + SETUP_VALUE_W_CM + SETUP_CTRL_GAP_CM * 2; // 28
export const SETUP_W_CM = SETUP_LABEL_W_CM + SETUP_LABEL_GAP_CM + SETUP_CTRL_W_CM + SETUP_START_GAP_CM + BUTTON_W_CM; // 57
export const SETUP_ROWS_H_CM = SETUP_ROWS * SETUP_ROW_H_CM + (SETUP_ROWS - 1) * SETUP_ROW_GAP_CM; // 24
export const SETUP_H_CM = SETUP_ROWS_H_CM + SETUP_NOTE_GAP_CM + SETUP_NOTE_LINE_CM + SETUP_NOTE2_H_CM; // 34.7

export interface Box {
  /** centre, panel-local cm */
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Centre y of row i (0 = Hand, 1 = Ball offset, 2 = My walk). */
export function rowY(i: number): number {
  return -(SETUP_ROW_H_CM / 2 + i * (SETUP_ROW_H_CM + SETUP_ROW_GAP_CM));
}

const X0 = -SETUP_W_CM / 2;
const CTRL_X0 = X0 + SETUP_LABEL_W_CM + SETUP_LABEL_GAP_CM;

/** The label cell of row i (text is left-aligned in it). */
export function labelBox(i: number): Box {
  return { x: X0 + SETUP_LABEL_W_CM / 2, y: rowY(i), w: SETUP_LABEL_W_CM, h: SETUP_ROW_H_CM };
}

/** The left small button of row i (rows 1, 2). */
export function leftButtonBox(i: number): Box {
  return { x: CTRL_X0 + SETUP_SMALL_W_CM / 2, y: rowY(i), w: SETUP_SMALL_W_CM, h: SETUP_ROW_H_CM };
}

/** The value cell of row i (text is centred in it). */
export function valueBox(i: number): Box {
  return { x: CTRL_X0 + SETUP_SMALL_W_CM + SETUP_CTRL_GAP_CM + SETUP_VALUE_W_CM / 2, y: rowY(i), w: SETUP_VALUE_W_CM, h: SETUP_ROW_H_CM };
}

/** The right small button of row i (rows 0, 1, 2). */
export function rightButtonBox(i: number): Box {
  return { x: CTRL_X0 + SETUP_CTRL_W_CM - SETUP_SMALL_W_CM / 2, y: rowY(i), w: SETUP_SMALL_W_CM, h: SETUP_ROW_H_CM };
}

/** The Start button: the reveal's button size, at the right, centred on the rows. */
export function startBox(): Box {
  return { x: SETUP_W_CM / 2 - BUTTON_W_CM / 2, y: -SETUP_ROWS_H_CM / 2, w: BUTTON_W_CM, h: BUTTON_H_CM };
}

/** The two notes: top-left anchors, the panel's full width. */
export function noteBox(k: number): Box {
  const top = -(SETUP_ROWS_H_CM + SETUP_NOTE_GAP_CM + k * SETUP_NOTE_LINE_CM);
  const h = k === 0 ? SETUP_NOTE_LINE_CM : SETUP_NOTE2_H_CM;
  return { x: 0, y: top - h / 2, w: SETUP_W_CM, h: h };
}

/** Every box of the panel, by name (for the overlap test). */
export function setupBoxes(): { name: string; box: Box }[] {
  const out: { name: string; box: Box }[] = [];
  for (let i = 0; i < SETUP_ROWS; i++) {
    out.push({ name: "label " + i, box: labelBox(i) });
    out.push({ name: "value " + i, box: valueBox(i) });
    out.push({ name: "right button " + i, box: rightButtonBox(i) });
    if (i > 0) out.push({ name: "left button " + i, box: leftButtonBox(i) });
  }
  out.push({ name: "start", box: startBox() });
  out.push({ name: "note 0", box: noteBox(0) });
  out.push({ name: "note 1", box: noteBox(1) });
  return out;
}

export interface SetupPose {
  /** the panel's top-centre, lane-local */
  top: V3;
  /** the panel's centre, lane-local (the plane faces the eye from here) */
  centre: V3;
  /** the eye it was placed from (for the lazy follow) */
  eye: V3;
  yawDeg: number;
  /** elevation of the panel's top above eye level, deg (negative = below) */
  topUpDeg: number;
}

const D2R = Math.PI / 180;
/** The frame's half height (deg) less a margin: the panel is kept inside this. */
export const SETUP_FRAME_HALF_DEG = FOV_V_DEG / 2 - 1.5;
/** The look pitch is read inside this range (straight up / down are not looks at a panel). */
export const SETUP_PITCH_MIN_DEG = -45;
export const SETUP_PITCH_MAX_DEG = 20;
/** Re-place when the panel is this far outside the frame vertically (deg). */
export const SETUP_FOLLOW_PITCH_SLACK_DEG = 4;

/** Angular height of the panel from the eye when its top is `topUpDeg` above eye level (deg). */
export function setupAngularHeight(topUpDeg: number): number {
  const topH = Math.tan(topUpDeg * D2R) * SETUP_AHEAD_CM;
  return topUpDeg - Math.atan2(topH - SETUP_H_CM, SETUP_AHEAD_CM) / D2R;
}

/**
 * Elevation of the panel's top for a look pitch (deg, + = up): the preferred
 * SETUP_TOP_UP_DEG, moved only as far as needed to keep the whole panel
 * inside the frame (top <= pitch + half, bottom >= pitch - half).
 */
export function setupTopUpDeg(pitchDeg: number): number {
  const pitch = Math.min(Math.max(isFinite(pitchDeg) ? pitchDeg : 0, SETUP_PITCH_MIN_DEG), SETUP_PITCH_MAX_DEG);
  let t = Math.min(SETUP_TOP_UP_DEG, pitch + SETUP_FRAME_HALF_DEG);
  // bottom inside: raise the top until bottom >= pitch - half (a few passes: the angular height depends on t a little)
  for (let i = 0; i < 8; i++) {
    const bottom = t - setupAngularHeight(t);
    if (bottom < pitch - SETUP_FRAME_HALF_DEG) t += pitch - SETUP_FRAME_HALF_DEG - bottom;
  }
  return t;
}

/** Place the panel for an eye at p heading yaw, looking `pitchDeg` up (+) or down (-). */
export function placeSetup(p: V3, yawDeg: number, pitchDeg: number = 0): SetupPose {
  const yr = yawDeg * D2R;
  const fx = Math.sin(yr), fz = -Math.cos(yr);
  const up = setupTopUpDeg(pitchDeg);
  const topY = p.y + Math.tan(up * D2R) * SETUP_AHEAD_CM;
  const x = p.x + fx * SETUP_AHEAD_CM, z = p.z + fz * SETUP_AHEAD_CM;
  return {
    top: { x: x, y: topY, z: z }, centre: { x: x, y: topY - SETUP_H_CM / 2, z: z },
    eye: { x: p.x, y: p.y, z: p.z }, yawDeg: yawDeg, topUpDeg: up,
  };
}

function yawDiff(a: number, b: number): number {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return Math.abs(d);
}

/**
 * Lazy follow: re-place after SETUP_FOLLOW_STEP_CM of step, SETUP_FOLLOW_TURN_DEG
 * of turn, or when the look has pitched so far that the panel is more than
 * SETUP_FOLLOW_PITCH_SLACK_DEG outside the frame.
 */
export function setupNeedsReplace(last: SetupPose | null, p: V3, yawDeg: number, pitchDeg: number = 0): boolean {
  if (last === null) return true;
  if (!isFinite(yawDeg)) return false;
  if (Math.hypot(p.x - last.eye.x, p.z - last.eye.z) > SETUP_FOLLOW_STEP_CM || yawDiff(yawDeg, last.yawDeg) > SETUP_FOLLOW_TURN_DEG) return true;
  const pitch = Math.min(Math.max(isFinite(pitchDeg) ? pitchDeg : 0, SETUP_PITCH_MIN_DEG), SETUP_PITCH_MAX_DEG);
  const top = last.topUpDeg, bottom = top - setupAngularHeight(top);
  const out = Math.max(top - (pitch + SETUP_FRAME_HALF_DEG), (pitch - SETUP_FRAME_HALF_DEG) - bottom);
  return out > SETUP_FOLLOW_PITCH_SLACK_DEG;
}

// node tests/lane_state.test.mjs -> exit 0 = pass. LaneState.updateState().
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const S = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneState.ts"));
const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;

const s = S.emptyState("R");
check("empty state is unplaced, NaN", !s.placed && Number.isNaN(s.boardUnderFoot) && Number.isNaN(s.aimBoardAtArrows));
// standing on board 31, 430 cm behind the foul line, eyes 160 cm up, looking 28 deg down straight ahead
const pitch = -28 * Math.PI / 180;
S.updateState(s, { x: L.boardToX(31, "R"), y: 160, z: 430 }, { x: 0, y: Math.sin(pitch), z: -Math.cos(pitch) }, 1.5);
check("board under foot 31", near(s.boardUnderFoot, 31));
check("430 cm behind", near(s.distanceToFoulLine, 430));
check("straight ahead aims at 31", near(s.aimBoardAtArrows, 31));
check("yaw 0", near(s.yawDeg, 0));
check("pitch -28", near(s.pitchDeg, -28, 1e-9), s.pitchDeg);
check("time and frame", s.time === 1.5 && s.frame === 1);
// turn 10 deg to the right: aim moves to LOWER boards for a right-hander (board 1 is on the right)
const yaw = 10 * Math.PI / 180;
S.updateState(s, { x: L.boardToX(31, "R"), y: 160, z: 430 }, { x: Math.sin(yaw), y: -0.5, z: -Math.cos(yaw) }, 1.6);
check("yaw +10 = right", near(s.yawDeg, 10, 1e-9), s.yawDeg);
check("turning right lowers the RH aim board", s.aimBoardAtArrows < 31, s.aimBoardAtArrows);
// same pose, left-hander numbering
const sl = S.emptyState("L");
S.updateState(sl, { x: L.boardToX(31, "R"), y: 160, z: 430 }, { x: 0, y: -0.4, z: -1 }, 0);
check("LH numbering mirrors", near(sl.boardUnderFoot, 40 - 31));
// on the foul line
S.updateState(s, { x: 0, y: 160, z: 0 }, { x: 0, y: -0.5, z: -1 }, 2);
check("at the foul line distance 0 and board 20", near(s.distanceToFoulLine, 0) && near(s.boardUnderFoot, 20));
// looking back up the approach: no aim
S.updateState(s, { x: 0, y: 160, z: 200 }, { x: 0, y: 0, z: 1 }, 3);
check("looking back -> NaN aim", Number.isNaN(s.aimBoardAtArrows));
// sensitivity the brief quotes: one board at the arrows ~ 0.34 deg seen from the foul line
const deg = Math.atan(L.BOARD_W_CM / L.ARROWS_DIST_CM) * 180 / Math.PI;
check("one board at 15 ft ~ 0.34 deg from the foul line", near(deg, 0.3387, 5e-4), deg);
const deg430 = Math.atan(L.BOARD_W_CM / (L.ARROWS_DIST_CM + 430)) * 180 / Math.PI;
console.log(`info: one board at the arrows = ${deg.toFixed(4)} deg from the foul line, ${deg430.toFixed(4)} deg from 430 cm behind it`);
console.log(`lane_state: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/ui_layout.test.mjs -> exit 0 = pass. UI/UiLayout.ts: rack
// placement (1.2 m, 25 deg down, to the side, lazy follow, clear of the
// dots row and arrows), readout spot, corner tag inside the frame.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const U = await import(join(ROOT, "Assets", "Scripts", "UI", "UiLayout.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const R2D = 180 / Math.PI;
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b) => W / 2 - (b - 0.5) * BW;

// at the stand (430 back, board 31), looking down the lane
const eye = { x: xOf(31), y: 150, z: 430 };
const r = U.placeRack(eye, 0, "R");
const dx = r.pos.x - eye.x, dy = r.pos.y - eye.y, dz = r.pos.z - eye.z;
const dist = Math.hypot(dx, dy, dz);
check("rack 120 cm from the eye", Math.abs(dist - 120) < 1e-9, dist);
check("rack 25 deg below eye level at the stand", Math.abs(Math.asin(-dy / dist) * R2D - 25) < 1e-9);
check("rack to the left (board 31 is left of centre)", r.side === -1 && dx < 0);
check("rack 10 deg off the heading", Math.abs(Math.atan2(-dx, -dz) * R2D - 10) < 1e-9);
check("rack inside the frame at the working pitch", 25 + U.RACK_BOTTOM_DEG < 28 + 36.59 / 2 && 25 - U.RACK_TOP_DEG > 28 - 36.59 / 2);
check("rack inside the frame sideways", 10 + Math.atan2(U.RACK_WIDTH_CM / 2, 120) * R2D < 32.28 / 2);
check("rack 20 cm wide", Math.abs(U.RACK_WIDTH_CM - 20) < 1e-9);
check("rack on the right for a stand right of centre", U.placeRack({ x: xOf(14.5), y: 150, z: 430 }, 0, "R").side === 1);

// from every spot on the approach, the rack's height band never holds the dots row or the arrows
let worst = 99, unclear = 0;
for (let z = 0; z <= 457; z += 5) {
  const p = { x: 0, y: 150, z };
  const d = U.rackDepression(p);
  if (!d.clear) { unclear++; continue; }
  for (const m of U.markDepressions(p)) {
    const gap = m < d.dep ? d.dep - U.RACK_TOP_DEG - m : m - (d.dep + U.RACK_BOTTOM_DEG);
    worst = Math.min(worst, gap);
  }
  check(`dep in frame at z ${z}`, d.dep + U.RACK_BOTTOM_DEG <= 28 + 36.59 / 2 && d.dep - U.RACK_TOP_DEG >= 28 - 36.59 / 2, d.dep);
}
check("a clear depression exists everywhere on the approach", unclear === 0, unclear);
check("clearance >= 1 deg everywhere", worst >= 1.0 - 1e-9, worst);
check("25 deg kept at the stand", U.rackDepression({ x: 0, y: 150, z: 430 }).dep === 25);

// lazy follow
check("first placement", U.rackNeedsReplace(null, eye, 0));
check("9 cm step: stays", !U.rackNeedsReplace(r, { ...eye, x: eye.x + 9 }, 0));
check("11 cm step: re-placed", U.rackNeedsReplace(r, { ...eye, z: eye.z - 11 }, 0));
check("7 deg turn: stays", !U.rackNeedsReplace(r, eye, 7));
check("9 deg turn: re-placed", U.rackNeedsReplace(r, eye, -9));
check("height change alone: stays", !U.rackNeedsReplace(r, { ...eye, y: 140 }, 0));

// readout
const rp = U.readoutPos(eye);
check("readout 60 cm ahead on the floor, under the foot's x", rp.x === eye.x && Math.abs(rp.z - (eye.z - 60)) < 1e-9 && rp.y < 1);
// corner tag inside the frame
const a = U.tagAnchor();
check("tag anchor bottom-left, inside", a.x < 0 && a.y < 0 && Math.atan2(-a.x, 100) * R2D < 32.28 / 2 && Math.atan2(-a.y, 100) * R2D < 36.59 / 2);
// the tag's words by who moves the head (session 9): the keyboard line only for a person
check("tag for a person: your walk is the keyboard", U.tagText(false) === "Lens Studio preview · stand-in lane and centre ·\nyour walk is the keyboard");
check("tag for a script: scripted walk (test), no keyboard", U.tagText(true) === "Lens Studio preview · stand-in lane and centre ·\nscripted walk (test)" && U.tagText(true).indexOf("keyboard") < 0);
check("the two tags differ only in the last line", U.tagText(true).split("\n")[0] === U.tagText(false).split("\n")[0]);
// the hint under the rack (session 9): two set lines, inside the rack's clearance box
check("hint copy", U.HINT_TEXT === "Pick your board and arrow.\nHold still to lock.");
check("hint block (two lines of 1.4 cm letters, about 3.5 cm) ends inside RACK_BOTTOM_CM", -U.HINT_Y_CM + U.HINT_CAP_CM * 2.5 <= U.RACK_BOTTOM_CM + 1e-9, String(-U.HINT_Y_CM + U.HINT_CAP_CM * 2.5));
check("hint line (26 letters at about 0.6 cm each) inside its half width", 26 * 0.6 / 2 <= U.HINT_HALF_W_CM);
// rack dots: back row on top, 7 left, 10 right
const top = U.rackDotLocal(3, -1.5), head = U.rackDotLocal(0, 0), ten = U.rackDotLocal(3, 1.5);
check("back row above the head pin", top.y > head.y && ten.y === top.y && ten.x > 0 && top.x < 0);
check("dots fit 20 cm", Math.abs(ten.x - top.x + U.RACK_DOT_CM - 20) < 1e-9);
check("dots top inside RACK_TOP_CM", top.y + U.RACK_DOT_CM / 2 <= U.RACK_TOP_CM + 1e-9);

console.log(`ui_layout: ${n} checks, ${bad} failed; worst clearance ${worst.toFixed(2)} deg`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/off_view.test.mjs -> exit 0 = pass. Reveal/OffViewLayout.ts: when
// the arrow shows, where it sits on the frame's edge, where it points.
// The test's own camera maths (yaw / pitch -> camera space), not the module's.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const O = await import(join(ROOT, "Assets", "Scripts", "Reveal", "OffViewLayout.ts"));
const Roll = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const D2R = Math.PI / 180;
const FH = 32.28, FV = 36.59;

// own: lane-local point -> camera space for an eye at e looking yaw (+ right) / pitch (+ up), no roll
function toCam(e, yawDeg, pitchDeg, p) {
  const y = yawDeg * D2R, t = pitchDeg * D2R;
  const f = { x: Math.sin(y) * Math.cos(t), y: Math.sin(t), z: -Math.cos(y) * Math.cos(t) };
  const r = { x: Math.cos(y), y: 0, z: Math.sin(y) };
  const u = { x: r.y * f.z - r.z * f.y, y: r.z * f.x - r.x * f.z, z: r.x * f.y - r.y * f.x }; // r x f
  const d = { x: p.x - e.x, y: p.y - e.y, z: p.z - e.z };
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  // up must point up: flip if r x f came out downward
  const up = u.y < 0 ? { x: -u.x, y: -u.y, z: -u.z } : u;
  return { x: dot(d, r), y: dot(d, up), z: -dot(d, f) };
}
const eye = { x: 0, y: 150, z: 0 }; // at the foul line
const dots = { x: 0, y: 0, z: -213.36 };

// ---- in view at the working look, out of view when turned away
check("28 down: the dots row is in view", O.inView(toCam(eye, 0, -28, dots)) && !O.arrowOn(false, toCam(eye, 0, -28, dots)));
check("level look: the dots row is below the frame", !O.inView(toCam(eye, 0, 0, dots)) && O.arrowOn(false, toCam(eye, 0, 0, dots)));
check("40 right, 28 down: out", O.arrowOn(false, toCam(eye, 40, -28, dots)));
check("behind (yaw 180): out", O.arrowOn(false, toCam(eye, 180, -28, dots)));
check("NaN pose: no arrow", O.arrowOn(false, { x: NaN, y: 0, z: -1 }) === false && O.arrowOn(true, { x: 0, y: NaN, z: -1 }) === false);
// the frame edge, by own angles: the dots row is 35.1 deg below level from here
const dep = Math.atan2(150, 213.36) / D2R;
for (let pitch = -70; pitch <= 10; pitch += 0.5) {
  const want = Math.abs(-dep - pitch) <= FV / 2; // straight ahead: inside iff within half the frame's height
  check(`pitch ${pitch}: in view = own rule`, O.inView(toCam(eye, 0, pitch, dots)) === want);
}
// hysteresis: 1 deg inside the edge -> stays up if it was up, stays down if it was down; 3 deg inside -> down
const edgePitch = -dep + FV / 2; // dots row exactly on the frame's bottom edge
const inside1 = toCam(eye, 0, edgePitch - 1, dots), inside3 = toCam(eye, 0, edgePitch - 3, dots), outside1 = toCam(eye, 0, edgePitch + 1, dots);
check("1 deg outside: up", O.arrowOn(false, outside1) && O.arrowOn(true, outside1));
check("1 deg inside: keeps its state", O.arrowOn(true, inside1) === true && O.arrowOn(false, inside1) === false);
check("3 deg inside: down", O.arrowOn(true, inside3) === false && O.arrowOn(false, inside3) === false);

// ---- where it sits and points
const halfW = Math.tan(FH / 2 * D2R) * 100, halfH = Math.tan(FV / 2 * D2R) * 100;
function onEdge(p) {
  const atX = Math.abs(Math.abs(p.x) - (halfW - 5)) < 1e-6, atY = Math.abs(Math.abs(p.y) - (halfH - 5)) < 1e-6;
  return (atX || atY) && Math.abs(p.x) <= halfW - 5 + 1e-6 && Math.abs(p.y) <= halfH - 5 + 1e-6 && p.z === -100;
}
const cases = [
  ["level look: points down, bottom edge", 0, 0, (p) => Math.abs(p.angleDeg + 90) < 1e-6 && p.y < 0 && Math.abs(p.x) < 1e-6],
  ["40 right: points left, left edge", 40, -28, (p) => Math.abs(Math.abs(p.angleDeg) - 180) < 25 && p.x < 0 && Math.abs(p.x + (halfW - 5)) < 1e-6],
  ["40 left: points right, right edge", -40, -28, (p) => Math.abs(p.angleDeg) < 25 && p.x > 0 && Math.abs(p.x - (halfW - 5)) < 1e-6],
  ["looking straight down past it (80 down): points up", 0, -80, (p) => Math.abs(p.angleDeg - 90) < 1e-6 && p.y > 0],
  ["turned 150 right (the target is behind, on the left): straight left, mid-height of the left edge", 150, -28, (p) => Math.abs(Math.abs(p.angleDeg) - 180) < 1e-9 && p.y === 0 && Math.abs(p.x + (halfW - 5)) < 1e-6],
  ["turned 150 left (behind, on the right): straight right", -150, -28, (p) => p.angleDeg === 0 && p.y === 0 && Math.abs(p.x - (halfW - 5)) < 1e-6],
  ["facing away from the pins, looking down: sideways, never down", 179, -28, (p) => p.y === 0 && Math.abs(Math.abs(p.angleDeg) - 180) < 1e-9],
];
for (const [name, yaw, pitch, ok] of cases) {
  const c = toCam(eye, yaw, pitch, dots);
  const p = O.arrowPlace(c);
  check(name, ok(p) && onEdge(p), JSON.stringify(p));
}
// turning right puts the target on the left: the arrow is on the side the target is on, for every yaw
for (let yaw = -175; yaw <= 175; yaw += 5) {
  const c = toCam(eye, yaw, -28, dots);
  if (O.inView(c)) continue;
  const p = O.arrowPlace(c);
  check(`yaw ${yaw}: on the frame's edge`, onEdge(p), JSON.stringify(p));
  if (Math.abs(yaw) > 20 && Math.abs(yaw) < 160) check(`yaw ${yaw}: on the target's side`, Math.sign(p.x) === -Math.sign(yaw), `${p.x}`);
  // the arrow points away from the view's centre, along its own position
  const a = Math.atan2(p.y, p.x) / D2R;
  check(`yaw ${yaw}: points outward`, Math.abs(((a - p.angleDeg + 540) % 360) - 180) < 1e-6);
  // in front of the eye: the arrow lies on the screen line from the centre to the target
  if (c.z < 0) check(`yaw ${yaw}: on the line to the target`, Math.abs(p.x * (c.y / -c.z) - p.y * (c.x / -c.z)) < 1e-6);
}
check("straight behind and level: a fixed direction (right)", (() => { const p = O.arrowPlace({ x: 0, y: 0, z: 50 }); return p.angleDeg === 0 && onEdge(p); })());

// ---- the target and which results have one
const drift = Roll.computeRoll("R", [10], 31, 20, 28);
const made = Roll.computeRoll("R", [10], 31, 20, 31);
check("C219-like drift is a miss with marks", drift.label === "DRIFT" && O.hasMarks(drift) === true);
check("a make has no marks, null has none", made.label === "MADE" && O.hasMarks(made) === false && O.hasMarks(null) === false);
const W = 41.5 * 2.54, BW = W / 39, xOf = (b) => W / 2 - (b - 0.5) * BW;
const t = O.revealTarget(drift);
check("target: the dots row, mid-way between the start and foul boards", Math.abs(t.x - (xOf(31) + xOf(28)) / 2) < 1e-9 && t.y === 0 && Math.abs(t.z + 213.36) < 1e-9, JSON.stringify(t));
const tl = O.revealTarget(Roll.computeRoll("L", [7], 31, 20, 28));
check("left-hander: mirrored x", Math.abs(tl.x + t.x) < 1e-9);

// ---- the mesh
const m = O.arrowHeadMesh();
check("mesh: 4 vertices, 2 triangles, 4.5 x 4.5 cm, tip at +x", m.verts.length === 32 && m.indices.length === 6 && m.verts[0] === 2.25 && m.verts[8] === -2.25 && m.verts[9] === 2.25);
check("arrow is 2.6 deg long at 100 cm", Math.abs(Math.atan2(O.ARROW_LEN_CM, O.ARROW_DIST_CM) / D2R - 2.58) < 0.05);

console.log(`off_view: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/lane_meshes.test.mjs -> exit 0 = pass. Checks LaneMeshes.ts data:
// valid indices, UInt16-safe sizes, floor triangles face up, marks sit where
// LaneLayout says, pin size is real size.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const M = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneMeshes.ts"));
const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));
const F = M.FLOATS_PER_VERTEX;
let n = 0;
let bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const near = (a, b, t = 1e-6) => Math.abs(a - b) <= t;
const v = (m, i) => ({ x: m.verts[i * F], y: m.verts[i * F + 1], z: m.verts[i * F + 2] });

function triNormalsY(m) {
  const ys = [];
  for (let t = 0; t < m.indices.length; t += 3) {
    const a = v(m, m.indices[t]), b = v(m, m.indices[t + 1]), c = v(m, m.indices[t + 2]);
    const ux = b.x - a.x, uz = b.z - a.z, wx = c.x - a.x, wz = c.z - a.z;
    ys.push(uz * wx - ux * wz); // y of (b-a) x (c-a)
  }
  return ys;
}

const meshes = { wood: M.woodMesh(), gutter: M.gutterMesh(), boardLines: M.boardLineMesh(), foul: M.foulLineMesh(), marks: M.marksMesh(), pin: M.pinMesh(), pine: M.pineMesh() };
for (const [name, m] of Object.entries(meshes)) {
  const s = M.meshStats(m);
  check(`${name} vertex data whole`, m.verts.length % F === 0);
  check(`${name} fits UInt16`, s.vertices < 65536, s.vertices);
  check(`${name} indices valid`, m.indices.every((i) => Number.isInteger(i) && i >= 0 && i < s.vertices));
  check(`${name} triangles whole`, m.indices.length % 3 === 0);
  console.log(`info: ${name} ${s.vertices} vertices, ${s.triangles} triangles, y ${s.minY.toFixed(2)}..${s.maxY.toFixed(2)}`);
  if (name !== "pin") check(`${name} all faces up`, triNormalsY(m).every((y) => y > 0));
}
// wood covers foul line to deck end, approach 457.2 + extra
{
  const zs = []; for (let i = 0; i < M.meshStats(meshes.wood).vertices; i++) zs.push(v(meshes.wood, i).z);
  check("wood reaches the deck end", near(Math.min(...zs), -L.LANE_END_DIST_CM));
  check("approach covers both dot rows", Math.max(...zs) >= 457.2);
}
// 40 board edge lines (39 boards), each one quad
check("40 board-edge lines", M.meshStats(meshes.boardLines).triangles === 80);
// marks: 10 lane dots + 14 approach dots (13 verts each) + 7 arrows (3 verts each)
check("marks vertex count", M.meshStats(meshes.marks).vertices === 24 * 13 + 7 * 3, M.meshStats(meshes.marks).vertices);
// arrows: tips exactly on the arrow line, centred on their boards
{
  const m = meshes.marks; const start = 24 * 13;
  for (let k = 0; k < 7; k++) {
    const tip = v(m, start + k * 3 + 2);
    check(`arrow ${k} tip at 457.2`, near(tip.z, -457.2));
    check(`arrow ${k} on board ${L.ARROW_BOARDS[k]}`, near(L.xToBoard(tip.x, "R"), L.ARROW_BOARDS[k]));
  }
  for (let k = 0; k < 10; k++) {
    const c = v(m, k * 13);
    check(`lane dot ${k}`, near(c.z, -213.36) && near(L.xToBoard(c.x, "R"), L.LANE_DOT_BOARDS[k]));
  }
}
// pin: real size
{
  const s = M.meshStats(meshes.pin);
  check("pin 38.1 cm tall", near(s.maxY, 38.1) && near(s.minY, 0));
  let maxR = 0; for (let i = 0; i < s.vertices; i++) { const p = v(meshes.pin, i); maxR = Math.max(maxR, Math.hypot(p.x, p.z)); }
  check("pin 4.766 in at the belly", near(2 * maxR, 4.766 * 2.54, 1e-6), 2 * maxR);
}
// ---- session 8: the pine (the lane's darker middle) and its splices
{
  const p = M.pineMesh();
  const FT = 30.48, W = 41.5 * 2.54, BW = W / 39;
  check("pine: one strip per board", p.verts.length / F === 39 * 4 && p.indices.length === 39 * 6);
  check("pine: faces up", triNormalsY(p).every((y) => y > 0));
  let minX = 1e9, maxX = -1e9, nearOdd = null, nearEven = null, farOdd = null, farEven = null;
  for (let b = 1; b <= 39; b++) {
    const q = [0, 1, 2, 3].map((k) => v(p, (b - 1) * 4 + k));
    const xs = q.map((t) => t.x), zs = q.map((t) => t.z);
    minX = Math.min(minX, ...xs); maxX = Math.max(maxX, ...xs);
    // own: board b's edges for a right-hander
    const x1 = W / 2 - (b - 1) * BW, x0 = W / 2 - b * BW;
    check(`pine board ${b}: exactly the board's width`, near(Math.min(...xs), x0, 1e-6) && near(Math.max(...xs), x1, 1e-6));
    const near_ = -Math.max(...zs), far_ = -Math.min(...zs);
    if (b % 2) { nearOdd = near_; farOdd = far_; } else { nearEven = near_; farEven = far_; }
    check(`pine board ${b}: lifted 0.02 cm, under the board lines`, q.every((t) => near(t.y, 0.02)) && 0.02 < M.Y_BOARD_LINES);
  }
  check("pine: the lane's full width, not the gutters", near(minX, -W / 2, 1e-6) && near(maxX, W / 2, 1e-6));
  check("near splice at 16 ft, alternate boards 15 cm later", near(nearOdd, 16 * FT, 1e-6) && near(nearEven, 16 * FT + 15, 1e-6), `${nearOdd} ${nearEven}`);
  check("far splice 2 ft before the head pin, alternate boards 15 cm later", near(farOdd, 60 * FT - 2 * FT, 1e-6) && near(farEven, 58 * FT + 15, 1e-6), `${farOdd} ${farEven}`);
  check("the pine starts past the arrows and past the target ring's far edge (477 cm)", nearOdd > 15 * FT && nearOdd > 15 * FT + (5.6 * BW * 2.6) / 2);
  check("the pin deck (head pin to the last row) is maple", farEven < 60 * FT - 30);
}

console.log(`lane_meshes: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

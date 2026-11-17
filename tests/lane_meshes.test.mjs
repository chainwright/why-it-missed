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

const meshes = { wood: M.woodMesh(), gutter: M.gutterMesh(), boardLines: M.boardLineMesh(), foul: M.foulLineMesh(), marks: M.marksMesh(), pin: M.pinMesh() };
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
console.log(`lane_meshes: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

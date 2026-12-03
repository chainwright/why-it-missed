// node tests/centre_meshes.test.mjs -> exit 0 = pass. Lane/CentreMeshes.ts: the stand-in centre around the
// lane (session 11). Scenery, so what is checked is that it is sound mesh data, that it is light, that it
// stays out of the lane's and the bowler's way, and that THE LANE ITSELF IS UNCHANGED (a fingerprint of the
// lane's own meshes, taken on commit 9388ab8 before the centre existed).
import "./ts_hooks.mjs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { ROOT } from "./case_runner.mjs";

const C = await import(join(ROOT, "Assets", "Scripts", "Lane", "CentreMeshes.ts"));
const M = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneMeshes.ts"));
const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const F = 8;

// ---- the lane's measured geometry is untouched
const laneData = [M.gutterMesh(), M.woodMesh(), M.pineMesh(), M.boardLineMesh(), M.foulLineMesh(), M.marksMesh(), M.pinMesh()];
const laneHash = createHash("sha256").update(JSON.stringify(laneData)).digest("hex");
const laneNums = [L.LANE_WIDTH_CM, L.BOARD_COUNT, L.BOARD_W_CM, L.APPROACH_LEN_CM, L.ARROWS_DIST_CM, L.LANE_DOTS_DIST_CM, L.HEAD_PIN_DIST_CM, L.LANE_END_DIST_CM, L.GUTTER_W_CM, L.PIN_HEIGHT_CM, L.PIN_DIAM_CM, L.BALL_DIAM_CM];
const numsHash = createHash("sha256").update(JSON.stringify(laneNums)).digest("hex");
const LANE_HASH = "7125cd117d7d40f5e917eda7ef5a4ed573302358fa90ce62384eaa504cf5ae3c", NUMS_HASH = "f5e5a3e712fb5d85abbf4f0008e6ca9c9ee7e177345e406bf9ba4abb3ded910d";
check("the lane's seven meshes are byte for byte those of commit 9388ab8", laneHash === LANE_HASH, laneHash);
check("the lane's twelve lengths are those of commit 9388ab8", numsHash === NUMS_HASH, numsHash);

// ---- sound, light mesh data
const parts = C.centreParts();
const names = parts.map((p) => p.name);
check("20 parts, each named once", parts.length === 20 && new Set(names).size === 20, names.join(", "));
check("centrePartNames is the same list", JSON.stringify(C.centrePartNames()) === JSON.stringify(names));
let verts = 0, tris = 0;
for (const p of parts) {
  const m = p.mesh, nv = m.verts.length / F;
  verts += nv;
  tris += m.indices.length / 3;
  check(`${p.name}: whole vertex data, valid indices, whole triangles`, m.verts.length % F === 0 && nv > 0 && nv < 65536 && m.indices.length % 3 === 0 && m.indices.every((i) => Number.isInteger(i) && i >= 0 && i < nv));
  check(`${p.name}: every number finite`, m.verts.every((x) => Number.isFinite(x)));
  check(`${p.name}: an opaque colour, nothing brighter than the lane's own pins`, p.rgba.length === 4 && p.rgba[3] === 1 && p.rgba.slice(0, 3).every((c) => c >= 0 && c <= 0.92));
  // no triangle without area
  let flat = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const a = m.indices[t] * F, b = m.indices[t + 1] * F, c = m.indices[t + 2] * F;
    const u = [m.verts[b] - m.verts[a], m.verts[b + 1] - m.verts[a + 1], m.verts[b + 2] - m.verts[a + 2]];
    const w = [m.verts[c] - m.verts[a], m.verts[c + 1] - m.verts[a + 1], m.verts[c + 2] - m.verts[a + 2]];
    const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(cr[0], cr[1], cr[2]) < 1e-6) flat++;
  }
  // a sphere's pole triangles are points on purpose; nothing else may be flat
  check(`${p.name}: no flat triangles`, flat === 0 || p.name.indexOf("Ball") === 0 || p.name === "Pins", String(flat));
}
console.log(`info: ${parts.length} parts, ${verts} vertices, ${tris} triangles`);
check("light: under 4,000 vertices and 6,000 triangles in all", verts < 4000 && tris < 6000, `${verts} ${tris}`);

// ---- own numbers: where things may be
const LANE_HALF = 41.5 * 2.54 / 2, GUTTER = 9.25 * 2.54, STRIP = LANE_HALF + GUTTER; // 52.705, 23.495, 76.2
const END = 60 * 12 * 2.54 + 34.1875 * 2.54, BACK = 15 * 12 * 2.54 + 45; // 1915.64, 502.2
const all = [];
for (const p of parts) for (let i = 0; i < p.mesh.verts.length; i += F) all.push({ part: p.name, x: p.mesh.verts[i], y: p.mesh.verts[i + 1], z: p.mesh.verts[i + 2] });
// (a) nothing of the centre on this lane, its gutters or its approach, or in the air over them below 60 cm
const intr = all.filter((q) => Math.abs(q.x) < 62 && q.y < 60 - 1e-9 && q.z > -END - 1e-6 && q.z < BACK - 1e-6);
check("no vertex within 62 cm of the centre line below 60 cm, from the deck's end to the approach's back", intr.length === 0, JSON.stringify(intr.slice(0, 3)));
// boxes that span the lane (edges, not vertices, could cross it): by name, only the masking unit, its trim, the pit, the carpet and the settee are that wide
for (const p of parts) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < p.mesh.verts.length; i += F) { x0 = Math.min(x0, p.mesh.verts[i]); x1 = Math.max(x1, p.mesh.verts[i]); y0 = Math.min(y0, p.mesh.verts[i + 1]); z0 = Math.min(z0, p.mesh.verts[i + 2]); z1 = Math.max(z1, p.mesh.verts[i + 2]); }
  const hue = p.name.split(" ")[0];
  if (hue === "Mask" || hue === "Trim") check(`${p.name}: above 60 cm, in front of the head pin`, y0 >= 60 - 1e-9 && z1 <= -(60 * 12 * 2.54 - 40) + 1e-6 && z0 >= -(60 * 12 * 2.54 - 30) - 1e-6, `${y0} ${z0} ${z1}`);
  else if (hue === "Pit") check("Pit: behind the deck's end", z1 < -END - 30);
  else if (hue === "Carpet" || hue === "Settee") check(`${p.name}: behind the approach`, z0 >= BACK - 1e-6, String(z0));
  else {
    // everything else is in two mirrored halves or on the right: no triangle may cross the lane's strip
    let cross = 0;
    for (let t = 0; t < p.mesh.indices.length; t += 3) {
      const xs = [0, 1, 2].map((k) => p.mesh.verts[p.mesh.indices[t + k] * F]);
      if (Math.min(...xs) < 62 && Math.max(...xs) > -62) cross++;
    }
    check(`${p.name}: no triangle over this lane`, cross === 0, String(cross));
  }
}
check("the ball return is the nearest thing: 62.09 cm from the centre line, 9.4 cm outside the lane's edge", Math.abs(C.CLEAR_HALF_W_CM - 62.09) < 0.01 && Math.abs(Math.min(...all.filter((q) => q.y < 60 && q.z < BACK - 1e-6 && q.z > -END).map((q) => Math.abs(q.x))) - C.CLEAR_HALF_W_CM) < 1e-6);
// (b) the masking unit never hides a pin: from every standing eye on the approach (150 cm up, anywhere across
// the approach, from the foul line to its back, and from behind the settee) the sight line to the top of each
// of this lane's pins passes under the unit's bottom edge at its front face
{
  let worst = 0;
  const front = 60 * 12 * 2.54 - 40;
  for (const ez of [0, 100, 215, 430, 502, 720, 800]) for (const ex of [-76, -30, 0, 30, 76]) for (let pin = 1; pin <= 10; pin++) {
    const q = L.pinPos(pin);
    const t = (front + ez) / (-q.z + ez); // fraction of the way from the eye to the pin where the line passes the front face
    const yAt = 150 + (38.1 - 150) * t;
    worst = Math.max(worst, yAt);
  }
  check("sight lines to every pin top pass under the masking unit (bottom 60 cm)", worst < 60 - 5, worst.toFixed(1));
  console.log(`info: highest sight line to a pin top at the masking unit's front: ${worst.toFixed(1)} cm (its bottom edge: 60 cm)`);
}
// (c) the neighbour lanes repeat this lane: same width, 67 in (170.18 cm) to each side, same length
{
  const pine = parts.find((p) => p.name === "Pine").mesh;
  const xs = [], zs = [];
  for (let i = 0; i < pine.verts.length; i += F) { xs.push(pine.verts[i]); zs.push(pine.verts[i + 2]); }
  const right = xs.filter((x) => x > 0), left = xs.filter((x) => x < 0);
  check("neighbour lanes 105.41 cm wide, centred 170.18 cm each side", Math.abs(Math.max(...right) - Math.min(...right) - 105.41) < 0.01 && Math.abs((Math.max(...right) + Math.min(...right)) / 2 - 170.18) < 0.01 && Math.abs((Math.max(...left) + Math.min(...left)) / 2 + 170.18) < 0.01);
  check("neighbour pine from 16 ft to 2 ft before the head pin", Math.abs(Math.max(...zs) + 487.68) < 0.01 && Math.abs(Math.min(...zs) + (1828.8 - 60.96)) < 0.01);
  const pins = parts.find((p) => p.name === "Pins").mesh;
  let px0 = Infinity, px1 = -Infinity, py1 = -Infinity;
  for (let i = 0; i < pins.verts.length; i += F) { px0 = Math.min(px0, pins.verts[i]); px1 = Math.max(px1, pins.verts[i]); py1 = Math.max(py1, pins.verts[i + 1]); }
  check("two full racks, real pin height, none on this lane", pins.verts.length / F === 20 * (9 * 14 + 1) && Math.abs(py1 - 38.1) < 1e-6 && px0 < -100 && px1 > 100);
}
// (d) where the furniture is
const sides = (hue) => all.filter((q) => q.part.indexOf(hue) === 0);
{
  const st = sides("Settee");
  check("settee: 160 cm wide, left of the lane's line (70 to 230 cm), seat 42 cm, back 86 cm, 108 to 163 cm behind the approach's end", Math.abs(Math.max(...st.map((q) => q.x)) + 70) < 1e-9 && Math.abs(Math.min(...st.map((q) => q.x)) + 230) < 1e-9 && Math.abs(Math.max(...st.map((q) => q.y)) - 86) < 1e-9 && Math.abs(Math.min(...st.map((q) => q.z)) - 610) < 1e-9 && Math.abs(Math.max(...st.map((q) => q.z)) - 665) < 1e-9);
  const balls = sides("Ball");
  check("three balls of real size on the rack, right of the approach", Math.abs(Math.max(...balls.map((q) => q.y)) - (40 + 21.59)) < 0.01 && Math.min(...balls.map((q) => q.x)) > 62 && balls.length === 3 * 9 * 13);
  const mask = sides("Mask");
  check("masking unit across the three lanes (528 cm), 66 to 230 cm up", Math.abs(Math.max(...mask.map((q) => q.x)) - Math.min(...mask.map((q) => q.x)) - 2 * C.CENTRE_HALF_W_CM) < 1e-9 && Math.abs(2 * C.CENTRE_HALF_W_CM - 528.32) < 0.01 && Math.min(...mask.map((q) => q.y)) === 66 && Math.max(...mask.map((q) => q.y)) === 230);
}

// (e) draw order: what can stand in front of a flat mark is drawn after the marks; own list by name
{
  const standing = parts.filter((p) => p.standing).map((p) => p.name).join(",");
  check("standing furniture: the neighbours' pins, caps and ball return, balls, settee", standing === "Pins,Grey top,Grey front,Grey side,Ball A,Ball B,Settee top,Settee front,Settee side", standing);
  // everything else lies on the floor (within 0.7 cm of it), or is the masking unit / pit at the far end
  for (const p of parts.filter((q) => !q.standing)) {
    let y1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < p.mesh.verts.length; i += F) { y1 = Math.max(y1, p.mesh.verts[i + 1]); z1 = Math.max(z1, p.mesh.verts[i + 2]); }
    check(`${p.name}: flat on the floor, or beyond the head pin's row less 40 cm`, y1 <= 0.7 || z1 <= -1788.8 + 1e-6, `${y1} ${z1}`);
  }
}

console.log(`centre_meshes: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

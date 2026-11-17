// node tests/lane_layout.test.mjs  -> exit 0 = all checks pass. No dependencies.
// Checks Assets/Scripts/Lane/LaneLayout.ts against the port's geometry.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, SPARE_DIR } from "./case_runner.mjs";

const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));
const G = await import(join(SPARE_DIR, "SpareGeometry.ts"));

let n = 0;
let bad = 0;
function check(name, cond, detail = "") {
  n++;
  if (!cond) {
    bad++;
    console.log(`FAIL ${name} ${detail}`);
  }
}
const near = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

// constants from the reference
check("lane width 105.41 cm", near(L.LANE_WIDTH_CM, 105.41, 1e-9), L.LANE_WIDTH_CM);
check("39 boards", L.BOARD_COUNT === 39);
check("board width 2.7028 cm", near(L.BOARD_W_CM, 105.41 / 39), L.BOARD_W_CM);
check("approach 457.2", near(L.APPROACH_LEN_CM, 457.2));
check("arrows 457.2 = port ARROW_Y", near(L.ARROWS_DIST_CM, G.ARROW_Y * 2.54) && near(L.ARROWS_DIST_CM, 457.2));
check("head pin 1828.8", near(L.HEAD_PIN_DIST_CM, 1828.8));
check("pin 38.1 tall", near(L.PIN_HEIGHT_CM, 38.1));
check("ball 8.5 in", near(L.BALL_DIAM_CM, 8.5 * 2.54));

// pins equal the port's pin_xy, in cm, in the lane frame
for (let p = 1; p <= 10; p++) {
  const [xin, yin] = G.pin_xy(p);
  const pos = L.pinPos(p);
  check(`pin ${p} x`, near((L.HALF_W_CM - pos.x) / 2.54, xin, 1e-9), `${pos.x}`);
  check(`pin ${p} z`, near(-pos.z / 2.54, yin, 1e-9), `${pos.z}`);
  // the pin's board as the port computes it, read back through the lane frame (RH)
  check(`pin ${p} board`, near(L.xToBoard(pos.x, "R"), G.pin_board(p), 1e-9));
}
check("head pin at lane centre", near(L.pinPos(1).x, 0, 1e-9) && near(L.pinPos(1).z, -1828.8, 1e-9));
check("10 pin on the right (+X), 7 on the left", L.pinPos(10).x > 0 && L.pinPos(7).x < 0);
check("pin rows 10.39 in apart", near(L.pinPos(2).z - L.pinPos(1).z, -G.ROW_DY * 2.54, 1e-9) && near(G.ROW_DY, 10.392304845413264, 1e-12));

// boards
for (const h of ["R", "L"]) {
  check(`${h}: board 20 is the centre line`, near(L.boardToX(20, h), 0, 1e-9), L.boardToX(20, h));
}
check("R: board 1's outer edge is the RIGHT gutter", near(L.boardToX(0.5, "R"), L.HALF_W_CM, 1e-9));
check("R: board 39's outer edge is the LEFT gutter", near(L.boardToX(39.5, "R"), -L.HALF_W_CM, 1e-9));
check("L: board 1's outer edge is the LEFT gutter", near(L.boardToX(0.5, "L"), -L.HALF_W_CM, 1e-9));
check("L: board 39's outer edge is the RIGHT gutter", near(L.boardToX(39.5, "L"), L.HALF_W_CM, 1e-9));
for (let b = 0.5; b <= 39.5; b += 0.25) {
  check(`mirror ${b}`, near(L.boardToX(b, "L"), -L.boardToX(b, "R"), 1e-9));
  for (const h of ["R", "L"]) check(`round trip ${h} ${b}`, near(L.xToBoard(L.boardToX(b, h), h), b, 1e-9));
  // agrees with the port's board_to_x (inches from that hand's gutter)
  check(`port board_to_x ${b}`, near((L.HALF_W_CM - L.boardToX(b, "R")) / 2.54, G.board_to_x(b), 1e-9));
}
check("R board 31 is left of centre", L.boardToX(31, "R") < 0);

// floor-projected aim at the arrows
const at = (board, behind) => ({ x: L.boardToX(board, "R"), y: 160, z: behind });
{
  // from board 31, 430 cm behind the foul line, look straight at board 20 at the arrows
  const p = at(31, 430);
  const target = { x: L.boardToX(20, "R"), y: 0, z: -457.2 };
  const v = { x: target.x - p.x, y: target.y - p.y, z: target.z - p.z };
  check("aim at board 20 reads 20", near(L.aimBoardAtArrows(p, v, "R"), 20, 1e-9), L.aimBoardAtArrows(p, v, "R"));
  // pitch does not matter: the heading is projected on the floor
  const v2 = { x: v.x, y: v.y * 5 - 300, z: v.z };
  check("aim ignores pitch", near(L.aimBoardAtArrows(p, v2, "R"), 20, 1e-9));
  check("looking back -> NaN", Number.isNaN(L.aimBoardAtArrows(p, { x: 0, y: 0, z: 1 }, "R")));
  check("looking sideways -> NaN", Number.isNaN(L.aimBoardAtArrows(p, { x: 1, y: 0, z: 0 }, "R")));
  check("past the arrows -> NaN", Number.isNaN(L.aimBoardAtArrows({ x: 0, y: 0, z: -500 }, { x: 0, y: 0, z: -1 }, "R")));
  // straight down the lane from board 14.5 reads 14.5 at the arrows
  check("straight ahead keeps the board", near(L.aimBoardAtArrows(at(14.5, 300), { x: 0, y: -0.4, z: -1 }, "R"), 14.5, 1e-9));
  // LH: the same physical aim reads the mirrored board
  const ph = { x: L.boardToX(31, "L"), y: 160, z: 430 };
  const th = { x: L.boardToX(15, "L"), y: 0, z: -457.2 };
  check("LH aim reads its own numbering", near(L.aimBoardAtArrows(ph, { x: th.x - ph.x, y: -160, z: th.z - ph.z }, "L"), 15, 1e-9));
}
check("distance to foul line positive behind", L.distanceToFoulLine({ x: 0, y: 0, z: 430 }) === 430);
check("board under point", near(L.boardUnderPoint({ x: L.boardToX(26, "R"), y: 0, z: 100 }, "R"), 26, 1e-9));

// the stagger claim in LaneLayout's comment: an arrow 30 cm nearer, from board 31 at 430 cm behind
{
  const p = at(31, 430);
  const nearArrow = { x: L.boardToX(15, "R"), z: -427.2 };
  const read = L.aimBoardAtArrows(p, { x: nearArrow.x - p.x, y: 0, z: nearArrow.z - p.z }, "R");
  check("V-stagger error about 0.6 board", Math.abs(read - 15) > 0.5 && Math.abs(read - 15) < 0.65, `${read}`);
  console.log(`info: aiming at board 15 drawn 30 cm nearer reads ${read.toFixed(3)} at 457.2 cm`);
}

console.log(`lane_layout: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

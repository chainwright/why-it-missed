// node tests/spare_roll.test.mjs -> exit 0 = pass. Spare/SpareRoll.ts on all
// 776 cases: the label equals the case's lens_says, the sentence equals the
// port's sentence, the pins left standing equal the test's OWN contact
// computation (written here from the brief's numbers, not the port), the
// path's endpoints are foul - 6 at the line and the aim at the arrows.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, loadCases } from "./case_runner.mjs";

const SR = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
const SC = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareCauses.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; if (bad < 20) console.log(`FAIL ${name} ${d}`); } };
const leaveOf = (s) => s.split("-").map(Number).sort((a, b) => a - b);

// own geometry, inches, right-hander's numbering (x from the right edge)
const W = 41.5, BW = W / 39, HEAD_Y = 720, ROW = 12 * Math.sqrt(3) / 2, R = (8.5 + 4.766) / 2;
const LAT = { 1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18 };
const ROWN = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3 };
const MIR = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };
const bx = (b) => (b - 0.5) * BW;
function ownTouched(lay, aim, rhPin) {
  const x0 = bx(lay), k = (bx(aim) - x0) / 180;
  const px = bx(20) + LAT[rhPin], py = HEAD_Y + ROWN[rhPin] * ROW;
  const d = Math.abs(px - (x0 + k * py)) / Math.sqrt(1 + k * k);
  const yc = Math.min(Math.max((py + k * (px - x0)) / (1 + k * k), 0), py);
  const inLane = (x) => x >= 0 && x <= W;
  return d <= R && inLane(x0) && inLane(x0 + k * yc);
}

const cases = loadCases();
let gutters = 0, lefties = 0, made = 0, doubles = 0, singular = 0;
for (const c of cases) {
  const leave = leaveOf(c.leave);
  const r = SR.computeRoll(c.hand, leave, c.start, c.aim, c.foul, { expectedDrift: c.expected_drift, reportedMade: c.reported_made });
  check(`${c.id} label`, r.label === c.lens_says, `${r.label} vs ${c.lens_says}`);
  check(`${c.id} sentence`, r.sentence === SC.spoken(SC.sentence(r.diagnosis, c.hand)));
  check(`${c.id} no "1 boards"`, !/\b1 boards\b/.test(r.sentence), r.sentence);
  if (/\b1 boards\b/.test(SC.sentence(r.diagnosis, c.hand))) singular++;
  const rh = leaveOf(c.rh_equivalent);
  const ownStandRh = rh.filter((p) => !ownTouched(c.foul - 6, c.aim, p));
  const ownStand = ownStandRh.map((p) => (c.hand === "L" ? MIR[p] : p)).sort((a, b) => a - b);
  check(`${c.id} standing`, r.standing.join("-") === ownStand.join("-"), `${r.standing} vs ${ownStand}`);
  check(`${c.id} made = nothing standing (geometry)`, r.made === (ownStand.length === 0));
  check(`${c.id} laydown`, r.laydown === c.foul - 6);
  check(`${c.id} path at the line`, Math.abs(SR.ballBoardAt(r.laydown, c.aim, 0) - (c.foul - 6)) < 1e-9);
  check(`${c.id} path at the arrows`, Math.abs(SR.ballBoardAt(r.laydown, c.aim, 180 * 2.54) - c.aim) < 1e-9);
  if (isFinite(r.gutterDistCm)) {
    gutters++;
    const b = SR.ballBoardAt(r.laydown, c.aim, r.gutterDistCm);
    check(`${c.id} gutter point on the lane edge`, Math.abs(b - 0.5) < 1e-6 || Math.abs(b - 39.5) < 1e-6 || r.gutterDistCm === 0, b);
  }
  if (c.hand === "L") lefties++;
  if (r.made) made++;
  if (leave.length === 2) doubles++;
  for (const p of r.pins) check(`${c.id} reach time`, p.reachS >= 0 && p.reachS <= SR.ROLL_S + 1e-9 && Math.abs(p.reachS - p.reachDistCm / (SR.ROLL_END_DIST_CM / SR.ROLL_S)) < 1e-9);
}
check("some gutter paths", gutters > 0, gutters);
check("ball distance clamps", SR.ballDistanceAt(-1) === 0 && Math.abs(SR.ballDistanceAt(9) - SR.ROLL_END_DIST_CM) < 1e-9);
check("roll end = back of the deck (60 ft + 34 3/16 in)", Math.abs(SR.ROLL_END_DIST_CM - (720 + 34.1875) * 2.54) < 1e-9);
console.log(`spare_roll: ${cases.length} cases (${lefties} left-handed, ${doubles} doubles, ${made} made by geometry, ${gutters} reach the gutter, ${singular} say "1 board"), ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/wim_flow.test.mjs -> exit 0 = pass. Flow/WimFlow.ts: the
// CHOOSING -> LOCKED machine, the readout rule, the plant hooks. Synthetic
// pose streams through the real LaneState.updateState.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, loadCases } from "./case_runner.mjs";

const F = await import(join(ROOT, "Assets", "Scripts", "Flow", "WimFlow.ts"));
const S = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneState.ts"));
const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));
const R = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRound.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const key = (l) => l.slice().sort((a, b) => a - b).join("-");

// own formulas (brief's literal numbers), not LaneLayout
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b, hand) => hand === "L" ? -W / 2 + (b - 0.5) * BW : W / 2 - (b - 0.5) * BW;
const boardOf = (x, hand) => hand === "L" ? (x + W / 2) / BW + 0.5 : (W / 2 - x) / BW + 0.5;
const yawTo = (xs, zs, xt) => Math.atan2(xt - xs, zs + 457.2) * 180 / Math.PI;
const view = (yawDeg, pitchDeg) => {
  const y = yawDeg * Math.PI / 180, p = pitchDeg * Math.PI / 180;
  return { x: Math.sin(y) * Math.cos(p), y: Math.sin(p), z: -Math.cos(y) * Math.cos(p) };
};

// ---- formatBoard / readout
check("format 31", F.formatBoard(31) === "31");
check("format 29.5", F.formatBoard(29.5) === "29.5");
check("format 29.74 -> 29.5", F.formatBoard(29.74) === "29.5");
check("format 29.76 -> 30", F.formatBoard(29.76) === "30");
check("format 14.26 -> 14.5", F.formatBoard(14.26) === "14.5");

function st(x, z, yaw = 0, t = 0, hand = "R") {
  const s = S.emptyState(hand);
  S.updateState(s, { x, y: 150, z }, view(yaw, -28), t);
  return s;
}
for (const [hand, b] of [["R", 31], ["R", 14.5], ["L", 31], ["L", 7.3], ["R", 1], ["L", 39]]) {
  const s = st(xOf(b, hand), 300, 0, 0, hand);
  const want = String(Math.round(boardOf(xOf(b, hand), hand) * 2) / 2);
  check(`readout ${hand} ${b}`, F.readoutText("CHOOSING", s) === want, F.readoutText("CHOOSING", s) + " vs " + want);
}
check("readout hidden off the lane (right)", F.readoutText("CHOOSING", st(W / 2 + 1, 300)) === "");
check("readout hidden off the lane (left)", F.readoutText("CHOOSING", st(-W / 2 - 1, 300)) === "");
check("readout hidden past the foul line", F.readoutText("CHOOSING", st(0, -5)) === "");
check("readout hidden when LOCKED", F.readoutText("LOCKED", st(0, 300)) === "");

// ---- flow: start state
const f = new F.WimFlow("R");
check("starts CHOOSING", f.state.phase === "CHOOSING");
check("round 1 leave 1 is the 10 pin", f.state.round === 1 && f.state.leaveIndex === 0 && key(f.state.leave) === "10" && f.state.leaveName === "10 pin");
check("no measured numbers yet", Number.isNaN(f.state.start) && Number.isNaN(f.state.aim) && f.state.tickCount === 0);
check("state carries no plan", !("stand" in f.state) && !("target" in f.state));
check("leaveChanged on first update", f.update(st(xOf(31, "R"), 430, 0, 0)).leaveChanged === true);
check("leaveChanged only once", f.update(st(xOf(31, "R"), 430, 0, 0.02)).leaveChanged === false);

// ---- dwell through the flow: hold 1.0 s at 45 fps-ish (22 ms) locks exactly once
function run(flow, poses) {
  const out = [];
  for (const p of poses) out.push({ step: flow.update(p.s), state: { ...flow.state } });
  return out;
}
{
  const fl = new F.WimFlow("R");
  const xs = xOf(31, "R"), yaw = yawTo(xs, 430, xOf(20, "R"));
  const poses = [];
  for (let k = 0; k <= 60; k++) poses.push({ s: st(xs, 430, yaw, 5 + k * 0.022) });
  const rs = run(fl, poses);
  const i = rs.findIndex((r) => r.step.justLocked);
  check("locks once", rs.filter((r) => r.step.justLocked).length === 1);
  check("locks at the first frame >= 1.0 s", i >= 0 && poses[i].s.time - 5 >= 1.0 - 1e-6 && poses[i - 1].s.time - 5 < 1.0, i);
  check("LOCKED after", rs[rs.length - 1].state.phase === "LOCKED");
  check("start 31", Math.abs(rs[i].state.start - 31) < 1e-6, rs[i].state.start);
  check("aim 20", Math.abs(rs[i].state.aim - 20) < 1e-6, rs[i].state.aim);
  check("tick count 1", rs[rs.length - 1].state.tickCount === 1);
  check("readout shows before, hidden on the lock frame", rs[i - 1].state.readout === "31" && rs[i].state.readout === "");
  // again() unlocks, keeps the leave
  fl.again();
  check("again -> CHOOSING, same leave", fl.state.phase === "CHOOSING" && key(fl.state.leave) === "10" && Number.isNaN(fl.state.start));
}
// 0.8 s then 5 cm step: no lock; readout still shows
{
  const fl = new F.WimFlow("R");
  const xs = xOf(31, "R"), yaw = yawTo(xs, 430, xOf(20, "R"));
  const poses = [];
  let t = 5;
  for (; t <= 5.8; t += 0.022) poses.push({ s: st(xs, 430, yaw, t) });
  for (let k = 0; k < 30; k++, t += 0.022) poses.push({ s: st(xs + 5, 430, yaw, t) });
  const rs = run(fl, poses.slice(0, poses.length - 15));
  check("0.8 s + step: no lock", rs.every((r) => r.state.phase === "CHOOSING"));
  check("0.8 s + step: readout shows", rs[rs.length - 1].state.readout !== "");
}
// near the foul line: never locks
{
  const fl = new F.WimFlow("R");
  const xs = xOf(31, "R");
  const poses = [];
  for (let k = 0; k <= 120; k++) poses.push({ s: st(xs, 140, yawTo(xs, 140, xOf(20, "R")), k * 0.022) });
  check("still at 140 cm: no lock", run(fl, poses).every((r) => r.state.phase === "CHOOSING"));
}
// heading away from the arrows: never locks
{
  const fl = new F.WimFlow("R");
  const poses = [];
  for (let k = 0; k <= 120; k++) poses.push({ s: st(xOf(31, "R"), 430, 120, k * 0.022) });
  check("heading away: no lock", run(fl, poses).every((r) => r.state.phase === "CHOOSING"));
}

// ---- rounds and hooks
{
  const fl = new F.WimFlow("R");
  const seen = [];
  for (let k = 0; k < 12; k++) { seen.push(`${fl.state.round}:${fl.state.leaveIndex}:${key(fl.state.rhLeave)}`); fl.nextLeave(); }
  const want = [...R.ROUND_1.map((l, i) => `1:${i}:${key(l)}`), ...R.ROUND_2.map((l, i) => `2:${i}:${key(l)}`)];
  check("nextLeave walks round 1 then round 2", JSON.stringify(seen) === JSON.stringify(want), seen.join(" "));
  fl.deal(1, 0);
  fl.setHand("L");
  check("left-hander gets the 7 pin for the 10", key(fl.state.leave) === "7" && key(fl.state.rhLeave) === "10" && fl.state.leaveName === "7 pin");
}
{
  const fl = new F.WimFlow("R");
  fl.plantLeave([6, 10], "R");
  check("plantLeave 6-10", key(fl.state.leave) === "6-10" && fl.state.leaveName === "6-10" && fl.state.round === 0 && fl.state.leaveIndex === -1);
  fl.plantLeave([7], "L");
  check("plantLeave L 7 -> rh 10", fl.state.hand === "L" && key(fl.state.rhLeave) === "10" && fl.state.leaveName === "7 pin");
  // a left-hander's lock reads the left-hand numbering
  const xs = xOf(31, "L"), yaw = yawTo(xs, 430, xOf(20, "L"));
  const poses = [];
  for (let k = 0; k <= 60; k++) poses.push({ s: st(xs, 430, yaw, k * 0.022, "L") });
  const rs = run(fl, poses);
  const i = rs.findIndex((r) => r.step.justLocked);
  check("L lock start 31 aim 20", i >= 0 && Math.abs(rs[i].state.start - 31) < 1e-6 && Math.abs(rs[i].state.aim - 20) < 1e-6);
  const cases = loadCases();
  let badCases = 0;
  for (const c of cases) {
    const p = fl.plantCase(c.id);
    if (!p || fl.state.plantedCase !== c.id || fl.state.hand !== c.hand || key(fl.state.leave) !== key(c.leave.split("-").map(Number)) ||
      key(fl.state.rhLeave) !== key(c.rh_equivalent.split("-").map(Number)) || p.start !== c.start || p.aim !== c.aim || fl.state.phase !== "CHOOSING") badCases++;
  }
  check("plantCase on all 776 cases sets hand, leave, CHOOSING", badCases === 0, badCases);
  check("plantCase unknown -> null", fl.plantCase("C999") === null);
}

console.log(`wim_flow: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

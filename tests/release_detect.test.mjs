// node tests/release_detect.test.mjs -> exit 0 = pass. Spare/ReleaseDetect.ts
// (stop at the foul line for 0.5 s releases once) and the flow's
// LOCKED -> ROLLING -> REVEAL steps (Flow/WimFlow.ts). Own numbers, not the module's.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const SCRIPTS = process.env.WIM_SCRIPTS || join(ROOT, "Assets", "Scripts");
const RD = await import(join(SCRIPTS, "Spare", "ReleaseDetect.ts"));
const F = await import(join(SCRIPTS, "Flow", "WimFlow.ts"));
const S = await import(join(SCRIPTS, "Lane", "LaneState.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b, hand) => hand === "L" ? -W / 2 + (b - 0.5) * BW : W / 2 - (b - 0.5) * BW;
const pose = (x, z, t, yaw = 0, on = true) => ({ t, x, z, headingDeg: yaw, onLaneWidth: on, aimBoard: 20 });

// ---- the detector alone, 45 fps-ish
const DT = 0.022;
function stopAt(z, secs, b = 34, hand = "R") {
  const d = new RD.ReleaseDetect(hand);
  const out = [];
  for (let t = 0; t <= secs + 1e-9; t += DT) out.push(d.update(pose(xOf(b, hand), z, t)));
  return out;
}
for (const z of [40, 20, 0, -10]) {
  const r = stopAt(z, 0.7);
  const i = r.findIndex((x) => x.justReleased);
  check(`stop at z ${z}: releases once`, r.filter((x) => x.justReleased).length === 1, i);
  check(`stop at z ${z}: at the first frame >= 0.5 s`, i >= 0 && i * DT >= 0.5 - 1e-6 && (i - 1) * DT < 0.5, i * DT);
  check(`stop at z ${z}: foul 34`, Math.abs(r[i].foul - 34) < 1e-9, r[i].foul);
}
check("0.45 s still: no release", stopAt(10, 0.45).every((x) => !x.released));
for (const z of [41, 60, -11, -30]) check(`still outside the zone at z ${z}: no release`, stopAt(z, 1.5).every((x) => !x.released));
check("left-hander foul in left numbering", Math.abs(stopAt(5, 0.7, 12.3, "L").find((x) => x.justReleased).foul - 12.3) < 1e-9);
{
  // walking through the zone at a normal pace (about 2 m/s) never releases
  const d = new RD.ReleaseDetect("R");
  let rel = false;
  for (let t = 0, z = 150; z > -60; t += DT, z -= 200 * DT) rel = rel || d.update(pose(xOf(31, "R"), z, t)).released;
  check("walk through at 2 m/s: no release", !rel);
  // a slow shuffle (2 cm per frame) through the zone: still nothing
  const d2 = new RD.ReleaseDetect("R");
  rel = false;
  for (let t = 0, z = 60; z > -15; t += DT, z -= 2) rel = rel || d2.update(pose(xOf(31, "R"), z, t)).released;
  check("shuffle 2 cm/frame through the zone: no release", !rel);
  // turning the head while standing at the line restarts the window
  const d3 = new RD.ReleaseDetect("R");
  rel = false;
  for (let t = 0, k = 0; t < 2; t += DT, k++) rel = rel || d3.update(pose(xOf(31, "R"), 10, t, k * 0.3)).released;
  check("turning 0.3 deg/frame at the line: no release", !rel);
  // off the lane's width: no release
  check("off the lane width: no release", (() => { const d4 = new RD.ReleaseDetect("R"); let r = false; for (let t = 0; t < 1.5; t += DT) r = r || d4.update(pose(W / 2 + 5, 10, t, 0, false)).released; return !r; })());
  // after a release it stays released, same foul
  const d5 = new RD.ReleaseDetect("R");
  let first = null, more = 0;
  for (let t = 0; t < 2; t += DT) { const r = d5.update(pose(xOf(33, "R") + (t > 1 ? 30 : 0), 10, t)); if (r.justReleased) { first = r.foul; more++; } }
  check("releases once over 2 s, then holds", more === 1 && d5.isReleased() && Math.abs(first - 33) < 1e-9);
  d5.reset();
  check("reset clears", !d5.isReleased());
}

// ---- through the flow: lock at the stand, walk to the line with drift, stop -> ROLLING -> REVEAL at +3.0 s
const view = (yawDeg, pitchDeg) => {
  const y = yawDeg * Math.PI / 180, p = pitchDeg * Math.PI / 180;
  return { x: Math.sin(y) * Math.cos(p), y: Math.sin(p), z: -Math.cos(y) * Math.cos(p) };
};
const yawTo = (xs, zs, xt) => Math.atan2(xt - xs, zs + 457.2) * 180 / Math.PI;
function drive(fl, hand, start, aim, foul, walkThrough = false) {
  const steps = [];
  let t = 10;
  const xs = xOf(start, hand), yaw = yawTo(xs, 430, xOf(aim, hand));
  const st = (x, z, yw) => { const s = S.emptyState(hand); S.updateState(s, { x, y: 150, z }, view(yw, -28), t); return s; };
  for (let k = 0; k < 60; k++, t += DT) steps.push({ t, z: 430, step: fl.update(st(xs, 430, yaw)), phase: fl.state.phase });
  // walk 430 -> 0 in 2 s, drifting linearly to `foul`
  const n = Math.round(2 / DT);
  const zEnd = walkThrough ? -60 : 0;
  for (let k = 1; k <= n; k++, t += DT) {
    const f = k / n;
    steps.push({ t, z: 430 + (zEnd - 430) * f, step: fl.update(st(xs + (xOf(foul, hand) - xs) * f, 430 + (zEnd - 430) * f, yaw)), phase: fl.state.phase });
  }
  for (let k = 0; k < 200; k++, t += DT) steps.push({ t, z: zEnd, step: fl.update(st(xOf(foul, hand), zEnd, yaw)), phase: fl.state.phase });
  return steps;
}
{
  const fl = new F.WimFlow("R");
  const s = drive(fl, "R", 31, 20, 34);
  const iL = s.findIndex((x) => x.step.justLocked), iR = s.findIndex((x) => x.step.justReleased), iV = s.findIndex((x) => x.step.justRevealed);
  check("flow: locks, then releases, then reveals", iL >= 0 && iR > iL && iV > iR, `${iL} ${iR} ${iV}`);
  check("flow: released once", s.filter((x) => x.step.justReleased).length === 1);
  check("flow: no release during the walk (only after the stop)", s.slice(iL, iR).every((x) => x.phase === "LOCKED") && s[iR].z === 0);
  check("flow: release 0.5 s after reaching the line", Math.abs(s[iR].t - s.find((x) => x.z === 0).t - 0.5) < DT + 1e-6, s[iR].t - s.find((x) => x.z === 0).t);
  check("flow: foul 34", Math.abs(fl.state.foul - 34) < 1e-6, fl.state.foul);
  check("flow: reveal 3.0 s after the release", Math.abs(s[iV].t - s[iR].t - 3.0) < DT + 1e-6 && s[iV].t - s[iR].t >= 3.0 - 1e-6);
  check("flow: ROLLING between", s.slice(iR, iV).every((x) => x.phase === "ROLLING"));
  check("flow: roll result DRIFT, 10 pin standing", fl.roll && fl.roll.label === "DRIFT" && fl.roll.standing.join("-") === "10", fl.roll && fl.roll.label);
  check("flow: sentence", fl.roll.sentence === "Your walk drifted 3 boards left.", fl.roll.sentence);
  check("flow: REVEAL holds", fl.state.phase === "REVEAL");
  fl.again();
  check("again -> CHOOSING, roll cleared, same leave", fl.state.phase === "CHOOSING" && fl.roll === null && Number.isNaN(fl.state.foul) && fl.state.leave.join("-") === "10");
  fl.nextLeave();
  check("next leave -> the 7 pin, CHOOSING", fl.state.phase === "CHOOSING" && fl.state.leave.join("-") === "7" && fl.roll === null);
}
{
  const fl = new F.WimFlow("R");
  const s = drive(fl, "R", 31, 20, 31, true);
  check("walk through the zone without stopping (ends 60 cm past): nothing rolls", s.every((x) => !x.step.justReleased) && fl.state.phase === "LOCKED");
}
{
  const fl = new F.WimFlow("R");
  fl.plantLeave([7], "L");
  drive(fl, "L", 31, 20, 31);
  check("left-hander 7 pin, textbook: MADE", fl.state.phase === "REVEAL" && fl.roll.label === "MADE" && fl.roll.standing.length === 0, fl.roll && fl.roll.label);
}
console.log(`release_detect: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

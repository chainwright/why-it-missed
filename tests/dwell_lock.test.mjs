// node tests/dwell_lock.test.mjs -> exit 0 = pass. DwellLock.ts on synthetic
// pose streams (60 fps and uneven frame times).
// DWELL_MODULE=<path to a DwellLock.ts> runs the same checks on another copy
// (tests/run_dwell_mutants.mjs uses this to prove broken rules fail).
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, SPARE_DIR } from "./case_runner.mjs";

const D = await import(process.env.DWELL_MODULE || join(SPARE_DIR, "DwellLock.ts"));
const L = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneLayout.ts"));

let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };

const X31 = L.boardToX(31, "R");
const pose = (t, o = {}) => ({ t, x: X31, z: 300, headingDeg: -1.2, onLaneWidth: true, aimBoard: 20, ...o });

// deterministic uneven frame times: 8..25 ms
let seed = 12345;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
function unevenTimes(t0, dur) {
  const ts = [t0];
  let t = t0;
  while (t < t0 + dur) { t += 0.008 + rnd() * 0.017; ts.push(t); }
  return ts;
}
function fpsTimes(t0, dur, fps = 60) {
  const ts = [];
  for (let k = 0; k <= Math.round(dur * fps); k++) ts.push(t0 + k / fps);
  return ts;
}
function feed(lock, poses) {
  return poses.map((p) => lock.update(p));
}
const firstLock = (rs) => rs.findIndex((r) => r.locked);

// 1. exactly 1.0 s still locks; 0.98 s does not (60 fps)
{
  const ts = fpsTimes(10.0, 1.0);
  const rs = feed(new D.DwellLock("R"), ts.map((t) => pose(t)));
  const i = firstLock(rs);
  check("60fps: 1.0 s still locks", i === ts.length - 1, `lock at frame ${i} of ${ts.length}`);
  check("60fps: locks on the 1.0 s frame, not before", i >= 0 && Math.abs(ts[i] - 11.0) < 1e-9);
  const ts98 = ts.filter((t) => t <= 10.98 + 1e-9);
  const rs98 = feed(new D.DwellLock("R"), ts98.map((t) => pose(t)));
  check("60fps: 0.98 s still does not lock", firstLock(rs98) === -1, `${ts98[ts98.length - 1] - 10}`);
}
// 1b. uneven frames: a sample exactly 1.0 s after the first locks; 0.98 s does not
{
  const ts = unevenTimes(3.3, 0.9);
  const t0 = ts[0];
  const at98 = ts.filter((t) => t < t0 + 0.98).concat([t0 + 0.98]);
  check("uneven: 0.98 s does not lock", firstLock(feed(new D.DwellLock("R"), at98.map((t) => pose(t)))) === -1);
  const at100 = at98.concat([t0 + 1.0]);
  const rs = feed(new D.DwellLock("R"), at100.map((t) => pose(t)));
  check("uneven: exactly 1.0 s locks on that sample", firstLock(rs) === at100.length - 1, firstLock(rs));
}
// 2. 0.8 s still, then a 5 cm step: nothing locks; the window restarts at the step
{
  for (const kind of ["60fps", "uneven"]) {
    const ts = kind === "60fps" ? fpsTimes(0, 3) : unevenTimes(0, 3);
    const tStep = ts.find((t) => t >= 0.8 - 1e-9);
    const rs = feed(new D.DwellLock("R"), ts.map((t) => pose(t, t >= tStep ? { x: X31 + 5 } : {})));
    const i = firstLock(rs);
    check(`${kind}: nothing locks in the 0.8 s before the step`, ts.slice(0, ts.indexOf(tStep)).every((_, k) => !rs[k].locked));
    check(`${kind}: locks 1.0 s after the step`, i >= 0 && ts[i] - tStep >= 1.0 - 1e-6 && (i === 0 || ts[i - 1] - tStep < 1.0 - 1e-6), i >= 0 ? `${ts[i] - tStep}` : "never");
    check(`${kind}: stillFor restarted at the step`, rs[ts.indexOf(tStep)].stillFor === 0);
  }
}
// 2b. a heading turn beyond the band also restarts
{
  const ts = fpsTimes(0, 2);
  const rs = feed(new D.DwellLock("R"), ts.map((t) => pose(t, t >= 0.5 ? { headingDeg: -1.2 + 0.3 } : {})));
  const i = firstLock(rs);
  check("0.3 deg turn restarts the window", i >= 0 && Math.abs(ts[i] - 1.5) < 1e-6, i >= 0 ? `${ts[i]}` : "never");
}
// 3. slow continuous creep (0.5 cm per frame) never locks
{
  const ts = fpsTimes(0, 5);
  const rs = feed(new D.DwellLock("R"), ts.map((t, k) => pose(t, { x: X31 + 0.5 * k })));
  check("creep 0.5 cm/frame never locks", firstLock(rs) === -1);
  const tsU = unevenTimes(0, 5);
  check("creep (uneven) never locks", firstLock(feed(new D.DwellLock("R"), tsU.map((t, k) => pose(t, { z: 300 - 0.5 * k })))) === -1);
}
// 4. 1.4 cm of total wobble inside the band still locks (and heading wobble 0.2 deg)
{
  const ts = fpsTimes(0, 1.5);
  const rs = feed(new D.DwellLock("R"), ts.map((t, k) => pose(t, { x: X31 + 0.7 + 0.7 * Math.sin(k * 0.9), z: 300 + 0.5 * Math.cos(k * 1.3) - 0.5, headingDeg: -1.2 + 0.2 * Math.sin(k) })));
  const i = firstLock(rs);
  check("1.4 cm wobble locks at 1.0 s", i >= 0 && Math.abs(ts[i] - 1.0) < 1e-6, i >= 0 ? `${ts[i]}` : "never");
}
{
  // the full 1.4 cm away from the window's first pose, then back and forth
  const ts = fpsTimes(0, 1.5);
  const rs = feed(new D.DwellLock("R"), ts.map((t, k) => pose(t, { x: X31 + 1.4 * Math.abs(Math.sin(k * 0.35)) })));
  const i = firstLock(rs);
  check("1.4 cm from the first pose still locks at 1.0 s", i >= 0 && Math.abs(ts[i] - 1.0) < 1e-6, i >= 0 ? `${ts[i]}` : "never");
}
// 5. still 100 cm behind the foul line never locks; 150 cm does
{
  const ts = fpsTimes(0, 5);
  check("still at 100 cm behind never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { z: 100 })))) === -1);
  check("still at 149 cm behind never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { z: 149 })))) === -1);
  check("still at 150 cm behind locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { z: 150 })))) >= 0);
  check("still past the foul line never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { z: -50 })))) === -1);
}
// 6. off the lane's width never locks
{
  const ts = fpsTimes(0, 5);
  check("off the lane width never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { onLaneWidth: false, x: 70 })))) === -1);
}
// 7. heading that misses the arrows never locks (NaN, or off the lane)
{
  const ts = fpsTimes(0, 5);
  check("aim NaN never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { aimBoard: NaN })))) === -1);
  check("aim board 45 (off the lane) never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { aimBoard: 45 })))) === -1);
  check("aim board 0.2 never locks", firstLock(feed(new D.DwellLock("R"), ts.map((t) => pose(t, { aimBoard: 0.2 })))) === -1);
}
// 8. start and aim are the values at the lock frame; justLocked exactly once; stays locked
{
  const ts = fpsTimes(0, 3);
  const poses = ts.map((t, k) => pose(t, { x: X31 + 0.01 * k, aimBoard: 20 + 0.003 * k }));
  const rs = feed(new D.DwellLock("R"), poses);
  const i = firstLock(rs);
  check("drifting-within-band stream locks", i >= 0);
  if (i >= 0) {
    check("start = board at the lock frame", Math.abs(rs[i].start - L.xToBoard(poses[i].x, "R")) < 1e-12, `${rs[i].start}`);
    check("aim = aim at the lock frame", rs[i].aim === poses[i].aimBoard);
    check("start differs from the window's first frame (so the test means something)", Math.abs(rs[i].start - L.xToBoard(poses[0].x, "R")) > 0.1);
    check("justLocked on exactly one frame", rs.filter((r) => r.justLocked).length === 1 && rs[i].justLocked);
    check("stays locked after", rs.slice(i).every((r) => r.locked && r.start === rs[i].start && r.aim === rs[i].aim));
  }
  // a big move after the lock changes nothing
  const lock = new D.DwellLock("R");
  feed(lock, ts.map((t) => pose(t)));
  const after = lock.update(pose(4, { x: 0, z: 10, aimBoard: NaN }));
  check("moving after the lock keeps it", after.locked && !after.justLocked && Math.abs(after.start - 31) < 1e-9 && after.aim === 20);
}
// 9. reset() re-arms
{
  const lock = new D.DwellLock("R");
  feed(lock, fpsTimes(0, 1.2).map((t) => pose(t)));
  check("locked before reset", lock.isLocked());
  lock.reset();
  check("unlocked after reset", !lock.isLocked());
  const ts = fpsTimes(5, 1.5);
  const rs = feed(lock, ts.map((t) => pose(t, { x: L.boardToX(26, "R"), aimBoard: 17 })));
  const i = firstLock(rs);
  check("re-armed: locks 1.0 s after reset", i >= 0 && Math.abs(ts[i] - 6.0) < 1e-6 && rs[i].justLocked);
  check("re-armed: new start and aim", i >= 0 && Math.abs(rs[i].start - 26) < 1e-9 && rs[i].aim === 17);
}
// 10. left-hander numbering
{
  const ts = fpsTimes(0, 1.2);
  const rs = feed(new D.DwellLock("L"), ts.map((t) => pose(t)));
  const i = firstLock(rs);
  check("LH start counts from the left gutter", i >= 0 && Math.abs(rs[i].start - (40 - 31)) < 1e-9);
}
// exported consts
check("consts", D.DWELL_S === 1.0 || process.env.DWELL_MODULE !== undefined);
check("bands exported", typeof D.POS_BAND_CM === "number" && typeof D.HEADING_BAND_DEG === "number" && typeof D.LOCK_MIN_BEHIND_FOUL_CM === "number");

console.log(`dwell_lock: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

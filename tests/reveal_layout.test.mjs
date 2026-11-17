// node tests/reveal_layout.test.mjs -> exit 0 = pass. Reveal/RevealLayout.ts:
// marks on the measured boards (own board formula), colours and glow by the
// rule, MADE -> no marks, bloom order, the sentence band clear of every mark
// and inside the measured frame, buttons beside the sentence.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, loadCases } from "./case_runner.mjs";

const RL = await import(join(ROOT, "Assets", "Scripts", "Reveal", "RevealLayout.ts"));
const SR = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; if (bad < 20) console.log(`FAIL ${name} ${d}`); } };
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b, hand) => hand === "L" ? -W / 2 + (b - 0.5) * BW : W / 2 - (b - 0.5) * BW;
const leaveOf = (s) => s.split("-").map(Number);

const kinds = {};
for (const c of loadCases()) {
  const r = SR.computeRoll(c.hand, leaveOf(c.leave), c.start, c.aim, c.foul, { expectedDrift: c.expected_drift, reportedMade: c.reported_made });
  const m = RL.revealMarks(r);
  kinds[r.label] = (kinds[r.label] || 0) + 1;
  if (r.label === "MADE") { check(`${c.id} MADE: no marks`, m.length === 0); continue; }
  const by = Object.fromEntries(m.map((k) => [k.name, k]));
  check(`${c.id} five marks, five shapes`, m.length === 5 && new Set(m.map((k) => k.kind)).size === 5);
  const tol = 0.1 * BW;
  check(`${c.id} strip on start`, Math.abs(by["Start Strip"].x - xOf(c.start, c.hand)) < tol);
  check(`${c.id} tick on the plan start`, Math.abs(by["Plan Tick"].x - xOf(r.planStart, c.hand)) < tol);
  const e0 = by["Walk Bracket"].x - by["Walk Bracket"].w / 2, e1 = by["Walk Bracket"].x + by["Walk Bracket"].w / 2;
  const ends = [xOf(c.start, c.hand), xOf(c.foul, c.hand)].sort((a, b) => a - b);
  if (Math.abs(c.foul - c.start) >= 0.5) check(`${c.id} bracket ends`, Math.abs(e0 - ends[0]) < tol && Math.abs(e1 - ends[1]) < tol);
  else check(`${c.id} minimal bracket on the foul board`, Math.abs(by["Walk Bracket"].x - xOf(c.foul, c.hand)) < tol && by["Walk Bracket"].w >= BW - 1e-9);
  check(`${c.id} aim dot`, Math.abs(by["Aim Dot"].x - xOf(c.aim, c.hand)) < tol && Math.abs(by["Aim Dot"].z + 457.2) < 1e-9);
  check(`${c.id} ring on target`, Math.abs(by["Target Ring"].x - xOf(r.planTarget, c.hand)) < tol);
  check(`${c.id} dot >= 3 boards across`, by["Aim Dot"].w >= 3 * BW - 1e-9 && by["Target Ring"].w >= 3 * BW);
  // colours: own errors
  const rec = r.planStart + c.expected_drift; // stand
  const errS = c.start - (rec - c.expected_drift), errW = (c.foul - c.start) - c.expected_drift, errA = c.aim - r.planTarget;
  check(`${c.id} colours`, by["Start Strip"].amber === (Math.abs(errS) >= 1) && by["Plan Tick"].amber === (Math.abs(errS) >= 1) &&
    by["Walk Bracket"].amber === (Math.abs(errW) >= 1) && by["Aim Dot"].amber === (Math.abs(errA) >= 1) && by["Target Ring"].amber === (Math.abs(errA) >= 1));
  const lab = r.label;
  const want = { start: lab === "START" || /MIXED:.*start/.test(lab), walk: lab === "DRIFT" || /MIXED:.*drift/.test(lab), aim: lab === "AIM" || /MIXED:.*aim/.test(lab) };
  check(`${c.id} glow ${lab}`, m.every((k) => k.glow === want[k.part]));
  // the start row and the bracket stay off the lane dots row (213.36 cm, dots 2.54 cm)
  check(`${c.id} start row short of the dots`, -by["Plan Tick"].z + RL.TICK_LEN_CM / 2 < 213.36 - 1.27 - 3);
  check(`${c.id} bracket past the dots`, -by["Walk Bracket"].z - RL.BRACKET_BAR_CM / 2 > 213.36 + 1.27 + 3);
}
check("every label kind seen", ["MADE", "START", "DRIFT", "AIM", "UNSURE"].every((k) => kinds[k] > 0) && Object.keys(kinds).some((k) => k.startsWith("MIXED")), JSON.stringify(kinds));
const near = (a, b) => Math.abs(a - b) < 1e-9;
check("bloom order", near(RL.bloom("start", 0.15), 0.5) && RL.bloom("walk", 0.15) === 0 && near(RL.bloom("walk", 0.6), 1) && near(RL.bloom("aim", 0.75), 0.5) && near(RL.bloom("aim", 0.9), 1));
check("glow off before 0.9 s", RL.glowPulse(0.89) === 0 && RL.glowPulse(0.9 + RL.GLOW_PERIOD_S / 2) > 0.99);
const grey = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
check("amber and green differ in brightness by >= 0.15", grey(RL.AMBER_RGBA) - grey(RL.GREEN_RGBA) >= 0.15, `${grey(RL.AMBER_RGBA)} ${grey(RL.GREEN_RGBA)}`);
check("glow parts", RL.glowParts("MIXED:aim+drift").join() === "aim,walk" && RL.glowParts("UNSURE").length === 0 && RL.glowParts("DRIFT").join() === "walk");

// sentence: from eyes at the line and 40 cm behind, heading straight, pitch -28
const R2D = 180 / Math.PI;
for (const z of [0, 20, 40, -10]) {
  const eye = { x: 0, y: 150, z };
  const band = RL.sentenceBand(eye);
  const p = RL.placeSentence(eye, 0);
  const dep = (pt) => Math.atan2(eye.y - pt.y, eye.z - pt.z) * R2D;
  const markDeps = [Math.atan2(150, z + 457.2 - 15), Math.atan2(150, z + 197 + 12), Math.atan2(150, z + 229)].map((a) => a * R2D);
  check(`z ${z}: band between the aim marks and the dots-row marks`, band.top > markDeps[0] && band.bottom < Math.min(markDeps[1], markDeps[2]), JSON.stringify(band));
  check(`z ${z}: block top at the band top`, Math.abs(dep(p.top) - band.top) < 0.01);
  check(`z ${z}: block room >= 2 lines of 4 cm`, p.maxHeightCm >= 2 * 4 * 1.4, p.maxHeightCm);
  // inside the frame at the working look (28 deg down), in the camera's own frame: the row's outer corners
  const pr = 28 / R2D;
  const fw = { y: -Math.sin(pr), z: -Math.cos(pr) }, upv = { y: Math.cos(pr), z: -Math.sin(pr) };
  const ang = (x, y, zz) => {
    const rx = x - eye.x, ry = y - eye.y, rz = zz - eye.z;
    const d = ry * fw.y + rz * fw.z;
    return { h: Math.atan2(rx, d) * R2D, v: Math.atan2(ry * upv.y + rz * upv.z, d) * R2D };
  };
  const rk = RL.revealRackLocal();
  const left = p.top.x + rk.x - (RL.RACK_W_AT_1_CM * rk.scale) / 2;
  const right = p.again.x + RL.BUTTON_W_CM / 2;
  const botY = p.top.y - p.maxHeightCm;
  const corners = [ang(left, p.top.y, p.top.z), ang(right, p.top.y, p.top.z), ang(left, botY, p.top.z), ang(right, botY, p.top.z)];
  check(`z ${z}: rack, block and buttons inside the frame`, corners.every((c) => RL.insideFrame(c.h, c.v)), JSON.stringify(corners.map((c) => [c.h.toFixed(1), c.v.toFixed(1)])));
  check(`z ${z}: buttons 3 cm apart, beside the block`, Math.abs((p.again.y - p.next.y) - (RL.BUTTON_H_CM + RL.BUTTON_GAP_CM)) < 1e-9 && p.again.x - p.top.x > RL.SENTENCE_WRAP_CM / 2);
}
console.log(`reveal_layout: ${n} checks, ${bad} failed (labels ${JSON.stringify(kinds)})`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/setup_layout.test.mjs -> exit 0 = pass. Setup/SetupLayout.ts (the
// Setup panel's boxes and placement) and the flow's Setup settings
// (Flow/WimFlow.ts: SETUP phase, offset, declared walk, hand).
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const L = await import(join(ROOT, "Assets", "Scripts", "Setup", "SetupLayout.ts"));
const F = await import(join(ROOT, "Assets", "Scripts", "Flow", "WimFlow.ts"));
const S = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneState.ts"));
const Sys = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareSystem.ts"));
const Roll = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const D2R = Math.PI / 180;

// ---- boxes: inside the panel, none overlapping
const boxes = L.setupBoxes();
check("12 boxes (3 sentences, 5 small buttons, Start, 3 notes)", boxes.length === 12, String(boxes.length));
const edges = (b) => [b.x - b.w / 2, b.y - b.h / 2, b.x + b.w / 2, b.y + b.h / 2];
for (const { name, box } of boxes) {
  const e = edges(box);
  check(`${name} inside the panel`, e[0] >= -L.SETUP_W_CM / 2 - 1e-9 && e[2] <= L.SETUP_W_CM / 2 + 1e-9 && e[3] <= 1e-9 && e[1] >= -L.SETUP_H_CM - 1e-9, e.join(","));
}
for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
  const p = edges(boxes[i].box), q = edges(boxes[j].box);
  const apart = p[2] <= q[0] + 1e-9 || q[2] <= p[0] + 1e-9 || p[3] <= q[1] + 1e-9 || q[3] <= p[1] + 1e-9;
  check(`${boxes[i].name} apart from ${boxes[j].name}`, apart);
}
check("small buttons 7 x 7 cm, Start 11 x 10 cm", L.rightButtonBox(0).w === 7 && L.rightButtonBox(0).h === 7 && L.startBox().w === 11 && L.startBox().h === 10);
check("rows 1.5 cm apart", Math.abs(L.rowY(0) - L.rowY(1) - 8.5) < 1e-9);
// own arithmetic of the panel's width and height
check("panel 57 cm wide: button, sentence cell 26 cm, button, Start", Math.abs(L.SETUP_W_CM - (7 + 1 + 26 + 1 + 7 + 4 + 11)) < 1e-9, String(L.SETUP_W_CM));
check("panel 37.9 cm high (three notes)", Math.abs(L.SETUP_H_CM - (3 * 7 + 2 * 1.5 + 2 + 3.7 + 5 + 0.8 + 2.4)) < 1e-9, String(L.SETUP_H_CM));
check("note 3: the stand-in line, once, before round 1", L.SETUP_NOTE_3 === "Stand-in lane and centre. On a real lane, two pinches would pin it to the boards." && L.SETUP_NOTE_3.length * 0.85 * (L.SETUP_NOTE3_CAP_CM / 2.0) <= 57, L.SETUP_NOTE_3);
// the frame at 120 cm: 32.28 deg wide -> 69.5 cm; margin 0.04 each side leaves 63.9 cm
const frameW = 2 * 120 * Math.tan(16.14 * D2R);
check("panel narrower than the frame less its margins", L.SETUP_W_CM <= frameW * 0.92, `${L.SETUP_W_CM} vs ${(frameW * 0.92).toFixed(1)}`);
// copy (session 9; judge round 2: "Ball offset", "My walk" and "call that aim" mean nothing to a bowler)
check("note 1 = the brief's line", L.SETUP_NOTE_1 === "Hold the target, move your feet about 2 boards per pin.");
check("note 2: the numbers are marked as not coach-checked; the aim line in plain words", L.SETUP_NOTE_2 === "Board numbers are our geometry, not yet coach-checked.\nMove your target instead and it will read as an aim miss.", L.SETUP_NOTE_2);
{
  const all = [L.SETUP_NOTE_1, L.SETUP_NOTE_2, F.handText("R"), F.handText("L")];
  for (const hand of ["R", "L"]) for (let o = F.OFFSET_MIN; o <= F.OFFSET_MAX; o++) all.push(F.offsetText(o, hand));
  for (const hand of ["R", "L"]) for (let w = -F.WALK_MAX; w <= F.WALK_MAX; w++) all.push(F.walkText(w, hand));
  check("no panel word a bowler would not know", all.every((t) => !/offset|my walk|call that aim|declared|laydown/i.test(t)), all.filter((t) => /offset|my walk|call that aim|declared|laydown/i.test(t)).join(" | "));
  // the sentences fit their 26 cm cell in two lines at the 2.0 cm letter size (0.85 cm per letter: c6 measured
  // 46.3 cm for the 55 letters of note 1 at the same size) and the notes fit the panel's 57 cm
  const widest = (ts) => Math.max(...ts.flatMap((t) => t.split("\n")).map((l) => l.length * 0.85));
  check("every sentence line fits the 26 cm cell", widest(all.slice(2)) <= 26, widest(all.slice(2)).toFixed(1));
  check("every sentence is at most two lines", all.slice(2).every((t) => t.split("\n").length <= 2));
  check("every note line fits the panel", widest(all.slice(0, 2)) <= 57, widest(all.slice(0, 2)).toFixed(1));
  check("the sentence cell is 26 cm and the sentence letters 2.0 cm", L.SETUP_VALUE_W_CM === 26 && L.SETUP_CAP_CM === 2.0);
}

// ---- placement
const eye = { x: 0, y: 150, z: 430 };
const p0 = L.placeSetup(eye, 0, 0);
check("120 cm ahead on the heading", Math.abs(p0.top.x) < 1e-9 && Math.abs(p0.top.z - 310) < 1e-9);
check("top 2 deg above eye level", Math.abs(Math.atan2(p0.top.y - 150, 120) / D2R - 2) < 1e-9);
const p30 = L.placeSetup(eye, 30, 0);
check("yaw 30: ahead on the heading", Math.abs(p30.top.x - 60) < 1e-6 && Math.abs(p30.top.z - (430 - 120 * Math.cos(30 * D2R))) < 1e-6);
// whole panel inside the frame (less the margin) for every look from 45 down to 20 up
const half = 36.59 / 2 - 1.5;
for (let pitch = -60; pitch <= 30; pitch += 1) {
  const t = L.setupTopUpDeg(pitch);
  const bottom = t - L.setupAngularHeight(t);
  const pc = Math.min(Math.max(pitch, -45), 20);
  check(`pitch ${pitch}: panel inside the frame`, t <= pc + half + 1e-3 && bottom >= pc - half - 1e-3, `${t.toFixed(2)} .. ${bottom.toFixed(2)}`);
  // (session 9: with the third note the panel is 37.9 cm tall, so the preferred 2 deg holds for looks from 14 deg down to 1 deg up; it was 2 deg up)
  if (pitch >= -14 && pitch <= 1) check(`pitch ${pitch}: the preferred 2 deg`, Math.abs(t - 2) < 1e-9, t.toFixed(2));
}
check("the panel is about 18 deg high from the eye", Math.abs(L.setupAngularHeight(2) - 18) < 0.6, L.setupAngularHeight(2).toFixed(2));
check("centre a little below eye level (4 to 9 deg)", (() => { const c = Math.atan2(150 - p0.centre.y, 120) / D2R; return c > 4 && c < 10; })());
// lazy follow
check("no pose: place", L.setupNeedsReplace(null, eye, 0, 0) === true);
check("10 cm step: stays", L.setupNeedsReplace(p0, { x: 10, y: 150, z: 430 }, 0, 0) === false);
check("31 cm step: re-place", L.setupNeedsReplace(p0, { x: 31, y: 150, z: 430 }, 0, 0) === true);
check("19 deg turn: stays", L.setupNeedsReplace(p0, eye, 19, 0) === false);
check("21 deg turn: re-place", L.setupNeedsReplace(p0, eye, 21, 0) === true);
check("turn across +-180", L.setupNeedsReplace(L.placeSetup(eye, 175, 0), eye, -175, 0) === false);
check("5 deg down: stays", L.setupNeedsReplace(p0, eye, 0, -5) === false);
check("28 deg down: re-place", L.setupNeedsReplace(p0, eye, 0, -28) === true);
check("placed at 28 down, back to level: re-place", L.setupNeedsReplace(L.placeSetup(eye, 0, -28), eye, 0, 0) === true);
check("NaN heading: stays", L.setupNeedsReplace(p0, eye, NaN, 0) === false);

// ---- the flow's Setup
const view = (yawDeg, pitchDeg) => {
  const y = yawDeg * D2R, p = pitchDeg * D2R;
  return { x: Math.sin(y) * Math.cos(p), y: Math.sin(p), z: -Math.cos(y) * Math.cos(p) };
};
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b, hand) => hand === "L" ? -W / 2 + (b - 0.5) * BW : W / 2 - (b - 0.5) * BW;
const st = (x, z, t, hand = "R") => { const s = S.emptyState(hand); S.updateState(s, { x, y: 150, z }, view(0, -28), t); return s; };
const f = new F.WimFlow("R");
check("a new flow is CHOOSING (tests, autopilot)", f.state.phase === "CHOOSING");
f.openSetup();
check("openSetup: SETUP, round 1 leave 1, defaults 6 / 0", f.state.phase === "SETUP" && f.state.round === 1 && f.state.leaveIndex === 0 && f.offset === 6 && f.declaredWalk === 0);
// standing still for 2 s in SETUP locks nothing and shows no readout
let locked = false;
for (let i = 0; i <= 100; i++) { const step = f.update(st(xOf(31, "R"), 430, i * 0.02)); locked = locked || step.justLocked; }
check("SETUP: no lock, no readout", !locked && f.state.phase === "SETUP" && f.state.readout === "" && f.state.tickCount === 0);
// offset
check("offset step is one whole board", F.OFFSET_STEP === 1);
check("offset +1", f.setOffset(f.offset + F.OFFSET_STEP) === 7 && f.offset === 7);
check("offset rounds to the step", f.setOffset(6.6) === 7 && f.setOffset(6.4) === 6);
check("offset clamps", f.setOffset(99) === 8 && f.setOffset(-3) === 4);
check("offset in a bowler's words, by hand", F.offsetText(6, "R") === "Ball lands 6 boards\nright of my slide foot" && F.offsetText(4, "L") === "Ball lands 4 boards\nleft of my slide foot", F.offsetText(6, "R"));
check("hand in words", F.handText("R") === "Right-handed" && F.handText("L") === "Left-handed");
f.setOffset(6);
// walk
check("walk 2 left for R = +2", f.setWalkLeft(2) === 2 && f.declaredWalk === 2 && f.walkLeft() === 2 && F.walkText(f.declaredWalk, "R") === "I usually drift\n2 boards left");
check("walk clamps", f.setWalkLeft(9) === 5 && f.setWalkLeft(-9) === -5 && f.declaredWalk === -5 && F.walkText(-5, "R") === "I usually drift\n5 boards right" && F.walkText(1, "R") === "I usually drift\n1 board left");
check("walk text straight", F.walkText(0, "R") === "I usually walk straight" && F.walkText(0, "L") === "I usually walk straight");
f.setWalkLeft(2);
// hand: stays in SETUP, leave mirrored, walk keeps its physical side
f.setHand("L");
check("setHand in SETUP stays SETUP", f.state.phase === "SETUP" && f.state.hand === "L");
check("leave mirrored (10 -> 7), same rh leave", f.state.leave.join("-") === "7" && f.state.rhLeave.join("-") === "10");
check("walk still 2 left: -2 in a left-hander's boards", f.declaredWalk === -2 && f.walkLeft() === 2 && F.walkText(f.declaredWalk, "L") === "I usually drift\n2 boards left");
f.setHand("R");
check("back to R: +2 again", f.declaredWalk === 2 && f.state.phase === "SETUP");
check("no -0 walk", Object.is(f.setWalkLeft(0), 0) && Object.is(f.declaredWalk, 0) && (f.setHand("L"), Object.is(f.declaredWalk, 0)) && (f.setHand("R"), true));
// the planted textbook shot follows the settings
f.setOffset(7); f.setWalkLeft(2);
const rec7 = Sys.recommend([10], 7);
check("plant follows offset and walk", f.planted.start === rec7.stand - 2 && f.planted.foul === rec7.stand && f.planted.aim === rec7.target && f.planted.expectedDrift === 2,
  JSON.stringify(f.planted));
check("stand moves with the offset (7 -> stand 32, 6 -> 31), same laydown", rec7.stand === 32 && Sys.recommend([10], 6).stand === 31 && rec7.laydown === Sys.recommend([10], 6).laydown);
// start
f.start();
check("start: CHOOSING on round 1 leave 1, settings kept", f.state.phase === "CHOOSING" && f.state.round === 1 && f.state.leaveIndex === 0 && f.offset === 7 && f.declaredWalk === 2);
check("start: leaveChanged on the next update", f.update(st(xOf(31, "R"), 430, 10)).leaveChanged === true);
f.start();
check("start outside SETUP does nothing", f.state.phase === "CHOOSING");
// the settings reach the roll (computeRoll with the flow's numbers)
const r = Roll.computeRoll("R", [10], rec7.stand - 2, rec7.target, rec7.stand, { offset: f.offset, expectedDrift: f.declaredWalk });
check("roll: laydown = foul - 7, MADE, plan start = stand - 2", r.laydown === rec7.stand - 7 && r.label === "MADE" && r.planStart === rec7.stand - 2);
// every offset Setup can set gives exactly the line the case set checked, on every offered leave; only the stand moves.
// (Seen failing: with OFFSET_STEP 0.5 this fails 14 checks, e.g. leave 3-6 at 4.5 / 5.5 / 6.5 / 7.5.)
const Rd = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRound.ts"));
for (const lv of Rd.OFFERED) {
  const base = Sys.recommend(lv, 6);
  for (let o = F.OFFSET_MIN; o <= F.OFFSET_MAX; o += F.OFFSET_STEP) {
    const rr = Sys.recommend(lv, o);
    check(`leave ${lv.join("-")} offset ${o}: same laydown, made`, rr.laydown === base.laydown && rr.made === true && rr.stand === base.stand + (o - 6), `${rr.laydown} ${rr.stand}`);
  }
}
// plant / deal leave SETUP (tests and the autopilot)
const g = new F.WimFlow("R");
g.openSetup(); g.plantLeave([7], "R");
check("plantLeave leaves SETUP", g.state.phase === "CHOOSING");
g.openSetup(); g.plantCase("C219");
check("plantCase leaves SETUP", g.state.phase === "CHOOSING");
g.openSetup();
check("openSetup clears the counts", g.tally.counts(1).leaves === 0 && g.state.phase === "SETUP");

console.log(`setup_layout: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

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

// ---- session 9: words on the marks. On every case: the label stands on its mark's board, says the plan's own
// board, stands outside the sentence's band and inside the frame (own projection, 28 deg down, from the four eye
// spots the release zone allows), and hides no mark behind it (its own floor shadow from the eye).
{
  const R2Dl = 180 / Math.PI;
  const own = (b) => { const r = Math.round(b * 2) / 2; return r % 1 === 0 ? String(r) : r.toFixed(1); };
  let labelled = 0, worstBandGap = 99, worstFrame = 99;
  for (const c of loadCases()) {
    const r = SR.computeRoll(c.hand, leaveOf(c.leave), c.start, c.aim, c.foul, { expectedDrift: c.expected_drift, reportedMade: c.reported_made });
    const L = RL.markLabels(r);
    if (r.label === "MADE") { check(`${c.id} MADE: no labels`, L.length === 0); continue; }
    labelled++;
    const by = Object.fromEntries(L.map((k) => [k.name, k]));
    const tick = by["Plan Tick Label"], ring = by["Target Ring Label"];
    const you = by["Start Strip Label"], youAim = by["Aim Dot Label"], walk = by["Walk Bracket Label"];
    check(`${c.id} five labels, one per mark`, L.length === 5 && !!tick && !!ring && !!you && !!youAim && !!walk && new Set(L.map((k) => k.mark)).size === 5, Object.keys(by).join(","));
    if (L.length !== 5) continue;
    // "you" on the bowler's own boards, "walk" beside the bracket's end, never over it, never off the lane
    check(`${c.id} "you" under the start strip, on the start board`, you.text === "you" && Math.abs(you.x - xOf(c.start, c.hand)) < 1e-6 && you.part === "start", you.text);
    check(`${c.id} "you" past the aim dot, on the aim board`, youAim.text === "you" && Math.abs(youAim.x - xOf(c.aim, c.hand)) < 1e-6 && youAim.part === "aim", youAim.text);
    {
      const xa = xOf(c.start, c.hand), xb = xOf(c.foul, c.hand);
      const minimal = Math.abs(c.foul - c.start) < 0.5;
      const lo = minimal ? xb - BW / 2 : Math.min(xa, xb), hi = minimal ? xb + BW / 2 : Math.max(xa, xb);
      const half = RL.LABEL_WALK_HALF_W_CM;
      const clear = Math.min(Math.abs(walk.x - half - hi), Math.abs(lo - (walk.x + half)));
      check(`${c.id} "walk" beside the bracket (its letters clear of the bracket's ends by >= 1 cm)`, walk.text === "walk" && walk.part === "walk" && (walk.x - half >= hi + 1 || walk.x + half <= lo - 1), `${walk.x.toFixed(1)} vs ${lo.toFixed(1)}..${hi.toFixed(1)}`);
      check(`${c.id} "walk" no further than 3 cm from the bracket's end`, clear <= 3, clear.toFixed(2));
      check(`${c.id} "walk" on the lane's width`, Math.abs(walk.x) + half <= W / 2 + 1e-6, walk.x.toFixed(1));
      // on the side the walk went, unless that would leave the lane
      if (!minimal) {
        const went = xb > xa ? 1 : -1;
        const fits = Math.abs((went > 0 ? hi : lo) + went * (RL.BRACKET_LEG_W_CM / 2 + RL.LABEL_WALK_GAP_CM + 2 * half)) <= W / 2;
        check(`${c.id} "walk" on the side the walk went`, !fits || (went > 0 ? walk.x > hi : walk.x < lo));
      }
    }
    // the two rows under the start marks, and the two rows past the arrows, do not hide each other from the foul line
    const rowTop = (l) => (-l.z) * 150 / (150 - (l.y + l.capCm * 0.75));
    check(`${c.id} "plan" row ends before the "you" row; "you" before the start marks`, rowTop(tick) < -you.z && rowTop(you) < 197 - 12, `${rowTop(tick).toFixed(0)} ${rowTop(you).toFixed(0)}`);
    check(`${c.id} past the arrows: "plan" row ends before the "you" row`, rowTop(ring) < -youAim.z, rowTop(ring).toFixed(0));
    check(`${c.id} tick label: "plan <the plan's start board>" on that board`, tick.text === "plan " + own(r.planStart) && Math.abs(tick.x - xOf(r.planStart, c.hand)) < 1e-6 && tick.mark === "Plan Tick" && tick.part === "start", tick.text);
    check(`${c.id} ring label: "plan <the plan's target>" on that board`, ring.text === "plan " + own(r.planTarget) && Math.abs(ring.x - xOf(r.planTarget, c.hand)) < 1e-6 && ring.mark === "Target Ring" && ring.part === "aim", ring.text);
    check(`${c.id} the tick's number is the next-ball line's start board`, !/start on/.test(r.next) || r.next.includes("start on " + own(r.planStart)), r.next);
    check(`${c.id} the ring's number is the next-ball line's aim board`, !/aim at board/.test(r.next) || r.next.includes("aim at board " + own(r.planTarget)), r.next);
    for (const l of L) {
      const top = l.y + l.capCm * 0.75, bottom = Math.max(l.y - l.capCm * 0.75, 0), dist = -l.z;
      // letters at least 0.6 deg tall from the foul line
      const range = Math.hypot(150 - l.y, dist);
      check(`${c.id} ${l.name}: cap >= 0.6 deg from the foul line`, Math.atan2(l.capCm, range) * R2Dl >= 0.6, (Math.atan2(l.capCm, range) * R2Dl).toFixed(2));
      for (const z of [0, 20, 40, -10]) {
        const band = RL.sentenceBand({ x: 0, y: 150, z });
        const depTop = Math.atan2(150 - top, z + dist) * R2Dl, depBot = Math.atan2(150 - bottom, z + dist) * R2Dl;
        // outside the sentence's band: wholly above its top or wholly below its bottom
        const gap = Math.max(band.top - depBot, depTop - band.bottom);
        worstBandGap = Math.min(worstBandGap, gap);
        check(`${c.id} ${l.name} z ${z}: outside the sentence band`, gap > 0.3, gap.toFixed(2));
        // inside the frame vertically at 28 deg down (the frame spans 28 -+ 18.295 deg of depression)
        const fr = Math.min(depTop - (28 - 36.59 / 2), (28 + 36.59 / 2) - depBot);
        worstFrame = Math.min(worstFrame, fr);
        check(`${c.id} ${l.name} z ${z}: inside the frame top to bottom`, fr > 0.5, fr.toFixed(2));
      }
      // the floor it hides from an eye at the foul line: from its foot to where the sight line over its top lands
      const shadowEnd = dist * 150 / (150 - top);
      const marksAlong = [[197 - 12, 197 + 12], [229 - 9, 229 + 0.8], [457.2 - 5.6 * BW * 2.6 / 2, 457.2 + 5.6 * BW * 2.6 / 2]]; // start row, bracket with legs, ring
      // ("walk" stands beside its bracket, level with its legs: checked sideways above)
      if (l.name !== "Walk Bracket Label") check(`${c.id} ${l.name}: hides no mark`, marksAlong.every(([a, b]) => shadowEnd < a || dist > b), `${dist.toFixed(0)}..${shadowEnd.toFixed(0)}`);
    }
  }
  check("labels were checked on every miss", labelled === 538, String(labelled));
  console.log(`  labels: ${labelled} misses; least clearance from the sentence band ${worstBandGap.toFixed(2)} deg, least room inside the frame ${worstFrame.toFixed(2)} deg`);
}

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
  // session 7: the row keeps a margin of 0.04 of the frame's width each side (own projection)
  const uOf = (c) => 0.5 + Math.tan(c.h / R2D) / (2 * Math.tan(32.28 / 2 / R2D));
  check(`z ${z}: row inside u 0.04..0.96`, corners.every((c) => uOf(c) >= 0.04 && uOf(c) <= 0.96), corners.map((c) => uOf(c).toFixed(3)).join(" "));
  check(`z ${z}: buttons 3 cm apart, beside the block`, Math.abs((p.again.y - p.next.y) - (RL.BUTTON_H_CM + RL.BUTTON_GAP_CM)) < 1e-9 && p.again.x - p.top.x > RL.SENTENCE_WRAP_CM / 2);
}

// ---- session 7 readability fixes
// ring: its inner edge stays outside the dot with a visible gap, at rest and at the dot's glow peak
{
  const inner = RL.RING_W_BOARDS / 2 - RL.RING_LINE_BOARDS, dot = RL.DOT_W_BOARDS / 2;
  check("ring inner edge >= 0.5 board outside the dot", inner - dot >= 0.5, inner - dot);
  check("ring still outside the dot at the glow's peak (>= 0.3 board)", inner - dot * RL.GLOW_SCALE >= 0.3, inner - dot * RL.GLOW_SCALE);
  check("ring line >= 0.5 board", RL.RING_LINE_BOARDS >= 0.5);
}
// lane marks dim while marks are up; own colour numbers (LaneBuilder: marks 0.9, 0.86, 0.72; wood 0.46, 0.33, 0.2)
{
  check("no dim for a make", RL.laneMarkDim("MADE", 5) === 0);
  check("no dim before the reveal", RL.laneMarkDim("DRIFT", 0) === 0 && RL.laneMarkDim("DRIFT", NaN) === 0);
  check("dim follows the first bloom", near(RL.laneMarkDim("DRIFT", 0.15), 0.5) && RL.laneMarkDim("AIM", 0.3) === 1 && RL.laneMarkDim("UNSURE", 9) === 1);
  const lane = grey([0.9, 0.86, 0.72]) * RL.LANE_MARK_DIM, wood = grey([0.46, 0.33, 0.2]);
  check("amber is >= 0.3 brighter than the dimmed lane marks", grey(RL.AMBER_RGBA) - lane >= 0.3, grey(RL.AMBER_RGBA) - lane);
  check("green is brighter than the dimmed lane marks (>= 0.08)", grey(RL.GREEN_RGBA) - lane >= 0.08, grey(RL.GREEN_RGBA) - lane);
  check("dimmed lane marks stay above the wood (>= 0.05)", lane - wood >= 0.05, lane - wood);
}
check("made check clear of the text by >= 1 cm", RL.madeCheckClearCm() >= 1, RL.madeCheckClearCm());
check("stalk: none for Made., the text's height for a miss", RL.stalkHeight("MADE", 4) === 0 && RL.stalkHeight("DRIFT", 9.7) === 9.7 && RL.stalkHeight("AIM", 0) === 0);
console.log(`reveal_layout: ${n} checks, ${bad} failed (labels ${JSON.stringify(kinds)})`);
process.exitCode = bad === 0 ? 0 : 1;

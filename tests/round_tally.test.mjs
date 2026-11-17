// node tests/round_tally.test.mjs -> exit 0 = pass. Flow/RoundTally.ts (the
// round's counts), Reveal/RoundCardLayout.ts (the card's words and places) and
// the round flow in Flow/WimFlow.ts (sixth reveal -> "See round" -> card ->
// "Round 2" -> ... -> "Start over").
//   A. all 776 reference cases fed through rounds of six at the tally level:
//      every round's counts equal the test's own count of the same labels, the
//      buckets sum to the leaves, a second roll of a leave ("Again") changes
//      nothing, and the totals over all rounds equal the case set's own totals;
//   B. the same through the real flow (synthetic pose streams: hold -> walk ->
//      stop -> roll -> reveal), every case whose leave is in the two rounds,
//      both hands: the card's cells equal the test's own count of the labels
//      the cases carry (lens_says);
//   C. the card: words, cells, placement inside the measured frame.
import "./ts_hooks.mjs";
import { join } from "node:path";
import { ROOT, loadCases } from "./case_runner.mjs";

const T = await import(join(ROOT, "Assets", "Scripts", "Flow", "RoundTally.ts"));
const C = await import(join(ROOT, "Assets", "Scripts", "Reveal", "RoundCardLayout.ts"));
const F = await import(join(ROOT, "Assets", "Scripts", "Flow", "WimFlow.ts"));
const S = await import(join(ROOT, "Assets", "Scripts", "Lane", "LaneState.ts"));
const RL = await import(join(ROOT, "Assets", "Scripts", "Reveal", "RevealLayout.ts"));
const SR = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; if (bad < 25) console.log(`FAIL ${name} ${d}`); } };
const key = (l) => l.slice().sort((a, b) => a - b).join("-");
const cases = loadCases();

// own bucket for a label (the brief's five causes + made)
const ownKey = (l) => l === "MADE" ? "made" : l === "DRIFT" ? "walk" : l === "START" ? "start" : l === "AIM" ? "aim"
  : l === "UNSURE" ? "unsure" : /^MIXED:/.test(l) ? "mixed" : null;
const KEYS = ["made", "start", "aim", "walk", "mixed", "unsure"];
const ownCount = (labels) => {
  const c = { leaves: labels.length, made: 0, start: 0, aim: 0, walk: 0, mixed: 0, unsure: 0 };
  for (const l of labels) c[ownKey(l)]++;
  return c;
};
const same = (a, b) => a.leaves === b.leaves && KEYS.every((k) => a[k] === b[k]);

// ---- A. tally level, all 776 cases in rounds of six
check("ROUND_LEN is 6", T.ROUND_LEN === 6);
check("every case label has a bucket", cases.every((c) => T.causeKey(c.lens_says) === ownKey(c.lens_says) && ownKey(c.lens_says) !== null));
check("unknown label -> null", T.causeKey("STRIKE") === null && T.causeKey("") === null);
{
  // labels from the port on the case's numbers (not copied from the file)
  const labels = cases.map((c) => SR.computeRoll(c.hand, c.leave.split("-").map(Number), c.start, c.aim, c.foul,
    { expectedDrift: c.expected_drift, reportedMade: c.reported_made }).label);
  check("port label = lens_says on all 776", labels.every((l, i) => l === cases[i].lens_says));
  const tally = new T.RoundTally();
  const total = ownCount([]);
  let rounds = 0, badRounds = 0, badSum = 0, badAgain = 0, badComplete = 0;
  for (let k = 0; k * 6 < labels.length; k++) {
    const chunk = labels.slice(k * 6, k * 6 + 6);
    const round = (k % 2) + 1;
    if (round === 1) tally.reset();
    chunk.forEach((l, i) => { if (!tally.record(round, i, l)) badRounds++; });
    const got = tally.counts(round), want = ownCount(chunk);
    rounds++;
    if (!same(got, want)) badRounds++;
    if (got.made + got.start + got.aim + got.walk + got.mixed + got.unsure !== got.leaves || got.missed !== got.leaves - got.made) badSum++;
    if (tally.complete(round) !== (chunk.length === 6)) badComplete++;
    // "Again": a second roll of each leave, with a different label, changes nothing
    chunk.forEach((l, i) => { if (tally.record(round, i, l === "MADE" ? "DRIFT" : "MADE")) badAgain++; });
    if (!same(tally.counts(round), want)) badAgain++;
    // the other round is untouched by this one
    if (round === 2 && !same(tally.counts(1), ownCount(labels.slice((k - 1) * 6, k * 6)))) badRounds++;
    for (const key2 of KEYS) total[key2] += got[key2];
    total.leaves += got.leaves;
  }
  check(`776 cases in ${rounds} rounds: counts = own count`, badRounds === 0, badRounds);
  check("buckets sum to the leaves in every round", badSum === 0, badSum);
  check("complete only with six leaves", badComplete === 0, badComplete);
  check("a second roll of a leave never counts", badAgain === 0, badAgain);
  const all = ownCount(cases.map((c) => c.lens_says));
  check("totals over all rounds = the case set's totals", same(total, all) && total.leaves === 776, JSON.stringify(total) + " vs " + JSON.stringify(all));
  console.log(`  tally: ${rounds} rounds, totals ${JSON.stringify(total)}`);
  const t2 = new T.RoundTally();
  check("positions outside the rounds are not counted", !t2.record(0, -1, "MADE") && !t2.record(3, 0, "MADE") && !t2.record(1, 6, "MADE") && !t2.record(1, 0.5, "MADE") && t2.counts(1).leaves === 0);
  check("an unknown label is not counted", !t2.record(1, 0, "STRIKE") && t2.counts(1).leaves === 0);
  check("has()", t2.record(1, 0, "MADE") && t2.has(1, 0) && !t2.has(1, 1) && !t2.has(2, 0));
  t2.reset();
  check("reset empties both rounds", t2.counts(1).leaves === 0 && t2.counts(2).leaves === 0 && !t2.has(1, 0));
}

// ---- B. through the real flow
const W = 41.5 * 2.54, BW = W / 39;
const xOf = (b, hand) => hand === "L" ? -W / 2 + (b - 0.5) * BW : W / 2 - (b - 0.5) * BW;
const yawTo = (xs, zs, xt) => Math.atan2(xt - xs, zs + 457.2) * 180 / Math.PI;
const view = (yawDeg, pitchDeg) => {
  const y = yawDeg * Math.PI / 180, p = pitchDeg * Math.PI / 180;
  return { x: Math.sin(y) * Math.cos(p), y: Math.sin(p), z: -Math.cos(y) * Math.cos(p) };
};
function st(x, z, yaw, t, hand) {
  const s = S.emptyState(hand);
  S.updateState(s, { x, y: 150, z }, view(yaw, -28), t);
  return s;
}
let clock = 10;
/** hold 1.2 s -> walk 2 s to the foul board -> stand; returns the steps seen. */
function play(fl, c) {
  const hand = c.hand, xs = xOf(c.start, hand), xf = xOf(c.foul, hand), yaw = yawTo(xs, 430, xOf(c.aim, hand));
  fl.declaredWalk = c.expected_drift;
  const seen = { locked: 0, released: 0, revealed: 0, card: 0 };
  const t0 = clock;
  for (let k = 0; k < 400 && fl.state.phase !== "REVEAL"; k++) {
    const t = k * 0.04;
    const f = Math.min(Math.max((t - 1.2) / 2, 0), 1);
    const step = fl.update(st(xs + (xf - xs) * f, 430 * (1 - f), yaw, t0 + t, hand));
    if (step.justLocked) seen.locked++;
    if (step.justReleased) seen.released++;
    if (step.justRevealed) seen.revealed++;
    if (step.cardOpened) seen.card++;
    clock = t0 + t;
  }
  clock += 1;
  return seen;
}
const ROUND_LEAVES = [[[10], [7], [6], [4], [3, 9], [2, 8]], [[3], [2], [9], [8], [6, 10], [4, 7]]]; // own copy of the two rounds
{
  let drives = 0, badLabel = 0, badFlow = 0, badCard = 0, badNext = 0, badAgain = 0, cards = 0;
  const used = new Set();
  for (const hand of ["R", "L"]) {
    const group = {};
    for (const c of cases) {
      if (c.hand !== hand || c.reported_made !== null) continue;
      (group[c.rh_equivalent] = group[c.rh_equivalent] || []).push(c);
    }
    const sessions = Math.max(...ROUND_LEAVES.flat().map((l) => group[key(l)].length));
    const fl = new F.WimFlow(hand);
    for (let s = 0; s < sessions; s++) {
      fl.startOver();
      const want = [[], []];
      for (let r = 1; r <= 2; r++) {
        for (let i = 0; i < 6; i++) {
          const g = group[key(ROUND_LEAVES[r - 1][i])];
          const c = g[s % g.length];
          if (fl.state.round !== r || fl.state.leaveIndex !== i || fl.state.phase !== "CHOOSING" || key(fl.state.rhLeave) !== c.rh_equivalent) badFlow++;
          if (fl.plantRoundCase(c.id) === null || fl.state.plantedCase !== c.id || fl.state.round !== r || fl.state.leaveIndex !== i) badFlow++;
          const seen = play(fl, c);
          drives++;
          used.add(c.id);
          if (fl.state.phase !== "REVEAL" || seen.locked !== 1 || seen.released !== 1 || seen.revealed !== 1 || !fl.state.rollCounted) badFlow++;
          if (!fl.roll || fl.roll.label !== c.lens_says) badLabel++;
          want[r - 1].push(c.lens_says);
          if (fl.nextLabel() !== (i < 5 ? "Next leave" : "See round")) badNext++;
          // every fifth session: "Again" on the third leave with another case of the same leave; it must not count
          if (s % 5 === 0 && i === 2) {
            const before = JSON.stringify(fl.tally.counts(r));
            fl.again();
            const c2 = g[(s + 1) % g.length];
            if (fl.state.phase !== "CHOOSING" || fl.state.round !== r || fl.state.leaveIndex !== i) badAgain++;
            play(fl, c2);
            drives++;
            if (fl.state.phase !== "REVEAL" || fl.state.rollCounted || JSON.stringify(fl.tally.counts(r)) !== before) badAgain++;
          }
          fl.nextLeave();
        }
        // the card
        cards++;
        const step = fl.update(st(0, 0, 0, clock, hand));
        if (fl.state.phase !== "ROUND_CARD" || !step.cardOpened || fl.update(st(0, 0, 0, clock + 0.02, hand)).cardOpened) badFlow++;
        if (fl.state.readout !== "") badFlow++;
        fl.again(); // no "Again" on the card
        if (fl.state.phase !== "ROUND_CARD") badFlow++;
        const table = C.cardTable(fl.tally, C.cardRounds(fl.state.round));
        if (table.rounds.join() !== (r === 1 ? "1" : "1,2")) badCard++;
        for (let q = 0; q < r; q++) {
          const own = ownCount(want[q]);
          const cell = (k) => table.rows.filter((row) => row.key === k)[0].cells[q];
          if (cell("header") !== "Round " + (q + 1) || cell("made") !== `${own.made} of 6` || cell("sub") !== "") badCard++;
          for (const k of ["start", "aim", "walk", "mixed", "unsure"]) if (cell(k) !== String(own[k])) badCard++;
          if (!same(fl.tally.counts(q + 1), own)) badCard++;
        }
        if (fl.nextLabel() !== (r === 1 ? "Round 2" : "Start over")) badNext++;
        fl.nextLeave();
        if (r === 1 && (fl.state.round !== 2 || fl.state.leaveIndex !== 0 || fl.state.phase !== "CHOOSING" || fl.tally.counts(1).leaves !== 6)) badFlow++;
        if (r === 2 && (fl.state.round !== 1 || fl.state.leaveIndex !== 0 || fl.state.phase !== "CHOOSING" || fl.tally.counts(1).leaves !== 0 || fl.tally.counts(2).leaves !== 0)) badFlow++;
      }
    }
  }
  check(`flow: ${drives} rolls, label = lens_says`, badLabel === 0, badLabel);
  check("flow: round positions, one lock / release / reveal per roll, counted once", badFlow === 0, badFlow);
  check(`flow: ${cards} cards, every cell = own count of the planted labels`, badCard === 0, badCard);
  check("flow: the button reads Next leave x5, See round, then Round 2 / Start over", badNext === 0, badNext);
  check("flow: an Again roll never changes the round's counts", badAgain === 0, badAgain);
  check("flow: every round-leave case without a bowler's report was played", used.size === cases.filter((c) => c.reported_made === null && ROUND_LEAVES.flat().some((l) => key(l) === c.rh_equivalent)).length, used.size);
  console.log(`  flow: ${drives} rolls over ${cards} round cards, ${used.size} distinct cases`);
}
{
  // planted outside the rounds: never counted; plantRoundCase refuses a case of another leave or hand
  const fl = new F.WimFlow("R");
  const c = cases.find((q) => q.id === "C219");
  fl.plantCase("C219");
  play(fl, c);
  check("a case planted outside the rounds is not counted", fl.state.phase === "REVEAL" && !fl.state.rollCounted && fl.tally.counts(1).leaves === 0 && fl.nextLabel() === "Next leave");
  fl.startOver();
  check("plantRoundCase: wrong leave -> null", fl.plantRoundCase("C146") === null && fl.plantRoundCase("C999") === null && fl.state.plantedCase === null);
  check("plantRoundCase: wrong hand -> null", fl.plantRoundCase("C603") === null && fl.state.hand === "R");
  check("plantRoundCase: the dealt leave -> planted, still round 1 leave 1", fl.plantRoundCase("C219") !== null && fl.state.round === 1 && fl.state.leaveIndex === 0 && fl.planted.foul === 28);
  // walking the rounds without rolling (the old hook) still goes 1 -> 2 -> 1 and clears the counts on the way round
  fl.startOver();
  fl.tally.record(1, 0, "MADE");
  for (let k = 0; k < 12; k++) fl.nextLeave();
  check("nextLeave x12 without rolls: back to round 1 leave 1, counts cleared", fl.state.round === 1 && fl.state.leaveIndex === 0 && fl.tally.counts(1).leaves === 0);
}

// ---- C. the card
{
  const words = C.CARD_ROWS.map((r) => r.label).join(" | ");
  check("card rows", words === " | Made | Misses by cause | Start | Aim | Walk | Two causes | No clear cause", words);
  const copy = words + " " + [F.NEXT_LEAVE_LABEL, F.SEE_ROUND_LABEL, F.ROUND_2_LABEL, F.START_OVER_LABEL].join(" ");
  check("no score, no praise, no exclamation in the card's copy", !/score|point|great|good|nice|well|bravo|perfect|awesome|%|!/i.test(copy), copy);
  check("button copy", F.NEXT_LEAVE_LABEL === "Next leave" && F.SEE_ROUND_LABEL === "See round" && F.ROUND_2_LABEL === "Round 2" && F.START_OVER_LABEL === "Start over");
  check("cardRounds", C.cardRounds(1).join() === "1" && C.cardRounds(2).join() === "1,2");
  const t = new T.RoundTally();
  ["MADE", "DRIFT", "DRIFT", "MADE", "START", "MADE"].forEach((l, i) => t.record(1, i, l));
  ["MADE", "MADE", "AIM", "MADE", "MADE", "MADE"].forEach((l, i) => t.record(2, i, l));
  const tb = C.cardTable(t, [1, 2]);
  const col = (q) => tb.rows.map((r) => r.cells[q]).join("|");
  check("card after round 2, round 1 column", col(0) === "Round 1|3 of 6||1|0|2|0|0", col(0));
  check("card after round 2, round 2 column", col(1) === "Round 2|5 of 6||0|1|0|0|0", col(1));
  check("card after round 1 has one column", C.cardTable(t, [1]).rows.every((r) => r.cells.length === 1));
  // placement: inside the measured frame with margin, from the foul-line look (own projection)
  const R2D = 180 / Math.PI;
  for (const nCols of [1, 2]) {
    for (const z of [0, 20, 40, -10]) {
      const eye = { x: 0, y: 150, z };
      const p = C.placeCard(eye, 0, nCols);
      const pr = 28 / R2D;
      const fw = { y: -Math.sin(pr), z: -Math.cos(pr) }, upv = { y: Math.cos(pr), z: -Math.sin(pr) };
      const uv = (x, y, zz) => {
        const rx = x - eye.x, ry = y - eye.y, rz = zz - eye.z;
        const d = ry * fw.y + rz * fw.z;
        return { u: 0.5 + (rx / d) / (2 * Math.tan(32.28 / 2 / R2D)), v: 0.5 - ((ry * upv.y + rz * upv.z) / d) / (2 * Math.tan(36.59 / 2 / R2D)) };
      };
      const hgt = C.cardHeight();
      const corners = [uv(p.top.x - p.totalW / 2, p.top.y, p.top.z), uv(p.top.x + p.totalW / 2, p.top.y, p.top.z),
        uv(p.top.x - p.totalW / 2, p.top.y - hgt, p.top.z), uv(p.top.x + p.totalW / 2, p.top.y - hgt, p.top.z)];
      check(`card ${nCols} col, z ${z}: inside u/v 0.04..0.96`, corners.every((c) => c.u >= 0.04 && c.u <= 0.96 && c.v >= 0.04 && c.v <= 0.96), JSON.stringify(corners));
      check(`card ${nCols} col, z ${z}: columns left to right, button last`, p.labelX === -p.totalW / 2 && p.colX.length === nCols &&
        p.colX[0] >= p.labelX + C.CARD_LABEL_W_CM && (nCols === 1 || p.colX[1] >= p.colX[0] + C.CARD_COL_W_CM) &&
        p.buttonX - RL.BUTTON_W_CM / 2 >= p.colX[nCols - 1] + C.CARD_COL_W_CM && Math.abs(p.buttonX + RL.BUTTON_W_CM / 2 - p.totalW / 2) < 1e-9);
      check(`card ${nCols} col, z ${z}: top where the sentence's top was`, Math.abs(p.top.y - RL.placeSentence(eye, 0).top.y) < 1e-9);
    }
  }
  check("card no taller than the sentence band's room at the line", C.cardHeight() <= RL.placeSentence({ x: 0, y: 150, z: 0 }, 0).maxHeightCm, C.cardHeight());
}
console.log(`round_tally: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

// node tests/reveal_layout.test.mjs -> exit 0 = pass. Reveal/RevealLayout.ts:
// marks on the measured boards (own board formula), colours and glow by the
// rule, MADE -> no marks, bloom order, the sentence band clear of every mark
// and inside the measured frame, buttons beside the sentence. Session 10: the two
// lines (the ball's path, the plan's path), the words beside their marks, and
// everything inside the frame at 20 deg down as well as 28.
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
  // the bracket and the start row stay off the lane dots row (213.36 cm, dots 2.54 cm): since session 10 the
  // bracket is short of the dots and the start row past them, both by >= 1.5 cm at rest and >= 0.5 cm at the glow's peak
  check(`${c.id} bracket short of the dots`, -by["Walk Bracket"].z + RL.BRACKET_BAR_CM / 2 <= 213.36 - 1.27 - 1.5 && -by["Walk Bracket"].z + (RL.BRACKET_BAR_CM / 2) * 1.18 <= 213.36 - 1.27 - 0.5);
  check(`${c.id} start row past the dots`, -by["Plan Tick"].z - RL.TICK_LEN_CM / 2 >= 213.36 + 1.27 + 1.5 && -by["Plan Tick"].z - (RL.TICK_LEN_CM / 2) * 1.18 >= 213.36 + 1.27 + 0.5);
  // session 10: everything at the feet lies between 204 and 231 cm past the foul line (203.4 at the glow's peak):
  // from an eye 10 cm past the line, 150 cm up, 203.4 cm is 37.8 deg below level, inside a 20 deg look (38.3)
  {
    const legEnd = -by["Walk Bracket"].z - RL.BRACKET_BAR_CM / 2 - RL.BRACKET_LEG_CM, legGlow = -by["Walk Bracket"].z - (RL.BRACKET_BAR_CM / 2 + RL.BRACKET_LEG_CM) * 1.18;
    check(`${c.id} the bracket's legs end no nearer than 204 cm (203.4 at the glow's peak)`, legEnd >= 204 - 1e-9 && legGlow >= 203.4, `${legEnd} ${legGlow}`);
    check(`${c.id} the start row ends by 231 cm`, -by["Plan Tick"].z + RL.TICK_LEN_CM / 2 <= 231 + 1e-9 && -by["Start Strip"].z + RL.STRIP_LEN_CM / 2 <= 231);
    check(`${c.id} the strip fits inside the tick's outline along the lane`, RL.STRIP_LEN_CM <= RL.TICK_LEN_CM - 2 * RL.TICK_LINE_CM - 1.5);
  }
}
check("every label kind seen", ["MADE", "START", "DRIFT", "AIM", "UNSURE"].every((k) => kinds[k] > 0) && Object.keys(kinds).some((k) => k.startsWith("MIXED")), JSON.stringify(kinds));
const near = (a, b) => Math.abs(a - b) < 1e-9;
check("bloom order", near(RL.bloom("start", 0.15), 0.5) && RL.bloom("walk", 0.15) === 0 && near(RL.bloom("walk", 0.6), 1) && near(RL.bloom("aim", 0.75), 0.5) && near(RL.bloom("aim", 0.9), 1));
check("glow off before 0.9 s", RL.glowPulse(0.89) === 0 && RL.glowPulse(0.9 + RL.GLOW_PERIOD_S / 2) > 0.99);
const grey = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
check("amber and green differ in brightness by >= 0.15", grey(RL.AMBER_RGBA) - grey(RL.GREEN_RGBA) >= 0.15, `${grey(RL.AMBER_RGBA)} ${grey(RL.GREEN_RGBA)}`);
check("glow parts", RL.glowParts("MIXED:aim+drift").join() === "aim,walk" && RL.glowParts("UNSURE").length === 0 && RL.glowParts("DRIFT").join() === "walk");

// ---- session 10 (judge round 2, fix 11): the two lines, the words beside the marks, and both looks.
// Own numbers throughout: the brief's lane (41.5 in, 39 boards, arrows 15 ft, head pin 60 ft, deck 34 3/16 in
// more), offset 6, the eye 150 cm up, the measured frame 32.28 x 36.59 deg, and an own pinhole projection with
// the head's yaw and pitch. On every miss of the case set, from three eye spots of the release zone (10 cm past
// the foul line, on it, 40 cm behind; over the foul board, heading as the walk began) and three looks (20, 24
// and 28 deg down):
//   - each line's pieces run exactly along the own straight line, foul line -> the deck's end (or the lane's
//     edge), contiguous, ball amber / plan green, the middle piece faint; none for a make;
//   - every mark (at its glow's peak) and every label is inside the frame, margin 0.01;
//   - no label covers a mark, another label or any part of either line; none is behind the sentence's band;
//   - a label is beside its own mark: on the lane (1 cm of grace), level with the mark;
//   - at 20 deg every pin of the leave (base to top) and both lines' far ends are inside the frame too.
{
  const R2Dl = 180 / Math.PI, FH = 32.28, FV = 36.59, EYE = 150, IN = 2.54;
  const ARROWS = 457.2, DECK_END = (720 + 34.1875) * IN, ROW = 12 * Math.sqrt(3) / 2 * IN, RING_NEAR = ARROWS - 5.6 * BW * 2.6 / 2, START_ROW_FAR = 231;
  const AMBER = [1.0, 0.8, 0.38], GREEN = [0.3, 0.68, 0.36], WOODC = [0.46, 0.33, 0.2];
  const LAT = { 1: 0, 2: 6, 3: -6, 4: 12, 5: 0, 6: -12, 7: 18, 8: 6, 9: -6, 10: -18 }, PROW = { 1: 0, 2: 1, 3: 1, 4: 2, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 3 };
  const own = (b) => { const r = Math.round(b * 2) / 2; return r % 1 === 0 ? String(r) : r.toFixed(1); };
  const lumOf = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const cam = (eye, yaw, pitchDown) => {
    const y = yaw / R2Dl, p = pitchDown / R2Dl;
    const ff = { x: Math.sin(y), z: -Math.cos(y) }, rt = { x: Math.cos(y), z: Math.sin(y) };
    const fw = { x: ff.x * Math.cos(p), y: -Math.sin(p), z: ff.z * Math.cos(p) }, up = { x: ff.x * Math.sin(p), y: Math.cos(p), z: ff.z * Math.sin(p) };
    return (x, yy, z) => {
      const r = { x: x - eye.x, y: yy - eye.y, z: z - eye.z };
      const d = r.x * fw.x + r.y * fw.y + r.z * fw.z;
      return { u: 0.5 + (r.x * rt.x + r.z * rt.z) / d / (2 * Math.tan(FH / 2 / R2Dl)), v: 0.5 - (r.x * up.x + r.y * up.y + r.z * up.z) / d / (2 * Math.tan(FV / 2 / R2Dl)), d };
    };
  };
  const box = (pr, pts) => { let b = [9, 9, -9, -9]; for (const [x, y, z] of pts) { const s = pr(x, y, z); if (s.d <= 0) return [-9, -9, 9, 9]; b = [Math.min(b[0], s.u), Math.min(b[1], s.v), Math.max(b[2], s.u), Math.max(b[3], s.v)]; } return b; };
  const ins = (b, m) => b[0] >= m && b[1] >= m && b[2] <= 1 - m && b[3] <= 1 - m;
  const apartB = (p, q) => p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1];
  const hasPaths = typeof RL.ghostPaths === "function";
  check("the layout draws the two lines (ghostPaths)", hasPaths);
  let misses = 0, pieces = 0, gutterEnds = 0, worstFrame = 9, onePlace = 0, farFromMark = 0, worstOwn = 0, worstOver = 0;
  for (const c of loadCases()) {
    const r = SR.computeRoll(c.hand, leaveOf(c.leave), c.start, c.aim, c.foul, { expectedDrift: c.expected_drift, reportedMade: c.reported_made });
    const P = hasPaths ? RL.ghostPaths(r) : [];
    if (r.label === "MADE") { check(`${c.id} MADE: no lines, no labels`, P.length === 0 && RL.markLabels(r).length === 0); continue; }
    misses++;
    // own lines: the ball's from (foul - 6) through the aim, the plan's from (stand - 6) through the target
    const stand = r.planStart + c.expected_drift;
    const lines = [{ who: "ball", name: "Ball Path", b0: c.foul - 6, b1: c.aim, rgb: AMBER }, { who: "plan", name: "Plan Path", b0: stand - 6, b1: r.planTarget, rgb: GREEN }];
    for (const l of lines) {
      l.x = (d) => xOf(l.b0 + (l.b1 - l.b0) * d / ARROWS, c.hand);
      const k = (l.x(ARROWS) - l.x(0)) / ARROWS;
      const out = k > 0 ? (W / 2 - l.x(0)) / k : k < 0 ? (-W / 2 - l.x(0)) / k : Infinity;
      l.end = Math.min(DECK_END, out);
      if (out < DECK_END) gutterEnds++;
      const mine = P.filter((q) => q.who === l.who);
      const cuts = [0, START_ROW_FAR, RING_NEAR, l.end];
      check(`${c.id} ${l.name}: three pieces, Near / Mid / Far`, mine.length === 3 && mine.map((q) => q.piece).join() === "Near,Mid,Far" && mine.every((q) => q.name === l.name + " " + q.piece), mine.map((q) => q.name).join());
      mine.forEach((q, i) => {
        pieces++;
        check(`${c.id} ${q.name} runs along the own line`, Math.abs(q.d0 - cuts[i]) < 1e-6 && Math.abs(q.d1 - cuts[i + 1]) < 1e-6 && Math.abs(q.x0 - l.x(cuts[i])) < 1e-6 && Math.abs(q.x1 - l.x(cuts[i + 1])) < 1e-6, `${q.d0}..${q.d1}`);
        const amberish = q.rgba[0] > q.rgba[1];
        check(`${c.id} ${q.name} colour`, amberish === (l.who === "ball") && (i === 1
          ? q.faint && lumOf(q.rgba) <= lumOf(l.rgb) - 0.1 && lumOf(q.rgba) >= lumOf(WOODC) + 0.04
          : !q.faint && q.rgba.slice(0, 3).every((v, j) => Math.abs(v - l.rgb[j]) < 1e-9)), q.rgba.join());
      });
      // the same line the roll uses: where the Lens's ball is at the arrows and at the line's end
      if (l.who === "ball") check(`${c.id} the ball's line is the roll's line`, Math.abs(xOf(SR.ballBoardAt(r.laydown, r.aim, l.end), c.hand) - l.x(l.end)) < 1e-6 && Math.abs(l.end - Math.min(DECK_END, r.gutterDistCm)) < 1e-6);
    }
    // cause -> effect in the model's own terms: the plan's line touches every pin of the leave, the ball's line misses a standing one
    const pin = (p) => { const q = c.hand === "L" ? { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 }[p] : p; return { x: (c.hand === "L" ? 1 : -1) * LAT[q] * IN, d: 720 * IN + PROW[q] * ROW }; };
    const perp = (l, p) => { const q = pin(p), k = (l.x(ARROWS) - l.x(0)) / ARROWS; return Math.abs(q.x - (l.x(0) + k * q.d)) / Math.sqrt(1 + k * k); };
    const CR = (8.5 + 4.766) / 2 * IN;
    check(`${c.id} the plan's line passes every pin within the contact distance`, leaveOf(c.leave).every((p) => perp(lines[1], p) <= CR));
    if (r.reportedMade !== false && r.standing.length) check(`${c.id} the ball's line passes a standing pin outside it (or leaves the lane first)`, r.standing.some((p) => perp(lines[0], p) > CR || lines[0].end < pin(p).d));

    const marks = RL.revealMarks(r);
    const xf = xOf(c.foul, c.hand), yaw = Math.atan2(xOf(c.aim, c.hand) - xOf(c.start, c.hand), 430 + ARROWS) * R2Dl;
    const places = new Set();
    for (const z of [-10, 0, 40]) {
      const eye = { x: xf, y: EYE, z };
      const L = RL.markLabels(r, eye);
      places.add(L.map((l) => l.x.toFixed(2)).join());
      check(`${c.id} z ${z}: five labels, one per mark`, L.length === 5 && new Set(L.map((k) => k.mark)).size === 5 && L.every((l) => marks.some((m) => m.name === l.mark && m.part === l.part)));
      if (L.length !== 5) continue;
      const by = Object.fromEntries(L.map((k) => [k.name, k]));
      check(`${c.id} z ${z}: words`, by["Start Strip Label"].text === "you" && by["Aim Dot Label"].text === "you" && by["Walk Bracket Label"].text === "walk" &&
        by["Plan Tick Label"].text === "plan " + own(r.planStart) && by["Target Ring Label"].text === "plan " + own(r.planTarget));
      for (const l of L) {
        const m = marks.find((k) => k.name === l.mark);
        const hw = l.halfW ?? 99;
        check(`${c.id} z ${z} ${l.name}: width reserved >= 0.56 cap per letter`, hw >= l.text.length * 0.56 * l.capCm / 2, String(hw));
        const over = Math.abs(l.x) + hw - W / 2;
        worstOver = Math.max(worstOver, over);
        check(`${c.id} z ${z} ${l.name}: on the lane (1 cm of grace)`, over <= 1, over.toFixed(2));
        // level with its mark: its foot within the mark's own stretch of lane (the bracket: its legs)
        const m0 = m.kind === "bracket" ? -m.z - 0.8 - RL.BRACKET_LEG_CM : -m.z - m.len / 2, m1 = m.kind === "bracket" ? -m.z + 0.8 : -m.z + m.len / 2;
        check(`${c.id} z ${z} ${l.name}: level with its mark`, -l.z >= m0 - 1e-9 && -l.z <= m1 + 1e-9, `${-l.z} vs ${m0}..${m1}`);
        const ownGap = Math.max(l.x - hw - (m.x + m.w / 2), (m.x - m.w / 2) - (l.x + hw));
        check(`${c.id} z ${z} ${l.name}: beside its mark, not on it, no further than 25 cm`, ownGap >= 1 && ownGap <= 25, ownGap.toFixed(2));
        if (z === 0) { worstOwn = Math.max(worstOwn, ownGap); if (ownGap > 12) farFromMark++; }
        check(`${c.id} z ${z} ${l.name}: cap >= 0.6 deg`, Math.atan2(l.capCm, Math.hypot(EYE - l.y, -l.z + z)) * R2Dl >= 0.6);
        // outside the sentence's band (wholly above its top or below its bottom)
        const band = RL.sentenceBand(eye), top = l.capCm * 1.55;
        const depTop = Math.atan2(EYE - top, z - l.z) * R2Dl, depBot = Math.atan2(EYE, z - l.z) * R2Dl;
        check(`${c.id} z ${z} ${l.name}: outside the sentence band`, Math.max(band.top - depBot, depTop - band.bottom) > 0.3, `${depTop.toFixed(2)}..${depBot.toFixed(2)} vs ${band.top.toFixed(2)}..${band.bottom.toFixed(2)}`);
      }
      for (const pitch of [20, 24, 28]) {
        const pr = cam(eye, yaw, pitch);
        const g = 1.18;
        const mb = marks.map((m) => {
          const zl = m.kind === "bracket" ? [m.z - 0.8 * g, m.z + (0.8 + RL.BRACKET_LEG_CM) * g] : [m.z - m.len * g / 2, m.z + m.len * g / 2];
          const hw = m.kind === "bracket" ? m.w / 2 + 0.45 : m.w * g / 2;
          return { n: m.name, b: box(pr, [[m.x - hw, 0, zl[0]], [m.x + hw, 0, zl[0]], [m.x - hw, 0, zl[1]], [m.x + hw, 0, zl[1]]]) };
        });
        const lb = L.map((l) => ({ n: l.name, b: box(pr, [[l.x - l.halfW, 0, l.z], [l.x + l.halfW, 0, l.z], [l.x - l.halfW, l.capCm * 1.55, l.z], [l.x + l.halfW, l.capCm * 1.55, l.z]]) }));
        const tag = `${c.id} z ${z} pitch ${pitch}`;
        for (const m of mb.concat(lb)) { worstFrame = Math.min(worstFrame, m.b[1], 1 - m.b[3], m.b[0], 1 - m.b[2]); check(`${tag}: ${m.n} inside the frame`, ins(m.b, 0.01), m.b.map((v) => v.toFixed(3)).join()); }
        check(`${tag}: no label over a mark`, lb.every((l) => mb.every((m) => apartB(l.b, m.b))));
        check(`${tag}: labels clear of each other`, lb.every((p, i) => lb.every((q, j) => j <= i || apartB(p.b, q.b))));
        let hit = "";
        for (const ln of lines) for (let d = 150; d <= Math.min(ln.end, 700) && !hit; d += 1) for (const sd of [-0.5, 0, 0.5]) {
          const s = pr(ln.x(d) + sd * BW, 0, -d);
          for (const l of lb) if (s.u > l.b[0] && s.u < l.b[2] && s.v > l.b[1] && s.v < l.b[3]) hit = `${l.n} over the ${ln.name} at ${d} cm`;
        }
        check(`${tag}: no label in front of a line`, hit === "", hit);
        if (pitch === 20) {
          check(`${tag}: every pin of the leave inside the frame, base to top`, leaveOf(c.leave).every((p) => { const q = pin(p); return ins(box(pr, [[q.x, 0, -q.d], [q.x, 15 * IN, -q.d]]), 0); }));
          check(`${tag}: both lines' far ends inside the frame`, lines.every((ln) => ins(box(pr, [[ln.x(ln.end), 0, -ln.end]]), 0)));
        }
      }
    }
    if (places.size === 1) onePlace++;
  }
  check("lines and labels were checked on every miss", misses === 538, String(misses));
  check("some lines end at the lane's edge", gutterEnds > 50, String(gutterEnds));
  if (hasPaths) {
    const nearT = (a, b) => Math.abs(a - b) < 1e-9;
    check("draw-in: the ball's line 0..0.45 s, then the plan's 0.45..0.9 s, both whole when the sentence comes", nearT(RL.PATH_DRAW_S, 0.45) && nearT(RL.pathGrow("ball", 0.225), 0.5) && nearT(RL.pathGrow("ball", 0.45), 1) && RL.pathGrow("plan", 0.44) === 0 && nearT(RL.pathGrow("plan", 0.675), 0.5) && RL.pathGrow("plan", RL.GLOW_AT_S) === 1 && RL.pathGrow("ball", -1) === 0 && RL.pathGrow("ball", 5) === 1);
    const far = { who: "ball", d0: 437.5, d1: 1915.6, endCm: 1915.6 };
    check("draw-in: a piece grows from its own near end", RL.pieceGrow(far, 0.05) === 0 && RL.pieceGrow(far, 0.45) === 1 && RL.pieceGrow({ who: "ball", d0: 0, d1: 231, endCm: 1915.6 }, 0.45 * 231 / 1915.6 / 2) > 0.49);
    check("the lines are one board wide", RL.PATH_W_BOARDS === 1);
  }
  console.log(`  session 10: ${misses} misses, ${pieces} line pieces (${gutterEnds} lines end at the lane's edge); least room inside the frame over 20 / 24 / 28 deg ${worstFrame.toFixed(3)} of the frame; labels: ${onePlace} misses place them alike from all three eye spots, furthest from its own mark ${worstOwn.toFixed(1)} cm (${farFromMark} labels over 12 cm), most past the lane's edge ${Math.max(worstOver, 0).toFixed(2)} cm`);
}

// sentence: from eyes at the line and 40 cm behind, heading straight, pitch -28
const R2D = 180 / Math.PI;
for (const z of [0, 20, 40, -10]) {
  const eye = { x: 0, y: 150, z };
  const band = RL.sentenceBand(eye);
  const p = RL.placeSentence(eye, 0);
  const dep = (pt) => Math.atan2(eye.y - pt.y, eye.z - pt.z) * R2D;
  const markDeps = [Math.atan2(150, z + 457.2 - 15), Math.atan2(150, z + 224 + 7), Math.atan2(150, z + 209.6 + 0.8)].map((a) => a * R2D);
  check(`z ${z}: band between the aim marks and the dots-row marks`, band.top > markDeps[0] && band.bottom < Math.min(markDeps[1], markDeps[2]), JSON.stringify(band));
  check(`z ${z}: block top at the band top`, Math.abs(dep(p.top) - band.top) < 0.01);
  check(`z ${z}: block room >= 2 lines of 4 cm`, p.maxHeightCm >= 2 * 4 * 1.4, p.maxHeightCm);
  // inside the frame at the working look (28 deg down) AND at the near-level look (20 deg; session 10), in the
  // camera's own frame: the row's outer corners
  for (const look of [28, 20]) {
  const pr = look / R2D;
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
  check(`z ${z} look ${look}: rack, block and buttons inside the frame`, corners.every((c) => RL.insideFrame(c.h, c.v)), JSON.stringify(corners.map((c) => [c.h.toFixed(1), c.v.toFixed(1)])));
  // session 7: the row keeps a margin of 0.04 of the frame's width each side (own projection)
  const uOf = (c) => 0.5 + Math.tan(c.h / R2D) / (2 * Math.tan(32.28 / 2 / R2D));
  check(`z ${z} look ${look}: row inside u 0.04..0.96`, corners.every((c) => uOf(c) >= 0.04 && uOf(c) <= 0.96), corners.map((c) => uOf(c).toFixed(3)).join(" "));
  }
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

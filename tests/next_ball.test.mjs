// node tests/next_ball.test.mjs -> exit 0 = pass. Session 9 (judge round 2:
// "the sentence names the cause but never the next move").
// After every miss the Lens adds one line under its sentence:
//   START                "Next ball: start on 31."
//   DRIFT                "Next ball: start on 31 and walk straight."
//   AIM                  "Next ball: aim at board 20."
//   MIXED:drift+start    "Next ball: start on 31 and walk straight."
//   MIXED:aim+drift      "Next ball: aim at board 20 and walk straight."
//   MIXED:aim+start      "Next ball: start on 31 and aim at board 20."
//   UNSURE               "Next ball: start on 31, aim at board 20."
//   MADE                 (no line)
// With a declared walk of N boards the start is the stand minus the walk and
// "walk straight" reads "walk your usual N left / right".
//
// Checked on all 776 reference cases through Spare/SpareRoll.ts computeRoll:
// 1. the line equals the test's OWN wording with the test's OWN numbers: the
//    stand and target are read from the reference's checker_table.csv (and,
//    for the ten singles, also from the brief's literal table), never from the
//    Lens's code;
// 2. doing what the line says makes the spare: start on that board, aim at that
//    board, walk as told -> computeRoll says MADE (by geometry) for that leave;
// 3. the first line is still the port's sentence (through spoken()), except
//    UNSURE, whose shown words claim neither "on plan" nor a release nor eyes;
// 4. a make has no next-ball line; `shown` is the two lines joined.
import "./ts_hooks.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { REF, ROOT, loadCases } from "./case_runner.mjs";

const SR = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareRoll.ts"));
const SC = await import(join(ROOT, "Assets", "Scripts", "Spare", "SpareCauses.ts"));
let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; if (bad < 20) console.log(`FAIL ${name} ${d}`); } };
const leaveOf = (s) => s.split("-").map(Number).sort((a, b) => a - b);

// own plan numbers: the reference's checker table (right-hander's leave -> stand, target at offset 6)
const PLAN = {};
for (const line of readFileSync(join(REF, "checker_table.csv"), "utf8").trim().split("\n").slice(1)) {
  const f = line.split(",");
  PLAN[f[0]] = { stand: Number(f[3]), target: Number(f[4]) };
}
// the brief's literal table for the ten singles (design-brief.md, "The rule the Lens checks")
const BRIEF = { 10: [31, 20], 6: [29.5, 20], 3: [28, 20], 9: [28, 20], 1: [26, 20], 5: [26, 20], 7: [14.5, 15], 4: [16, 15], 2: [17.5, 15], 8: [17.5, 15] };
for (const p of Object.keys(BRIEF)) check(`checker table = the brief for the ${p} pin`, PLAN[p] && PLAN[p].stand === BRIEF[p][0] && PLAN[p].target === BRIEF[p][1], JSON.stringify(PLAN[p]));

const board = (b) => { const r = Math.round(b * 2) / 2; return r % 1 === 0 ? String(r) : r.toFixed(1); };
// own side rule: boards grow to a right-hander's left and to a left-hander's right
const walkWords = (drift, hand) => {
  if (drift === 0) return "walk straight";
  const left = hand === "L" ? !(drift > 0) : drift > 0;
  return `walk your usual ${board(Math.abs(drift))} ${left ? "left" : "right"}`;
};
function ownLine(label, S, T, drift, hand) {
  const s = `start on ${board(S)}`, a = `aim at board ${board(T)}`, w = walkWords(drift, hand);
  if (label === "MADE") return "";
  if (label === "START") return `Next ball: ${s}.`;
  if (label === "DRIFT") return `Next ball: ${s} and ${w}.`;
  if (label === "AIM") return `Next ball: ${a}.`;
  if (label === "MIXED:drift+start") return `Next ball: ${s} and ${w}.`;
  if (label === "MIXED:aim+drift") return `Next ball: ${a} and ${w}.`;
  if (label === "MIXED:aim+start") return `Next ball: ${s} and ${a}.`;
  if (label === "UNSURE") return `Next ball: ${s}, ${a}.`;
  return "?";
}
const OWN_UNSURE = "No clear cause in your start, aim or walk. This Lens does not measure the release.";
const PORT_UNSURE = "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes.";

const cases = loadCases();
const seen = {};
let followed = 0, withWalk = 0, halfBoards = 0;
for (const c of cases) {
  const leave = leaveOf(c.leave);
  const r = SR.computeRoll(c.hand, leave, c.start, c.aim, c.foul, { expectedDrift: c.expected_drift, reportedMade: c.reported_made });
  const plan = PLAN[c.rh_equivalent];
  check(`${c.id} the leave is in the checker table`, !!plan, c.rh_equivalent);
  if (!plan) continue;
  const S = plan.stand - c.expected_drift, T = plan.target;
  const want = ownLine(r.label, S, T, c.expected_drift, c.hand);
  seen[r.label] = (seen[r.label] || 0) + 1;
  check(`${c.id} next-ball line (${r.label})`, r.next === want, `"${r.next}" vs "${want}"`);
  check(`${c.id} shown = sentence + line`, r.shown === (want === "" ? r.sentence : r.sentence + "\n" + want), JSON.stringify(r.shown));
  if (r.label === "MADE") {
    check(`${c.id} a make: "Made." and nothing after it`, r.shown === "Made." && r.next === "");
    continue;
  }
  if (c.expected_drift !== 0) withWalk++;
  if (S % 1 !== 0) halfBoards++;
  // the first line: the port's sentence through spoken(), UNSURE reworded
  const port = SC.sentence(r.diagnosis, c.hand);
  if (r.label === "UNSURE") {
    check(`${c.id} the port still says its own UNSURE words (parity with the reference)`, port === PORT_UNSURE);
    check(`${c.id} UNSURE as shown`, r.sentence === OWN_UNSURE, r.sentence);
    check(`${c.id} UNSURE: no "eyes", no "on plan", no claim about the release`, !/eyes|on plan|came from/i.test(r.shown), r.shown);
  } else {
    check(`${c.id} first line = the port's sentence ("1 boards" -> "1 board")`, r.sentence === port.replace(/\b1 boards\b/g, "1 board"), r.sentence);
  }
  check(`${c.id} one "Next ball:" line, ends with a full stop, no "1 boards"`, (r.shown.match(/Next ball:/g) || []).length === 1 && /\.$/.test(r.next) && !/\b1 boards\b/.test(r.shown), r.shown);
  // doing what the line says makes the spare (geometry): start S, aim T, end the walk on the stand board
  const again = SR.computeRoll(c.hand, leave, S, T, plan.stand, { expectedDrift: c.expected_drift });
  check(`${c.id} following the line is a make`, again.label === "MADE" && again.made && again.next === "", `${again.label} standing ${again.standing}`);
  followed++;
}
check("every label kind was seen", ["MADE", "DRIFT", "START", "AIM", "MIXED:drift+start", "MIXED:aim+drift", "UNSURE"].every((l) => seen[l] > 0), JSON.stringify(seen));
check("some lines carry a half board", halfBoards > 0, String(halfBoards));
// the case set has no MISS with a declared walk (its one declared-walk case is a make), so the test plants its own:
// a bowler who declared N boards of walk and then walked straight, on four leaves, both hands, both sides
let walked = 0;
for (const hand of ["R", "L"]) {
  for (const rhLeave of ["10", "7", "6", "2-8"]) {
    for (const drift of [2, -2, 1, -3]) {
      const plan = PLAN[rhLeave];
      const MIRROR = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };
      const leave = leaveOf(rhLeave).map((q) => (hand === "L" ? MIRROR[q] : q)).sort((a, b) => a - b);
      const S = plan.stand - drift;
      // walked straight from the declared start: the ball goes down |drift| boards off the plan
      const r = SR.computeRoll(hand, leave, S, plan.target, S, { expectedDrift: drift });
      if (r.label === "MADE") continue; // a small declared walk on a wide leave can still be a make
      walked++;
      const want = ownLine(r.label, S, plan.target, drift, hand);
      check(`declared walk ${drift}, ${hand} ${rhLeave}: line`, r.label === "DRIFT" && r.next === want && /walk your usual \d+ (left|right)\.$/.test(r.next), `${r.label} "${r.next}" vs "${want}"`);
      const again = SR.computeRoll(hand, leave, S, plan.target, plan.stand, { expectedDrift: drift });
      check(`declared walk ${drift}, ${hand} ${rhLeave}: following the line is a make`, again.label === "MADE" && again.made);
    }
  }
}
check("declared-walk misses were planted", walked >= 16, String(walked));
withWalk = walked;

// the wording function alone: every label, both hands, a declared walk either way, a half-board stand
for (const [label, S, T, drift, hand, want] of [
  ["DRIFT", 31, 20, 0, "R", "Next ball: start on 31 and walk straight."],
  ["START", 29.5, 20, 0, "R", "Next ball: start on 29.5."],
  ["AIM", 14.5, 15, 0, "L", "Next ball: aim at board 15."],
  ["DRIFT", 29, 20, 2, "R", "Next ball: start on 29 and walk your usual 2 left."],
  ["DRIFT", 33, 20, -2, "R", "Next ball: start on 33 and walk your usual 2 right."],
  ["DRIFT", 29, 20, 2, "L", "Next ball: start on 29 and walk your usual 2 right."],
  ["MIXED:aim+start", 16, 15, 0, "R", "Next ball: start on 16 and aim at board 15."],
  ["MIXED:aim+drift", 16, 15, 1, "R", "Next ball: aim at board 15 and walk your usual 1 left."],
  ["UNSURE", 17.5, 15, 0, "R", "Next ball: start on 17.5, aim at board 15."],
  ["MADE", 31, 20, 0, "R", ""],
]) {
  check(`nextBall ${label} ${hand} walk ${drift}`, SC.nextBall(label, S, T, drift, hand) === want, `"${SC.nextBall(label, S, T, drift, hand)}"`);
}
check("spoken() leaves an ordinary sentence alone and fixes the two it must", SC.spoken("Your walk drifted 3 boards right.") === "Your walk drifted 3 boards right." &&
  SC.spoken("You aimed 1 boards left of the target.") === "You aimed 1 board left of the target." && SC.spoken("Your walk drifted 11 boards right.") === "Your walk drifted 11 boards right." &&
  SC.spoken(PORT_UNSURE) === OWN_UNSURE);

console.log(`next_ball: ${cases.length} cases (${JSON.stringify(seen)}), ${followed} misses whose line was followed to a make, ${withWalk} with a declared walk, ${halfBoards} on a half board, ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

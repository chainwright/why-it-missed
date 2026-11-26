// node tests/spare_round.test.mjs -> exit 0 = pass.
// SpareCasesData.ts equals cases.json field by field and regenerates
// byte-identical; SpareRound.ts rounds, mirrors, rack dots and the plant API.
import "./ts_hooks.mjs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SPARE_DIR, loadCases } from "./case_runner.mjs";
import { FIELDS, generate } from "./gen_cases.mjs";

const D = await import(join(SPARE_DIR, "SpareCasesData.ts"));
const R = await import(join(SPARE_DIR, "SpareRound.ts"));
const G = await import(join(SPARE_DIR, "SpareGeometry.ts"));
const C = await import(join(SPARE_DIR, "SpareCauses.ts"));
const S = await import(join(SPARE_DIR, "SpareSystem.ts"));

let n = 0, bad = 0;
const check = (name, cond, d = "") => { n++; if (!cond) { bad++; console.log(`FAIL ${name} ${d}`); } };
const key = (l) => l.join("-");

// ---- generated table == cases.json, and regenerates byte-identical
const cases = loadCases();
check("776 rows", D.CASES.length === cases.length && cases.length === 776, D.CASES.length);
check("field list", JSON.stringify(D.CASE_FIELDS) === JSON.stringify(FIELDS));
let fieldBad = 0;
cases.forEach((c, i) => {
  const row = D.CASES[i];
  FIELDS.forEach((f, k) => {
    if (row[k] !== c[f]) { fieldBad++; if (fieldBad < 10) console.log(`FAIL field ${c.id}.${f}: json ${c[f]} table ${row[k]}`); }
  });
});
check("every field equal", fieldBad === 0, fieldBad);
const onDisk = readFileSync(join(SPARE_DIR, "SpareCasesData.ts"), "utf8");
check("regenerating is byte-identical", generate() === onDisk);

// ---- offered leaves and rounds
check("16 offered = reference CORE", R.OFFERED.length === 16);
const coreFromCases = [...new Set(cases.filter((c) => c.verify === "MODEL").map((c) => c.rh_equivalent))];
check("offered = the leaves the model cases cover", JSON.stringify([...coreFromCases]) === JSON.stringify(R.OFFERED.map(key)), coreFromCases.join(","));
for (const [ri, round] of R.ROUNDS.entries()) {
  check(`round ${ri + 1} has six`, round.length === 6);
  check(`round ${ri + 1} leaves are offered`, round.every((l) => R.isOffered(l)));
  check(`round ${ri + 1} no repeats`, new Set(round.map(key)).size === 6);
  const sides = new Set(round.map((l) => S.side_of(l)));
  check(`round ${ri + 1} both sides`, sides.has("left") && sides.has("right"), [...sides].join(","));
  check(`round ${ri + 1} has a double`, round.some((l) => l.length === 2));
  const tight = round.filter((l) => S.recommend(l).margin < 4);
  check(`round ${ri + 1} two tight leaves, one per side`, tight.length === 2 && new Set(tight.map((l) => S.side_of(l))).size === 2, tight.map(key).join(","));
}
check("round 1 opens on the 10", key(R.ROUND_1[0]) === "10");
// session 9 (judge round 2): both rounds deal the SAME six leaves in the same order, so "round 1 -> round 2"
// compares a leave with itself (the first build dealt six other leaves in round 2)
check("round 2 deals the same six leaves as round 1, in the same order", R.ROUND_1.map(key).join(" ") === R.ROUND_2.map(key).join(" ") && R.ROUND_1.map(key).join(" ") === "10 7 6 4 3-9 2-8", R.ROUND_2.map(key).join(" "));
check("the two rounds are separate arrays (a change to one cannot move the other)", R.ROUND_1 !== R.ROUND_2 && R.ROUND_1.every((l, i) => l !== R.ROUND_2[i]));

// ---- mirror and names
for (const l of R.OFFERED) {
  check(`mirror of mirror ${key(l)}`, key(G.mirror_leave(G.mirror_leave(l))) === key(l));
  check(`LH round trip ${key(l)}`, key(R.rhEquivalent(R.bowlerLeave(l, "L"), "L")) === key(l));
  check(`RH unchanged ${key(l)}`, key(R.bowlerLeave(l, "R")) === key(l));
}
check("LH 10 -> 7", key(R.bowlerLeave([10], "L")) === "7");
check("LH 6-10 -> 4-7", key(R.bowlerLeave([6, 10], "L")) === "4-7");
check("name 10 pin", R.leaveName([10]) === "10 pin");
check("name 6-10", R.leaveName([6, 10]) === "6-10");

// ---- rack dots
function litPins(leave) { return R.rackDots(leave).filter((d) => d.lit).map((d) => d.pin).sort((a, b) => a - b); }
const order = R.rackDots([10]).map((d) => d.pin).join(",");
check("rack order back row first", order === "7,8,9,10,4,5,6,2,3,1", order);
check("rack 10 pin", key(litPins([10])) === "10");
const ten = R.rackDots([10]).find((d) => d.pin === 10);
check("10 is back row, far right", ten.row === 3 && ten.across === 1.5);
check("rack 6-10", key(litPins([6, 10])) === "6-10");
const lh7 = R.rackDots(R.bowlerLeave([10], "L"));
check("rack LH 7 pin lights the 7 only", key(lh7.filter((d) => d.lit).map((d) => d.pin)) === "7");
const seven = lh7.find((d) => d.pin === 7);
check("7 is back row, far left", seven.row === 3 && seven.across === -1.5 && seven.lit);
check("rack has ten dots", R.rackDots([1]).length === 10 && litPins([1]).length === 1);

// ---- plant API
const byId = new Map(cases.map((c) => [c.id, c]));
for (const id of ["C219", "C774", "C623", "C722"]) {
  const c = byId.get(id);
  const p = R.plantCase(id);
  check(`${id} planted`, p !== null);
  check(`${id} numbers`, p.hand === c.hand && key(p.leave) === c.leave && key(p.rhLeave) === c.rh_equivalent &&
    p.start === c.start && p.aim === c.aim && p.foul === c.foul && p.expected === c.expected &&
    p.expectedDrift === c.expected_drift && p.reportedMade === c.reported_made, JSON.stringify(p));
}
check("C774 is the declared-drift control", byId.get("C774").group === "control:declared-drift" && R.plantCase("C774").expectedDrift === 2);
check("C623 is a left-hander", R.plantCase("C623").hand === "L" && key(R.plantCase("C623").leave) === "7");
check("unknown id -> null", R.plantCase("C999") === null);
// diagnose on every planted case returns its lens_says
let diagBad = 0;
for (const c of cases) {
  const p = R.plantCase(c.id);
  const r = C.diagnose(p.rhLeave, p.start, p.aim, p.foul, { expected_drift: p.expectedDrift, reported_made: p.reportedMade });
  if (r.label !== c.lens_says) { diagBad++; console.log(`FAIL diagnose(plantCase(${c.id})) ${r.label} != ${c.lens_says}`); }
}
check("diagnose on all 776 planted cases = lens_says", diagBad === 0, diagBad);
// plantLeave: the plan is made, for both hands, on every offered leave
for (const l of R.OFFERED) {
  for (const h of ["R", "L"]) {
    const bl = R.bowlerLeave(l, h);
    const p = R.plantLeave(bl, h);
    check(`plantLeave ${h} ${key(bl)} rh`, key(p.rhLeave) === key(l));
    const r = C.diagnose(p.rhLeave, p.start, p.aim, p.foul, {});
    check(`plantLeave ${h} ${key(bl)} plan is MADE`, r.label === "MADE" && p.expected === "MADE");
    // the plan equals the reference's control:correct case for that leave and hand
    const cc = cases.find((c) => c.group === "control:correct" && c.hand === h && c.rh_equivalent === key(l));
    check(`plantLeave ${h} ${key(bl)} = control:correct`, cc && cc.start === p.start && cc.aim === p.aim && cc.foul === p.foul && cc.leave === key(p.leave));
  }
}

console.log(`spare_round: ${n} checks, ${bad} failed`);
process.exitCode = bad === 0 ? 0 : 1;

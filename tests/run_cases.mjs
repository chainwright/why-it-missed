// Runs the TypeScript port (Assets/Scripts/Spare/) over the reference case
// set and checks it against the Python reference, two ways:
//   1. label == the case's stored `lens_says`, for all 776 cases;
//   2. parity: every number (abs tol 1e-9) and string the reference's
//      diagnose()/sentence() gives for each case, and recommend()/classify()
//      for each of the 44 leaves in ALL_LEAVES, computed live by
//      tests/py_dump.py (python3 -B, reads devpost/spare-reference only).
// Exit 0 only if all 776 labels match and parity is complete.
//
// Run: node tests/run_cases.mjs        (no dependencies; node >= 22.15)
import "./ts_hooks.mjs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { ROOT, SPARE_DIR, loadCases, mismatches, runAll } from "./case_runner.mjs";

const TOL = 1e-9;
const causes = await import(join(SPARE_DIR, "SpareCauses.ts"));
const system = await import(join(SPARE_DIR, "SpareSystem.ts"));

const cases = loadCases();
const runs = runAll(causes.diagnose, cases);
const lines = [];
const out = (s = "") => lines.push(s);

out("Why It Missed: TypeScript port vs the Python reference (devpost/spare-reference)");
out(`cases.json: ${cases.length} cases; port: Assets/Scripts/Spare/{SpareGeometry,SparePyMath,SpareSystem,SpareCauses}.ts; node ${process.version}`);
out("");

// ---- per group
const groups = new Map();
for (const r of runs) {
  const g = groups.get(r.c.group) || { n: 0, ok: 0 };
  g.n++;
  if (r.result.label === r.c.lens_says) g.ok++;
  groups.set(r.c.group, g);
}
out("## Per group (label == lens_says)");
for (const [g, v] of [...groups.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  out(`  ${g.padEnd(28)} ${v.ok}/${v.n}`);
}
out("");

// ---- label counts
const labels = new Map();
for (const r of runs) labels.set(r.result.label, (labels.get(r.result.label) || 0) + 1);
out("## Labels the port gave");
for (const [l, n] of [...labels.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) out(`  ${l.padEnd(28)} ${n}`);
out("");

// ---- negative controls
const controls = runs.filter((r) => r.c.group.startsWith("control"));
const blamed = controls.filter((r) => r.result.label !== "MADE" && r.result.label !== "UNSURE");
out("## Negative controls (groups starting with \"control\")");
out(`  ${controls.length} control cases; cause named (not MADE/UNSURE): ${blamed.length}`);
for (const r of blamed) out(`  BLAMED ${r.c.id} ${r.c.group} -> ${r.result.label}`);
out("");

// ---- mismatches
const bad = mismatches(runs);
out("## Label mismatches (port label != lens_says)");
if (bad.length === 0) out("  none");
for (const r of bad) out(`  ${r.c.id} ${r.c.hand} ${r.c.group} leave ${r.c.leave}: expected ${r.c.lens_says}, port ${r.result.label}`);
out("");

// ---- parity with python, live
const py = JSON.parse(execFileSync("python3", ["-B", join(ROOT, "tests", "py_dump.py")], {
  encoding: "utf8", maxBuffer: 64 * 1024 * 1024,
}));
let maxDiff = 0;
let numCompared = 0;
let strCompared = 0;
function cmp(where, a, b, problems) {
  if (typeof a === "number" && typeof b === "number") {
    numCompared++;
    const d = Math.abs(a - b);
    if (d > maxDiff) maxDiff = d;
    if (!(d <= TOL)) problems.push(`${where}: python ${a} port ${b}`);
  } else if (Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    a.forEach((x, i) => cmp(`${where}[${i}]`, x, b[i], problems));
  } else {
    if (typeof a === "string") strCompared++;
    if (a !== b) problems.push(`${where}: python ${JSON.stringify(a)} port ${JSON.stringify(b)}`);
  }
}
const parityProblems = [];
let caseParityOk = 0;
for (const r of runs) {
  const p = py.cases[r.c.id];
  const probs = [];
  if (!p) probs.push(`${r.c.id}: missing from py_dump`);
  else {
    const t = r.result;
    cmp(`${r.c.id}.label`, p.label, t.label, probs);
    for (const k of ["start", "drift", "aim"]) {
      cmp(`${r.c.id}.errors.${k}`, p.errors[k], t.errors[k], probs);
      cmp(`${r.c.id}.effects.${k}`, p.effects[k], t.effects[k], probs);
    }
    cmp(`${r.c.id}.total`, p.total, t.total, probs);
    cmp(`${r.c.id}.made`, p.made, t.made, probs);
    cmp(`${r.c.id}.made_geometry`, p.made_geometry, t.made_geometry, probs);
    cmp(`${r.c.id}.key_pin`, p.key_pin, t.key_pin, probs);
    cmp(`${r.c.id}.sentence`, p.sentence, causes.sentence(t, r.c.hand), probs);
  }
  if (probs.length === 0) caseParityOk++;
  parityProblems.push(...probs);
}
let leafParityOk = 0;
const pyLeaves = Object.keys(py.leaves);
for (const lv of system.ALL_LEAVES) {
  const name = system.leave_name(lv);
  const p = py.leaves[name];
  const probs = [];
  if (!p) probs.push(`${name}: missing from py_dump`);
  else {
    const t = system.recommend(lv);
    for (const k of ["stand", "target", "laydown", "made", "margin", "laydown_tol", "best_margin"]) {
      cmp(`leave ${name}.${k}`, p[k], t[k], probs);
    }
    cmp(`leave ${name}.classify`, p.classify, system.classify(t), probs);
  }
  if (probs.length === 0) leafParityOk++;
  parityProblems.push(...probs);
}
const leavesComplete = pyLeaves.length === system.ALL_LEAVES.length && leafParityOk === pyLeaves.length;
out("## Parity with python (tests/py_dump.py, run live; numbers abs tol 1e-9, strings exact)");
out(`  cases: ${caseParityOk}/${cases.length} identical (label, errors, effects, total, made, made_geometry, key_pin, sentence)`);
out(`  leaves: ${leafParityOk}/${pyLeaves.length} identical (stand, target, laydown, made, margin, laydown_tol, best_margin, classify); port ALL_LEAVES ${system.ALL_LEAVES.length}`);
out(`  compared ${numCompared} numbers and ${strCompared} strings; largest abs difference ${maxDiff}`);
if (parityProblems.length === 0) out("  problems: none");
for (const s of parityProblems.slice(0, 200)) out(`  ${s}`);
if (parityProblems.length > 200) out(`  ... ${parityProblems.length - 200} more`);
out("");

// ---- result line
const model = runs.filter((r) => r.c.verify === "MODEL");
const human = runs.filter((r) => r.c.verify === "HUMAN");
const modelOk = model.filter((r) => r.result.label === r.c.lens_says).length;
const humanOk = human.filter((r) => r.result.label === r.c.lens_says).length;
const allMatch = bad.length === 0 && runs.length === 776;
const parityComplete = caseParityOk === cases.length && leavesComplete && parityProblems.length === 0;
// The 7 cases that need a bowler are NOT a score (session 9; a review read "human 7/7" as seven confirmed
// cases). The case set recorded what the rule WILL say on each (lens_says); this run only checks that the port
// says the same. Whether that answer is right can only be told on a real lane.
out("## Cases that need a bowler (verify = HUMAN): not a score");
out(`  ${human.length} cases; the port gives the label the case set recorded for the rule on ${humanOk}/${human.length}. No person has checked any of them.`);
for (const r of human.filter((q) => q.c.expected !== q.c.lens_says)) {
  out(`  ${r.c.id}: built as ${r.c.expected}, the rule says ${r.c.lens_says}: the case set itself records that the rule is wrong here (${r.c.group})`);
}
out("");
out("## What the numbers mean");
out("  model N/N: the rule recovers every cause planted in its own model world (the same plan, lever arithmetic,");
out("  1-board band, 75 % threshold and geometry build the cases and drive the rule). A consistency check.");
out("  It says nothing about a real bowler on a real lane.");
out("");
out(`RESULT model ${modelOk}/${model.length} needs-a-bowler ${human.length} (rule = its recorded label ${humanOk}/${human.length}; none checked by a person) parity ${caseParityOk}/${cases.length} controls-blamed ${blamed.length}`);

process.stdout.write(lines.join("\n") + "\n");
process.exitCode = allMatch && parityComplete && blamed.length === 0 ? 0 : 1;

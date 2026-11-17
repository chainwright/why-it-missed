// Mutation check on the TypeScript PORT: the six breaks the Python test uses
// (devpost/spare-reference/tests/test_spare_model.py,
// test_case_set_catches_broken_rules), applied by text replacement to a temp
// copy of Assets/Scripts/Spare/ outside the project. Each mutant must fail at
// least one case (label != lens_says). Exit 0 only if all six are caught.
//
// Run: node tests/run_mutants.mjs
import "./ts_hooks.mjs";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SPARE_DIR, loadCases, mismatches, runAll } from "./case_runner.mjs";

// [name, exact text in SpareCauses.ts, replacement]; python's originals in comments
const MUTANTS = [
  // "and eff[p] * total > 0" -> ""
  ["ignore direction", " && partOf(eff, p) * total > 0", ""],
  // "abs(errs[p]) >= band and" -> ""
  ["no measurement band", "Math.abs(partOf(errs, p)) >= band && ", ""],
  // cands.sort(key=lambda p: -abs(eff[p])) -> cands.sort(key=lambda p: p != 'drift')
  ["always blame drift",
    "cands.sort((a, b) => -Math.abs(partOf(eff, a)) - -Math.abs(partOf(eff, b)));",
    "cands.sort((a, b) => (a !== \"drift\" ? 1 : 0) - (b !== \"drift\" ? 1 : 0));"],
  // "if made:" -> "if False:"
  ["blame made shots", "if (made) {", "if (false) {"],
  // 'kT * errs["aim"]' -> '(kT - 1) * errs["aim"]'
  ["aim treated like feet (x3)", "kT * errs.aim", "(kT - 1) * errs.aim"],
  // "MIXED_RATIO = 0.75" -> "MIXED_RATIO = 9.0"
  ["never mixed", "MIXED_RATIO = 0.75", "MIXED_RATIO = 9.0"],
];

const cases = loadCases();
const src = readFileSync(join(SPARE_DIR, "SpareCauses.ts"), "utf8");
const base = mkdtempSync(join(tmpdir(), "wim-mutants-"));
const lines = [];
let caught = 0;
let problems = 0;

// sanity: the unmutated port fails nothing
{
  const dir = join(base, "original");
  copyPort(dir, src);
  const m = await import(join(dir, "SpareCauses.ts"));
  const n = mismatches(runAll(m.diagnose, cases)).length;
  lines.push(`  unmutated port (control)        fails ${n}/${cases.length}`);
  if (n !== 0) problems++;
}

for (let i = 0; i < MUTANTS.length; i++) {
  const [name, from, to] = MUTANTS[i];
  const count = src.split(from).length - 1;
  if (count !== 1) {
    lines.push(`  ${name.padEnd(32)} ERROR: target text found ${count} times (need exactly 1)`);
    problems++;
    continue;
  }
  const dir = join(base, `m${i}`);
  copyPort(dir, src.replace(from, to));
  const m = await import(join(dir, "SpareCauses.ts"));
  const failed = mismatches(runAll(m.diagnose, cases));
  const ok = failed.length > 0;
  if (ok) caught++;
  const ex = failed.slice(0, 3).map((r) => `${r.c.id} ${r.c.lens_says}->${r.result.label}`).join(", ");
  lines.push(`  ${name.padEnd(32)} fails ${String(failed.length).padStart(3)}/${cases.length}  ${ok ? "CAUGHT" : "SURVIVED"}${ex ? "  e.g. " + ex : ""}`);
}

rmSync(base, { recursive: true, force: true }); // our own temp dir under os.tmpdir()

lines.push(`MUTANTS caught ${caught}/${MUTANTS.length}`);
process.stdout.write(lines.join("\n") + "\n");
process.exitCode = caught === MUTANTS.length && problems === 0 ? 0 : 1;

function copyPort(dir, causesSrc) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(SPARE_DIR)) {
    if (f.endsWith(".ts") && f !== "SpareCauses.ts") copyFileSync(join(SPARE_DIR, f), join(dir, f));
  }
  writeFileSync(join(dir, "SpareCauses.ts"), causesSrc);
}


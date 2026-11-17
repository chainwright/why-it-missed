// Breaks the dwell rule three ways in a temp copy (outside Assets/) and runs
// tests/dwell_lock.test.mjs against each copy. Each break must make the test
// fail (exit != 0); the unbroken copy must pass. The real DwellLock.ts is
// never edited, so "restore" is automatic. Exit 0 only if all three are caught.
//
// Run: node tests/run_dwell_mutants.mjs
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const SCRIPTS = join(ROOT, "Assets", "Scripts");
const SRC = readFileSync(join(SCRIPTS, "Spare", "DwellLock.ts"), "utf8");
const MUTANTS = [
  ["window 0.5 s", "export const DWELL_S = 1.0;", "export const DWELL_S = 0.5;"],
  ["lock while moving", "    if (moved) this.startWindow(p);\n", ""],
  ["lock near the line", "  if (!(p.z >= LOCK_MIN_BEHIND_FOUL_CM)) return false;\n", ""],
];

const base = mkdtempSync(join(tmpdir(), "wim-dwell-"));
const lines = [];
let caught = 0;
let problems = 0;

function runOn(name, src) {
  const dir = join(base, name.replace(/[^a-z0-9]+/gi, "_"));
  cpSync(join(SCRIPTS, "Spare"), join(dir, "Spare"), { recursive: true });
  cpSync(join(SCRIPTS, "Lane"), join(dir, "Lane"), { recursive: true });
  writeFileSync(join(dir, "Spare", "DwellLock.ts"), src);
  const r = spawnSync(process.execPath, [join(ROOT, "tests", "dwell_lock.test.mjs")], {
    env: { ...process.env, DWELL_MODULE: join(dir, "Spare", "DwellLock.ts") }, encoding: "utf8",
  });
  const fails = (r.stdout.match(/^FAIL .*/gm) || []);
  return { code: r.status, fails: fails, last: r.stdout.trim().split("\n").pop() };
}

const ctl = runOn("control", SRC);
lines.push(`  unbroken copy (control)  exit ${ctl.code}  ${ctl.last}`);
if (ctl.code !== 0) problems++;

for (const [name, from, to] of MUTANTS) {
  const count = SRC.split(from).length - 1;
  if (count !== 1) {
    lines.push(`  ${name.padEnd(24)} ERROR: target text found ${count} times (need exactly 1)`);
    problems++;
    continue;
  }
  const r = runOn(name, SRC.replace(from, to));
  const ok = r.code !== 0;
  if (ok) caught++;
  lines.push(`  ${name.padEnd(24)} exit ${r.code}  ${ok ? "CAUGHT" : "SURVIVED"}  ${r.last}`);
  for (const f of r.fails.slice(0, 4)) lines.push(`      ${f}`);
}
rmSync(base, { recursive: true, force: true }); // our own temp dir
lines.push(`DWELL MUTANTS caught ${caught}/${MUTANTS.length}`);
process.stdout.write(lines.join("\n") + "\n");
process.exitCode = caught === MUTANTS.length && problems === 0 ? 0 : 1;

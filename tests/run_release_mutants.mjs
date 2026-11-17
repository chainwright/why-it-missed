// Breaks the release rule three ways in temp copies (outside Assets/) and runs
// tests/release_detect.test.mjs on each; each break must fail it, the unbroken copy must pass.
// The real ReleaseDetect.ts is never edited. Run: node tests/run_release_mutants.mjs
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const SCRIPTS = join(ROOT, "Assets", "Scripts");
const SRC = readFileSync(join(SCRIPTS, "Spare", "ReleaseDetect.ts"), "utf8");
const MUTANTS = [
  ["window 0.25 s", "export const RELEASE_STILL_S = 0.5;", "export const RELEASE_STILL_S = 0.25;"],
  ["release while moving", "    if (moved) this.startWindow(p);\n", ""],
  ["zone 80 cm", "export const RELEASE_ZONE_BEHIND_CM = 40;", "export const RELEASE_ZONE_BEHIND_CM = 80;"],
];
const base = mkdtempSync(join(tmpdir(), "wim-release-"));
let caught = 0, problems = 0;
function runOn(name, src) {
  const dir = join(base, name.replace(/[^a-z0-9]+/gi, "_"));
  cpSync(SCRIPTS, dir, { recursive: true, filter: (p) => !p.endsWith(".meta") });
  writeFileSync(join(dir, "Spare", "ReleaseDetect.ts"), src);
  const r = spawnSync(process.execPath, [join(ROOT, "tests", "release_detect.test.mjs")], { env: { ...process.env, WIM_SCRIPTS: dir }, encoding: "utf8" });
  const last = (r.stdout || "").trim().split("\n").pop();
  return { code: r.status, last };
}
const clean = runOn("clean", SRC);
console.log(`unbroken copy: exit ${clean.code} | ${clean.last}`);
if (clean.code !== 0) problems++;
for (const [name, from, to] of MUTANTS) {
  if (SRC.split(from).length !== 2) { console.log(`MUTANT ${name}: line not found once`); problems++; continue; }
  const r = runOn(name, SRC.replace(from, to));
  console.log(`mutant "${name}": exit ${r.code} | ${r.last} -> ${r.code !== 0 ? "caught" : "SURVIVED"}`);
  if (r.code !== 0) caught++;
}
rmSync(base, { recursive: true, force: true }); // our own temp dir
console.log(`release mutants: ${caught}/${MUTANTS.length} caught`);
process.exitCode = caught === MUTANTS.length && problems === 0 ? 0 : 1;

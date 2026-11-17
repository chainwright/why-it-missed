// Shared by run_cases.mjs and run_mutants.mjs: load the reference case set
// and run a diagnose() over it. No dependencies.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
export const REF = join(ROOT, "devpost", "spare-reference");
export const SPARE_DIR = join(ROOT, "Assets", "Scripts", "Spare");

export function loadCases() {
  return JSON.parse(readFileSync(join(REF, "cases.json"), "utf8"));
}

export function rh(s) {
  return s.split("-").map((x) => parseInt(x, 10));
}

/** Run diagnose over every case; returns [{c, result}] in case order. */
export function runAll(diagnose, cases) {
  return cases.map((c) => ({
    c: c,
    result: diagnose(rh(c.rh_equivalent), c.start, c.aim, c.foul, {
      expected_drift: c.expected_drift,
      reported_made: c.reported_made,
    }),
  }));
}

/** Cases whose label differs from the reference's `lens_says`. */
export function mismatches(runs) {
  return runs.filter((r) => r.result.label !== r.c.lens_says);
}

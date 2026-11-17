// Python rounding equivalence for SparePyMath.ts, checked against python3
// itself on a spread of values including exact ties. Exit 0 = all equal.
import "./ts_hooks.mjs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { SPARE_DIR } from "./case_runner.mjs";

const M = await import(join(SPARE_DIR, "SparePyMath.ts"));
const xs = [0.5, 1.5, 2.5, 3.5, -2.5, 2.675, 0.125, 0.375, 1.005, 0.03125, 12.34565, 29.5, 62.5, 63.0, 0.1 + 0.2,
  0.55, 2.4999999999999996, 7.45, 1e-17, 3.0000000000000004, 0.05 * 3, 39.45000000000001];
for (let i = 0; i < 200; i++) xs.push(Math.round((i * 0.05 + 0.5) * 1e6) / 1e6 + (i % 3) * 1e-12);
const py = JSON.parse(execFileSync("python3", ["-B", "-c",
  "import json,sys; xs=json.loads(sys.argv[1]); print(json.dumps([[round(x), round(x,2), round(x,4), format(abs(x),'.0f')] for x in xs]))",
  JSON.stringify(xs)], { encoding: "utf8" }));
let bad = 0;
xs.forEach((x, i) => {
  const mine = [M.pyRoundInt(x), M.pyRound(x, 2), M.pyRound(x, 4), M.pyFormat0f(Math.abs(x))];
  const p = py[i];
  for (let k = 0; k < 4; k++) {
    if (mine[k] !== p[k] && !(mine[k] === 0 && p[k] === 0)) {
      bad++;
      console.log(`MISMATCH x=${x} k=${k} python=${p[k]} port=${mine[k]}`);
    }
  }
});
console.log(`pymath: ${xs.length} values x 4 functions, ${bad} mismatches`);
process.exitCode = bad === 0 ? 0 : 1;

// The mutation check's LEAF side (session 8): break the rule IN THE LENS
// PROJECT, one way at a time, so Lens Studio compiles the broken rule and the
// LEAF scenario p1-case-set (the rule on all 776 cases inside the Lens) can be
// seen to FAIL; then put the file back.
//   node tests/lens_mutant.mjs list
//   node tests/lens_mutant.mjs apply <1..6>   writes the mutant into Assets/Scripts/Spare/SpareCauses.ts
//   node tests/lens_mutant.mjs restore        git checkout of that one file; exits 1 unless it is clean again
// apply refuses to run if the file already differs from HEAD (never stack mutants).
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, SPARE_DIR } from "./case_runner.mjs";
import { MUTANTS } from "./mutants_list.mjs";

const REL = "Assets/Scripts/Spare/SpareCauses.ts";
const FILE = join(SPARE_DIR, "SpareCauses.ts");
const clean = () => {
  try {
    execFileSync("git", ["diff", "--quiet", "--", REL], { cwd: ROOT });
    return true;
  } catch (e) {
    return false;
  }
};
const [cmd, arg] = process.argv.slice(2);
if (cmd === "list") {
  MUTANTS.forEach((m, i) => console.log(`${i + 1} ${m[0]}`));
} else if (cmd === "apply") {
  const i = parseInt(arg, 10);
  if (!(i >= 1 && i <= MUTANTS.length)) { console.log("usage: apply <1..6>"); process.exit(2); }
  if (!clean()) { console.log(`${REL} already differs from HEAD; restore first`); process.exit(2); }
  const [name, from, to] = MUTANTS[i - 1];
  const src = readFileSync(FILE, "utf8");
  if (src.split(from).length - 1 !== 1) { console.log(`mutant ${i} "${name}": target text not found exactly once`); process.exit(2); }
  writeFileSync(FILE, src.replace(from, to));
  console.log(`applied mutant ${i} "${name}" to ${REL}`);
} else if (cmd === "restore") {
  execFileSync("git", ["checkout", "--", REL], { cwd: ROOT });
  console.log(clean() ? `${REL} restored (identical to HEAD)` : `${REL} STILL DIFFERS`);
  process.exit(clean() ? 0 : 1);
} else {
  console.log("usage: list | apply <1..6> | restore");
  process.exit(2);
}

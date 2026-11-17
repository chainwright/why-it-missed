// Type-check the Lens's TypeScript with Lens Studio's own bundled compiler
// (lensifyts tsc-only), standalone, outside the editor. Used when the editor
// cannot compile (e.g. a modal dialog holds the asset manager), and as a
// stricter check (strict + noUnusedLocals) than the project needs.
//
// lensifyts exits 0 even on type errors, so this script reads its output and
// exits 1 if any "error TS" line appears.
//
// Run: node tests/ls_tsc_check.mjs [files...]   (default: every .ts under Assets/Scripts)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const LENSIFYTS = "/Applications/Lens Studio.app/Contents/Plugins/Es_TypeScriptCompilationManager.bundle/lensifyts";

function walk(d) {
  let out = [];
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (f.endsWith(".ts") && !f.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

const files = process.argv.length > 2 ? process.argv.slice(2).map((f) => join(ROOT, f)) : walk(join(ROOT, "Assets", "Scripts"));
const dir = mkdtempSync(join(tmpdir(), "wim-tsc-"));
const cfg = join(dir, "tsconfig.json");
writeFileSync(cfg, JSON.stringify({
  compilerOptions: {
    module: "commonjs", target: "es2021", isolatedModules: true, noEmit: true,
    skipDefaultLibCheck: true, lib: ["es2021"], types: [],
    strict: true, noImplicitReturns: true, noUnusedLocals: true,
  },
  files: [join(ROOT, "Support", "StudioLib.d.ts")].concat(files),
}, null, 1));
let text = "";
try {
  text = execFileSync(LENSIFYTS, ["tsc-only", "--tsconfig", cfg], { encoding: "utf8" });
} catch (e) {
  text = String(e.stdout || "") + String(e.stderr || "") + String(e.message);
}
rmSync(dir, { recursive: true, force: true }); // our own temp dir
const plain = text.replace(/\u001b\[[0-9;]*m/g, "");
const errors = plain.split("\n").filter((l) => /error\s*TS\d+/.test(l));
process.stdout.write(`lensifyts tsc-only on ${files.length} file(s): ${errors.length} error(s)\n`);
for (const f of files) process.stdout.write(`  ${f.substring(ROOT.length + 1)}\n`);
for (const e of errors) process.stdout.write(`  ${e}\n`);
process.exitCode = errors.length === 0 && /Compilation finished/.test(plain) ? 0 : 1;

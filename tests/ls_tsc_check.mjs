// Type-check the Lens's TypeScript with Lens Studio's own bundled compiler
// (lensifyts tsc-only), standalone, outside the editor. Used when the editor
// cannot compile (e.g. a modal dialog holds the asset manager), and as a
// stricter check (strict + noUnusedLocals) than the project needs.
// strictPropertyInitialization is off: @input fields are filled by Lens Studio.
//
// lensifyts exits 0 even on type errors, so this script reads its output and
// exits 1 if any "error TS" line appears.
//
// Run: node tests/ls_tsc_check.mjs [files...]   (default: every .ts under Assets/Scripts)
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT } from "./case_runner.mjs";

const BUNDLE = "/Applications/Lens Studio.app/Contents/Plugins/Es_TypeScriptCompilationManager.bundle";
const LENSIFYTS = join(BUNDLE, "lensifyts");
// Lens Studio's own declarations: StudioLib (this project's Support/) and the
// component layer (BaseScriptComponent, @component/@input decorators) shipped
// with the app.
const DECL = join(BUNDLE, "TypeScript", "lib", "LensifyTS", "Declarations");

function walk(d) {
  let out = [];
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    if (statSync(p).isDirectory()) out = out.concat(walk(p));
    else if (f.endsWith(".ts") && !f.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

// Files that import a Lens Studio package (".lspkg/") are left to Lens Studio's own
// compile (RecompileTypeScriptTool): the packages are not strict-clean standalone.
const all = process.argv.length > 2 ? process.argv.slice(2).map((f) => join(ROOT, f)) : walk(join(ROOT, "Assets", "Scripts"));
const files = all.filter((f) => !/from "[^"]*\.lspkg\//.test(readFileSync(f, "utf8")));
const skipped = all.filter((f) => files.indexOf(f) < 0);
const dir = mkdtempSync(join(tmpdir(), "wim-tsc-"));
const cfg = join(dir, "tsconfig.json");
writeFileSync(cfg, JSON.stringify({
  compilerOptions: {
    module: "commonjs", target: "es2021", isolatedModules: true, noEmit: true,
    skipDefaultLibCheck: true, lib: ["es2021"], types: [],
    strict: true, strictPropertyInitialization: false, noImplicitReturns: true, noUnusedLocals: true,
  },
  files: [join(ROOT, "Support", "StudioLib.d.ts"), join(DECL, "BaseScriptComponent.d.ts"), join(DECL, "Decorators.d.ts"), join(DECL, "UIControl.d.ts")].concat(files),
}, null, 1));
let text = "";
try {
  text = execFileSync(LENSIFYTS, ["tsc-only", "--tsconfig", cfg], { encoding: "utf8" });
} catch (e) {
  text = String(e.stdout || "") + String(e.stderr || "") + String(e.message);
}
rmSync(dir, { recursive: true, force: true }); // our own temp dir
const plain = text.replace(/\u001b\[[0-9;]*m/g, "");
// a package module not found standalone (TS2307 on ".lspkg/") is Lens Studio's to resolve; every other error counts
const errors = plain.split("\n").filter((l) => /error\s*TS\d+/.test(l) && !/TS2307: Cannot find module '[^']*\.lspkg\//.test(l));
process.stdout.write(`lensifyts tsc-only on ${files.length} file(s): ${errors.length} error(s)\n`);
for (const f of files) process.stdout.write(`  ${f.substring(ROOT.length + 1)}\n`);
for (const f of skipped) process.stdout.write(`  (left to Lens Studio's compile: ${f.substring(ROOT.length + 1)})\n`);
for (const e of errors) process.stdout.write(`  ${e}\n`);
process.exitCode = errors.length === 0 && /Compilation finished/.test(plain) ? 0 : 1;

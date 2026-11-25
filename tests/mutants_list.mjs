// The six ways the rule is broken for the mutation checks: the same six the
// Python test uses (devpost/spare-reference/tests/test_spare_model.py,
// test_case_set_catches_broken_rules). Used by tests/run_mutants.mjs (temp
// copies, node) and tests/lens_mutant.mjs (the real file, for the LEAF side).
// [name, exact text in SpareCauses.ts, replacement]; python's originals in comments
export const MUTANTS = [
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


#!/bin/bash
# One command for every suite; the commit gate. Exit 0 only if every suite exits 0.
# Run from anywhere:  bash tests/all.sh
# Needs: node >= 22.15 (24 used), python3, Lens Studio installed (for ls_tsc_check;
# it runs the bundled compiler standalone and does not talk to the editor).
cd "$(dirname "$0")/.." || exit 2

fail=0
run() {
  local name="$1"; shift
  local out
  out="$("$@" 2>&1)"
  local code=$?
  printf '%-22s exit %d  | %s\n' "$name" "$code" "$(printf '%s\n' "$out" | grep -v '^\s*$' | tail -1)"
  if [ "$code" -ne 0 ]; then
    fail=1
    printf '%s\n' "$out" | grep -E '^(FAIL|  [A-Z0-9]+ .*expected|.*SURVIVED|.*error)' | head -20 | sed 's/^/    /'
  fi
}

run run_cases          node tests/run_cases.mjs
run run_mutants        node tests/run_mutants.mjs
run pymath             node tests/pymath.test.mjs
run lane_layout        node tests/lane_layout.test.mjs
run lane_meshes        node tests/lane_meshes.test.mjs
run lane_state         node tests/lane_state.test.mjs
run spare_round        node tests/spare_round.test.mjs
run dwell_lock         node tests/dwell_lock.test.mjs
run dwell_mutants      node tests/run_dwell_mutants.mjs
run wim_flow           node tests/wim_flow.test.mjs
run ui_layout          node tests/ui_layout.test.mjs
run release_detect     node tests/release_detect.test.mjs
run release_mutants    node tests/run_release_mutants.mjs
run spare_roll         node tests/spare_roll.test.mjs
run next_ball          node tests/next_ball.test.mjs
run reveal_layout      node tests/reveal_layout.test.mjs
run round_tally        node tests/round_tally.test.mjs
run setup_layout       node tests/setup_layout.test.mjs
run off_view           node tests/off_view.test.mjs
run ls_tsc_check       node tests/ls_tsc_check.mjs
run python_reference   bash -c 'cd devpost/spare-reference && python3 -B -m unittest discover -s tests'

if [ "$fail" -eq 0 ]; then echo "ALL GREEN"; else echo "SOMETHING FAILED"; fi
exit "$fail"

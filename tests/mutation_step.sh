#!/bin/bash
# One step of the in-project mutation check (session 8). Appends to devpost/MUTATION_RUN_2026-11-25.txt.
#   bash tests/mutation_step.sh node <i>            mutant i must already be applied (node tests/lens_mutant.mjs apply i):
#                                                   runs the node case run on the project's own files, logs its exit code
#   bash tests/mutation_step.sh leaf <i> <offset>   after Lens Studio compiled the mutant and p1-case-set was dispatched:
#                                                   waits for the verdict from the log offset, logs it, saves the raw block
# A mutant is CAUGHT on a side when that side fails (node: exit != 0; LEAF: FAILED).
cd "$(dirname "$0")/.." || exit 2
OUT=devpost/MUTATION_RUN_2026-11-25.txt
name=$(node tests/lens_mutant.mjs list | sed -n "${2}p" | cut -d' ' -f2-)
if [ "$1" = "node" ]; then
  if git diff --quiet -- Assets/Scripts/Spare/SpareCauses.ts; then echo "no mutant applied"; exit 2; fi
  res=$(node tests/run_cases.mjs); code=$?
  line="mutant $2 \"$name\" | node tests/run_cases.mjs exit $code | $(printf '%s\n' "$res" | tail -1) | $([ $code -ne 0 ] && echo CAUGHT || echo SURVIVED) | $(date '+%H:%M:%S %Z')"
  echo "$line" | tee -a "$OUT"
elif [ "$1" = "leaf" ]; then
  v=$(bash tests/leaf_wait.sh "$3" 120); code=$?
  L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
  p=$(tail -c +"$3" "$L" | grep -a "\[P1\] rule in" | sed -E 's/^.*\] (\[P1\])/\1/' | tail -1)
  eg=$(tail -c +"$3" "$L" | grep -a "\[P1\] labels" | sed -E 's/^.*e\.g\. /e.g. /' | grep "^e.g." | tail -1)
  line="mutant $2 \"$name\" | LEAF p1-case-set $(echo "$v" | head -1 | sed -E 's/^\[ *[0-9.]+s\]//' | cut -c1-80) | $p $eg | $([ $code -eq 1 ] && echo CAUGHT || echo "NOT CAUGHT (wait exit $code)") | $(date '+%H:%M:%S %Z')"
  echo "$line" | tee -a "$OUT"
  LEAF_OUT=devpost/LEAF_RUN_2026-11-25.txt bash tests/leaf_block.sh "$3" "MUTANT $2 \"$name\" compiled into the Lens: p1-case-set must FAIL" > /dev/null
  echo "next offset $(wc -c < "$L" | tr -d ' ')"
fi

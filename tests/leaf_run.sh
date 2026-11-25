#!/bin/bash
# After a LEAF dispatch: wait for the verdict from a byte offset, append the raw block to the run file,
# print the verdict and the scenario's FAIL / summary lines.
# Usage: bash tests/leaf_run.sh <byteOffset> "<label>" [timeoutSec]
cd "$(dirname "$0")/.." || exit 2
export LEAF_OUT=${LEAF_OUT:-devpost/LEAF_RUN_2026-11-25.txt}
bash tests/leaf_wait.sh "$1" "${3:-240}"
code=$?
bash tests/leaf_block.sh "$1" "$2" > /dev/null
L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
tail -c +"$1" "$L" | grep -a -E "\] \[[SCPV][0-9a-z]*\] (FAIL|checks failed|audited|rule in)" | sed -E 's/^.*\] (\[[SCPV][0-9a-z]*\])/\1/' | cut -c1-400 | head -20
echo "next offset $(wc -c < "$L" | tr -d ' ') | verdict exit $code"
exit $code

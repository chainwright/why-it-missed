#!/bin/bash
# Wait until a stills scenario prints "HOLD <name>" after a byte offset (then the preview can be captured).
# Usage: bash tests/leaf_hold.sh <byteOffset> <name> [timeoutSec]
L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
end=$(( $(date +%s) + ${3:-200} ))
while [ "$(date +%s)" -lt "$end" ]; do
  v=$(tail -c +"$1" "$L" | grep -a -E "\] \[S[0-9]+\] HOLD $2" | sed -E 's/^.*\] (\[S[0-9]+\])/\1/' | tail -1)
  if [ -n "$v" ]; then sleep 1.5; echo "$v | $(date +%H:%M:%S)"; exit 0; fi
  if tail -c +"$1" "$L" | grep -a -q -E "DefaultLeafScenarioManager.*(PASSED|FAILED)"; then echo "scenario ended before HOLD $2"; exit 1; fi
  sleep 1
done
echo "no HOLD $2 within ${3:-200} s"; exit 3

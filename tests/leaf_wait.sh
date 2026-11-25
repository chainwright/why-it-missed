#!/bin/bash
# Wait for a LEAF verdict in the Lens Studio log after a byte offset.
# Usage: bash tests/leaf_wait.sh <byteOffset> [timeoutSec]   (no offset: print the log's current size)
# Prints the scenario manager's PASSED / FAILED line(s); exit 0 = PASSED, 1 = FAILED, 3 = no verdict in time.
L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
if [ -z "$1" ]; then wc -c < "$L" | tr -d ' '; exit 0; fi
end=$(( $(date +%s) + ${2:-240} ))
while [ "$(date +%s)" -lt "$end" ]; do
  v=$(tail -c +"$1" "$L" | grep -a -E "DefaultLeafScenarioManager.*(PASSED|FAILED)" | sed -E 's/.*DefaultLeafScenarioManager\] //')
  if [ -n "$v" ]; then
    echo "$v"
    echo "$v" | grep -q FAILED && exit 1
    exit 0
  fi
  sleep 2
done
echo "no verdict within ${2:-240} s"
exit 3

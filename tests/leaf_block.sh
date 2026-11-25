#!/bin/bash
# Append the raw Lens Studio log lines of one LEAF run (from a byte offset)
# to devpost/LEAF_RUN_2026-11-17.txt (or the file named in LEAF_OUT). Lines kept: the scenario manager's
# RUNS/PASSED/FAILED lines, "Lens has been reset", and our scenarios' own
# prints ([S..] tags). Usage: bash tests/leaf_block.sh <byteOffset> "<label>"
cd "$(dirname "$0")/.." || exit 2
L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
OUT=${LEAF_OUT:-devpost/LEAF_RUN_2026-11-17.txt}
{
  echo "===== $2 | $(date '+%Y-%m-%d %H:%M:%S %Z') | log $(basename "$L") from byte $1"
  tail -c +"$1" "$L" | grep -a -E "DefaultLeafScenarioManager|Lens has been reset|\] \[(S|C|P|V)[0-9]|LeafPlugin\]\[PluginViewModel\]" | sed -E 's/^([IEWD] [0-9:.]+) .*\] (\[Preview [0-9]+\])/\1 \2/'
  echo
} >> "$OUT"
tail -c +"$1" "$L" | grep -a -c -E "PASSED|FAILED"

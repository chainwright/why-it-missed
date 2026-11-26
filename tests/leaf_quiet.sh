#!/bin/bash
# Wait until Lens Studio's log has had no "Lens has been reset" for N seconds (default 12), then print the
# log's size: the byte offset to pass to leaf_wait / leaf_run. A LEAF dispatch sent while a reset is still
# pending (right after a recompile) is cut 0.3 s after it starts (seen three times on 25 Nov 2026).
L=$(ls -t "$HOME/Library/Preferences/Snap/Lens Studio/logs/"LensStudioLog-* | head -1)
n=${1:-12}
for i in $(seq 1 60); do
  last=$(grep -a "Lens has been reset" "$L" | tail -1 | cut -c3-10)
  now=$(date +%s); t=$(date -j -f "%Y-%m-%d %H:%M:%S" "$(date +%Y-%m-%d) $last" +%s 2>/dev/null || echo 0)
  if [ "$t" -gt "$now" ]; then t=$((t - 86400)); fi  # the last reset was before midnight (26 Nov 2026: the loop ran its full 120 s)
  if [ $((now - t)) -ge "$n" ]; then break; fi
  sleep 2
done
wc -c < "$L" | tr -d ' '

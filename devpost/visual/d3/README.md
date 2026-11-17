# Day-3 preview stills (17 Nov 2026, session 6)

SPECS 27 Interactive preview, 1392 x 1910 px panel captures (JPEG, as the capture tool returns them). Each reveal was reached by the LEAF stills scenario `s8-reveal-stills` (planted case by id, autopilot: start pose 430 cm back -> hold 1.2 s -> walk 2 s to the case's foul board -> stop), then held at the foul-line look: eyes 150 cm, pitch -28°, heading toward the case's aim at the arrows. The green line at the top ("RUNS: s8-reveal-stills ...") is LEAF's own overlay, not the Lens.

| File | Case | What it shows |
|---|---|---|
| `00_first_try_mixed_sentence_over_rack.jpg` | C284 (R 3-9, MIXED:drift+start) | The FIRST layout, kept as evidence: the sentence block sat on top of the leave rack (both live in the 20°–32° band between the arrows and the dots row from the foul line). Fixed in the same session: during the reveal the rack joins the sentence's row at 0.6 scale, left of the text; c4 now checks that rack, text and buttons do not overlap on screen |
| `01_drift_C219_foul_line_pitch-28.jpg` | C219 (R 10 pin, start 31, aim 20, foul 28: DRIFT) | Green solid strip inside the green hollow tick (started on the plan board 31), amber bracket 31 -> 28 just past the dots row, green dot + ring at board 20 on the arrows, "Your walk drifted 3 boards right.", rack (10 lit) left, Again / Next leave right |
| `01_drift_C219_foul_line_pitch-28_grey.jpg` | same, greyscale (PIL `convert("L")`) | Median pixel values below |
| `02_made_C217_foul_line_pitch-28.jpg` | C217 (R 10 pin, textbook: MADE) | Only "Made." and the green check on the rack; no marks |
| `03_mixed_drift+start_C284_foul_line_pitch-28.jpg` | C284 (R 3-9: start 30 vs plan 28, foul 32) | Amber strip (30) beside the amber hollow tick (28), amber bracket 30 -> 32, green aim dot at 20, the two-part sentence in four lines at 4 cm cap |

Measured on `01` (median of a small box on each mark; `/tmp` script, PIL):

| Spot | RGB | Grey |
|---|---|---|
| start strip (green) | (100, 183, 113) | 150 |
| aim dot (green) | (100, 183, 113) | 150 |
| bracket bar (amber) | (254, 224, 164) | 227 |
| wood | (129, 103, 78) | 108 |
| lane dot | (236, 227, 196) | 226 |
| arrow tip | (238, 223, 194) | 224 |

What reads and what does not (by eye on these stills and by the numbers):
- Green vs amber now differ by 77 grey levels (150 vs 227; session 4's pair was 5 apart), and both sit well above the wood (108). Shapes differ (strip / tick / bracket / dot / ring).
- **Amber does not stand out from the lane's own marks:** amber 227 vs lane dots 226 and arrows 224 in grey, and the hues are close (cream vs pale amber). An amber mark is told from a lane dot by shape and position only. Not fixed today.
- The start row (short of the dots row) and the bracket (past it) no longer touch the lane dots; the gap is visible in all three stills.
- The aim dot and ring read as one green oval at board 20; the ring is thin and, when the aim is on the target, mostly hidden under the dot.
- The glow (a 1.2 s pulse, up to 1.18x and toward white) cannot be judged from a still.
- The sentence stalk is a full-height pole at the text's left even when the text is one word ("Made."): it reads as a divider, not as a stalk.
- The rack at 0.6 scale is near the frame's left edge (u 0.02 in c4's screen rects); its one-time label is very small there.
- The bracket for a 2-board drift (03) is small: about 50 px wide at 2.3 m.

# Day-4 preview stills (17 Nov 2026, session 7): the readability fixes

SPECS 27 Interactive preview, 1392 x 1910 px panel captures (JPEG, as the capture tool returns them); the Lens viewport is rows 160–1749. Each reveal was reached by the LEAF stills scenario `s8-reveal-stills` (planted case by id, autopilot: start pose 430 cm back -> hold 1.2 s -> walk 2 s to the case's foul board -> stop), then held at the foul-line look: eyes 150 cm, pitch -28°, heading toward the case's aim at the arrows. The green line at the top ("RUNS: s8-reveal-stills ...") is LEAF's own overlay, not the Lens. `_grey.jpg` files are PIL `convert("L")` copies.

These stills answer the four "does not read" points of `../d3/README.md`. They were taken before one last change (the gap between the rack and the text went from 3 to 4.5 cm, see the note under still 03); everything else is the committed build.

| File | Case | What it shows |
|---|---|---|
| `01_drift_C219_foul_line_pitch-28.jpg` | C219 (R 10 pin, start 31, aim 20, foul 28: DRIFT) | Aim on target: the ring now sits around the dot with a gap, drawn after it. Amber bracket 31 -> 28 against lane dots that are dimmed while the marks are up. The stalk is as tall as the two lines of text. Rack inside the frame |
| `02_drift_start-off_C141_foul_line_pitch-28.jpg` | C141 (R 6 pin, start 30.5 vs plan 29.5, aim 20, foul 33.5: DRIFT) | A steady amber strip and tick (start 1 board off, not the named part, so they do not pulse) and the pulsing amber bracket, all next to the dimmed lane dots |
| `03_made_C217_foul_line_pitch-28.jpg` | C217 (R 10 pin, textbook: MADE) | Only "Made." and the green check. No stalk. The lane's dots and arrows are at full colour (nothing dims for a make) |
| `04_mixed_drift+start_C284_foul_line_pitch-28.jpg` | C284 (R 3-9: start 30 vs plan 28, foul 32) | The two-cause sentence in five lines at 4 cm cap inside the 33 cm block; stalk as tall as the five lines; block ends above the bracket |

## Measured grey levels

Median of a small box (3 x 3 px on thin marks, 5 x 5 px otherwise) at sample points the stills scenario printed for each hold (`[S8] PX <case> <spot> u v` in `devpost/LEAF_RUN_2026-11-17.txt`; pixel = (u x 1392, 160 + v x 1590)). Grey = 0.299 R + 0.587 G + 0.114 B.

| Still | Spot | Pixel | RGB | Grey |
|---|---|---|---|---|
| 01 C219 | start strip (green) | (551, 1349) | (100, 183, 113) | 150 |
| 01 C219 | plan tick (green) | (533, 1350) | (101, 181, 112) | 149 |
| 01 C219 | bracket bar (amber, pulsing) | (592, 1175) | (255, 214, 113) | 215 |
| 01 C219 | aim dot (green) | (728, 537) | (100, 183, 113) | 150 |
| 01 C219 | target ring (green) | (762, 536) | (93, 185, 108) | 149 |
| 01 C219 | lane dot, dimmed | (980, 1248) | (124, 127, 106) | 124 |
| 01 C219 | arrow, dimmed | (870, 552) | (129, 126, 110) | 125 |
| 01 C219 | wood | (721, 893) | (129, 103, 78) | 108 |
| 02 C141 | start strip (amber, steady) | (714, 1346) | (255, 212, 117) | 214 |
| 02 C141 | plan tick (amber, steady) | (722, 1346) | (254, 210, 111) | 212 |
| 02 C141 | bracket bar (amber, pulsing) | (667, 1174) | (255, 222, 134) | 222 |
| 02 C141 | lane dot, dimmed | (1120, 1245) | (124, 127, 117) | 125 |
| 02 C141 | arrow, dimmed | (950, 552) | (131, 126, 108) | 125 |
| 02 C141 | wood | (830, 891) | (127, 101, 76) | 106 |
| 03 C217 | lane dot, full (a make) | (1055, 1246) | (231, 225, 188) | 223 |
| 03 C217 | arrow, full (a make) | (911, 552) | (237, 228, 197) | 227 |
| 03 C217 | wood | (779, 892) | (129, 103, 78) | 108 |
| 04 C284 | start strip (amber, pulsing) | (690, 1347) | (255, 225, 152) | 226 |
| 04 C284 | plan tick (amber, pulsing) | (725, 1346) | (255, 226, 146) | 226 |
| 04 C284 | bracket bar (amber, pulsing) | (658, 1174) | (255, 226, 146) | 226 |
| 04 C284 | lane dot, dimmed | (1086, 1246) | (121, 129, 106) | 124 |
| 04 C284 | arrow, dimmed | (933, 552) | (131, 125, 106) | 125 |
| 04 C284 | wood | (805, 892) | (129, 103, 78) | 108 |

## The four points, before and after

1. **Amber marks against the lane's own marks.** Day 3: amber 227, lane dots 226, arrows 224 (1 to 3 grey levels apart). Now, while marks are up, the lane's dots and arrows are drawn at half their colour: lane dots 124–125, arrows 125; a steady amber mark 212–214, a pulsing one 215–226. So amber is 87 to 102 grey levels above the lane's marks, green (149–151) is 24 to 27 above them, and the dimmed lane marks stay 16 to 19 above the wood (106–108), so the bowler can still count boards from them. For a make nothing dims (223 / 227). In the Lens's own numbers (LEAF c4, luminance of the material colours): lane marks 0.856 -> 0.428, amber − lane 0.386, green − lane 0.102.
2. **Target ring under the aim dot.** The ring went from 4.2 to 5.6 boards across with a 0.6-board line, and is drawn after the dot. c4 reads from the meshes: inner edge 0.70 board outside the dot across the lane, 1.82 boards along it, render order ring 8 / dot 7. In still 01 (aim on target) the ring is a separate outline around the dot.
3. **Stalk.** It is as tall as the text it carries: c4 measures 9.65 cm beside two lines, 13.62 cm beside three, 23.1–23.9 cm beside five, equal to the text block's height each time; for "Made." there is none.
4. **Rack at the frame's edge, tiny label.** The text block is 33 cm wide (was 40), so the row rack / text / buttons spanned u 0.070 to 0.930 of the frame in c4 at the time of these stills (was 0.022 to 0.978). The one-time stand-in label is not drawn while the reveal holds the rack at 0.6 scale (its 0.6 cm caps did not read); it comes back with the rack afterwards.

Also found on the way (not in the day-3 list):
- **The sentence fit measured the previous text.** The text's bounds lag one frame behind a change, so the step that shrinks a long sentence looked at the sentence before it: the six-line UNSURE sentence stayed at 4 cm and 28.6 cm tall (band 27.7 cm), and the "Made." after it was drawn at 3.8 cm. Fixed (the fit waits two frames); c4 now checks both and was seen failing on exactly these two. The UNSURE sentence is now 3.8 cm in five lines, 22.7 cm tall.
- **Still 03: the check's tip touches the "M" of "Made."** With a 3 cm gap between rack and text the check overlapped the text's left edge by 0.07 cm. The gap is now 4.5 cm (check clear by 1.4 cm, a node check, seen failing with the old gap). Still 03 was taken before this change.

What still does not read, or cannot be judged here:
- The glow (a 1.2 s pulse) cannot be judged from a still; the pulsing amber samples above differ by up to 11 grey levels between stills for that reason.
- Green marks are only about 25 grey levels above the dimmed lane marks; they differ in hue (green against grey-cream) and shape, and a green mark is the unremarkable case by design.
- In still 01 the strip inside the tick shows two small dark notches at its ends (the strip is 18 cm long, the tick 24 cm): readable as "strip in a frame", a little busy.
- The rack's name ("10 pin") at 0.6 scale is 1.44 cm caps at about 127 cm (0.65°): readable in the still, small.
- The bracket for a 2-board drift (04) is still small: about 55 px wide at 2.3 m.

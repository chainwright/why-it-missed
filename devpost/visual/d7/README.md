# Day-7 preview stills (25 Nov 2026, session 8): the visual pass

> **26 Nov 2026: superseded by `../d9/`.** On every still in this folder the corner tag reads "your walk is the keyboard". That is wrong for these frames: a LEAF script set the head pose, as the next paragraph says. The tag now has two wordings and the current stills carry the right one and no LEAF overlay. These files are kept as build history only.

SPECS 27 Interactive preview, 1392 x 1910 px panel captures (JPEG, as the capture tool returns them); the Lens viewport is rows 160–1749 (1590 px for the 36.59° frame height, about 43.5 px per degree). Stills 01–06 were held by the LEAF stills scenario `s10-d7-stills`, still 07 by `s9-round-stills`, both on the final code of this session (the build the final regression ran on). The head is set by the scenario at the stated pose; the reveals are reached by a planted case and the autopilot (start pose 430 cm back, hold 1.2 s, walk 2 s to the case's foul board, stop). The green line at the top ("RUNS: ...") and the darker band behind it (the top 8 % of the viewport) are LEAF's own overlay, not the Lens. `_grey.jpg` files are PIL `convert("L")` copies.

| File | Pose | What it shows |
|---|---|---|
| `01_setup_start_pose_level.jpg` | board 20, 430 cm behind the foul line, level look | The Setup panel: Hand / Ball offset / My walk, the Start button, the brief's two lines. No rack, no readout, no pins on the deck |
| `02_choosing_board31_pitch-28.jpg` | board 31, 430 cm back, 28° down | Choosing the 10 pin: the leave rack, its one-time label, the lane, the corner tag. Nothing of the system |
| `03_drift_C219_foul_line_pitch-28.jpg` | foul line, 28° down | C219 (R 10 pin, start 31, aim 20, foul 28: DRIFT). Marks on the boards, the lane's dots and arrows dimmed, the splice between the two woods just past the arrows, flat outline buttons |
| `04_offview_C219_head_40_right.jpg` | the same reveal, head turned 40° to the right | The off-view arrow at the frame's left edge, pointing back down to the dots row. The sentence and buttons stay where they were placed (out of this view) |
| `05_mixed_drift+start_C284_foul_line_pitch-28.jpg` | foul line, 28° down | C284 (R 3-9: start 30 vs plan 28, foul 32): two causes, the longest sentence, five lines at 4 cm |
| `06_made_C217_foul_line_pitch-28.jpg` | foul line, 28° down | C217: "Made." and the green check. The lane's dots and arrows at full colour |
| `07_round_card_round_1_and_2.jpg` | foul line, 28° down | The round card after two rounds, "Start over" beside it (the hand is the preview's own hand model, drawn after LEAF's pinch) |

## What changed in this pass

1. **Lane language.** The lane is now two woods, as a wood lane is: the approach, the first 16 ft and the pin deck are maple (the base colour, unchanged), the middle is darker pine, and where they meet alternate boards end 15 cm later (the splice). The pine starts 487.68 cm past the foul line (even boards 502.68 cm) and ends 1767.84 / 1782.84 cm, 2 ft before the head pin; it lies on the lane's 105.41 cm only. It is scenery: nothing in the model reads it, and it starts past the arrows and past the target ring's far edge (477 cm), so no mark is drawn on it.
2. **Buttons.** UI Kit's bevelled glass style ("Prism") is replaced by its flat outline style ("Secondary"), plus a 0.3 cm light outline of the Lens's own, because UI Kit's outline alone was too faint over the wood (first take of stills 05 / 06). One helper (`UI/WimButton.ts`) builds every button.
3. **Draw order.** One table for the whole Lens (in `Lane/LaneBuilder.ts`), set by hand on every visual; the buttons' own visuals now get a fixed order too (left to the engine, three of the six Setup buttons had a dark plate drawn over the wood and three had none).
4. **Off-view arrow** and its one chime (below).
5. **Setup deck.** No pins stand on the deck during Setup: from the start pose the 10 pin sat behind the panel's "6 boards".

## Draw order, as read back

LEAF `v1-visual-audit` reads `getRenderOrder()` of every visual under the Lane and UI roots (enabled or not) against its own copy of the table, in three states. Final run: Setup 91 visuals, choosing 91, reveal 96; at the wrong order 0, not in the table 0, overlays that test or write depth 0. It was seen to fail with the plan tick put at order 5.

| Order | What | Visuals (reveal state) |
|---|---|---|
| 0 | gutters | 1 |
| 1 | wood (maple) | 1 |
| 2 | pine | 1 |
| 3 | board lines | 1 |
| 4 | foul line | 1 |
| 5 | the lane's dots and arrows | 1 |
| 6 | plan tick | 1 |
| 7 | start strip, walk bracket | 2 |
| 8 | aim dot | 1 |
| 9 | target ring | 1 |
| 10 | pins | 10 |
| 11 | ball | 1 |
| 20 | board readout | 1 |
| 21 | rack dots | 10 |
| 22 | rack name, one-time label, sentence stalk | 3 |
| 23 | sentence, round card cells, Setup texts | 33 |
| 24 | made check, the buttons' own visuals and outlines | 17 |
| 25 | button labels | 8 |
| 30 | corner tag | 1 |
| 31 | off-view arrow | 1 |

## Sizes, measured as drawn

From the final `v1-visual-audit` run (text bounds, mesh bounds, object positions; distance is from the eye at the pose of that state; px = degrees x 1590 / 36.59). "Brief" is the brief's or the design's number where there is one.

| Element | As drawn | From the eye | Brief / design |
|---|---|---|---|
| Setup label cap ("Hand") | 2.18 cm | 122 cm: 1.03° = 45 px | 2.2 cm |
| Setup note line (with descenders) | 2.43 cm tall, 46.3 cm wide | 119 cm: 1.17° = 51 px | 2.0 cm cap |
| Setup Start button | 11.00 x 10.00 cm | 121 cm: 5.20° x 4.73° | 11 x 10 cm |
| Setup − / + / < / > / Switch buttons | 7.00 x 7.00 cm | 119 cm: 3.36° = 146 px | 7 cm |
| Button label cap ("Start") | 1.82 cm | 121 cm: 0.86° = 37 px | 1.8 cm |
| Setup panel (c6) | 57 x 34.7 cm, 120.00 cm ahead, top 2.00° above eye level | screen box u 0.072–0.917, v 0.447–0.895 at a level look; v 0.044–0.487 at 28° down (top lowered to 11.21° below eye level) | "about 1.2 m ahead, a little below eye level" |
| Leave rack width | 20.00 cm | 120 cm: 9.53° = 414 px | 20 cm |
| Rack dot | 3.20 cm | 1.52° = 66 px | 3.2 cm |
| Leave name ("10 pin", with the p's descender) | 2.87 cm tall | 1.37° = 59 px | 2.4 cm cap |
| One-time stand-in label (3 lines) | 2.21 cm block | 1.05° = 46 px | 1.0 cm cap |
| Board readout ("31") | 6.07 cm | 161 cm: 2.15° = 94 px | 6 cm |
| Corner tag (2 lines) | 2.15 x 13.85 cm | 108 cm: 1.14° x 7.31° | 0.9 cm cap |
| Pin | 38.10 cm tall, 12.11 cm belly | 2344 cm (from the stand): 0.93° = 40 px | 15 in |
| One board | 2.70 cm | from the stand: 0.23° = 10 px at the dots row, 0.17° = 7 px at the arrows | 41.5 in / 39 |
| Start strip | 2.70 x 18.00 cm | 248 cm: 0.63° x 4.16° (27 x 181 px before the floor's foreshortening) | 1 board x 18 cm |
| Plan tick | 4.59 x 24.00 cm | 1.06° x 5.55° | 1.7 boards x 24 cm |
| Walk bracket (2-board drift) | 6.31 cm across | 274 cm: 1.32° = 57 px | drift + its 0.9 cm legs |
| Aim dot | 8.11 x 21.08 cm | 482 cm: 0.96° x 2.50° | 3 boards, 2.6 x long |
| Target ring | 15.14 x 39.35 cm | 1.80° x 4.67° | 5.6 boards, 2.6 x long |
| Sentence (C284) | cap 4.00 cm, block 33.75 x 23.1 cm, stalk 23.1 cm | 128 cm: cap 1.79° = 78 px | 4 cm cap, 33 cm wrap |
| Leave rack during the reveal | 12.00 cm | 131 cm: 5.25° | 0.6 scale |
| Again / next buttons | 11 x 10 cm, centres 12.21 cm apart vertically (13 cm in their tilted plane) | 131 cm: 4.83° x 4.35° | 11 x 10 cm, 3 cm gap |
| Off-view arrow | 4.50 x 4.50 cm | 100 cm: 2.58° = 112 px | "a small arrow" |

Angles for the floor marks are for their true length; on screen they are foreshortened by the floor's slope (the dots row is seen at about 35° from the foul line, the arrows at about 18°).

## Off-view arrow, as measured (LEAF `c7-off-view`, the test's own projection)

- Looking down the lane at the reveal: the dots-row target is at screen (0.425, 0.689), no arrow, no chime.
- Head turned 40° right: the target is outside the frame (u −0.708); the arrow is at (0.086, 0.647), 103.3 cm from the eye, 4.50 cm long, pointing −157.9° (the test's own direction to the target: −157.9°). One chime, played from the dots row (lane-local x −25.7, z −213.4).
- Level look: arrow at (0.464, 0.924) pointing −94.3° (down). Facing away from the pins: arrow at mid-height of a side edge, pointing straight sideways (0.914, 0.500, 0.0°).
- Edge: the arrow comes up when the target leaves the frame and stays until the target is 2° inside again (up 4° outside, still up 1° inside, gone 3° inside).
- Turning away again in the same reveal: the arrow, no second chime. A new reveal: one more chime. A make: no arrow, no chime. Before the roll: never (frame audit, 0 failures).

## Grey levels in the stills

Median of a small box (3 x 3 px on thin marks, 5 x 5 px otherwise) at the points the stills scenario printed (`[S10] PX <still> <spot> u v` in `devpost/LEAF_RUN_2026-11-25.txt`; pixel = (u x 1392, 160 + v x 1590)). Grey = 0.299 R + 0.587 G + 0.114 B.

| Still | Spot | Pixel | RGB | Grey |
|---|---|---|---|---|
| 03 C219 | start strip (green) | (551, 1349) | (100, 183, 113) | 150 |
| 03 C219 | plan tick (green) | (533, 1350) | (101, 181, 112) | 149 |
| 03 C219 | bracket bar (amber, pulsing) | (592, 1175) | (255, 210, 108) | 212 |
| 03 C219 | aim dot (green) | (728, 537) | (100, 183, 113) | 150 |
| 03 C219 | target ring (green) | (762, 536) | (93, 185, 108) | 149 |
| 03 C219 | lane dot, dimmed | (980, 1248) | (124, 127, 106) | 124 |
| 03 C219 | arrow, dimmed | (870, 552) | (130, 126, 109) | 125 |
| 03 C219 | maple | (721, 893) | (129, 103, 78) | 108 |
| 03 C219 | pine | (669, 349) | (116, 93, 75) | 98 |
| 03 C219 | board line (on maple) | (731, 893) | (134, 108, 83) | 113 |
| 04 off-view | the arrow | (120, 1189) | (248, 243, 223) | 242 |
| 05 C284 | start strip (amber, pulsing) | (690, 1347) | (255, 233, 177) | 233 |
| 05 C284 | plan tick (amber, pulsing) | (725, 1346) | (253, 226, 183) | 229 |
| 05 C284 | bracket bar (amber, pulsing) | (658, 1174) | (255, 233, 179) | 233 |
| 05 C284 | aim dot (green) | (790, 536) | (100, 183, 113) | 150 |
| 05 C284 | lane dot, dimmed | (1086, 1246) | (122, 129, 107) | 124 |
| 05 C284 | maple | (805, 892) | (129, 103, 78) | 108 |
| 05 C284 | pine | (719, 348) | (118, 95, 77) | 100 |
| 06 C217 | lane dot, full (a make) | (1055, 1246) | (234, 228, 194) | 226 |
| 06 C217 | arrow, full (a make) | (911, 552) | (236, 225, 194) | 225 |
| 06 C217 | maple | (779, 892) | (129, 103, 78) | 108 |
| 06 C217 | pine | (701, 348) | (116, 93, 75) | 98 |
| 06 C217 | board line (on maple) | (788, 892) | (138, 112, 87) | 117 |

Read-out: the pine is 8 to 10 grey levels under the maple (108 against 98–100): a band, not a second surface. Board lines are 5 to 11 above the wood they lie on. The day-4 relations hold: dimmed lane marks 124–125, green marks 149–151, amber marks 212–233, lane marks at full colour 225–226 for a make. The off-view arrow (242) is the brightest thing in its frame. The points printed for still 02 are not in this table: from the stand they fall under LEAF's banner at the top of the viewport.

## What still does not read, or cannot be judged here

- **Round card, still 07:** the dim cells ("Round 1", "Round 2", "Misses by cause") are grey 0.62 text over the wood and read weakly; Setup's second line was raised to 0.8 for the same reason in this session, the card was not (found after the final regression; left for the next session rather than changing code after it).
- **Buttons:** the Lens's outline and UI Kit's own outline are both drawn, at slightly different depths, so the border looks doubled from some angles (stills 01, 05).
- **The pine** is visible only from the foul line (it starts 16 ft down the lane); from the stand it is above the frame at the 28° look.
- **The glow and the chime** cannot be judged from a still; the chime is 2.0 s long, and whether that is "soft" on a device is unheard.
- **Setup at a level look** puts the far lane behind the panel's lower lines (still 01); the text stays readable in the still, on a device the real floor is behind it instead.
- Nothing here was seen on a device or by a second person.

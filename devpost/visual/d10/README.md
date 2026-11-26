# Day-10 preview stills (26 Nov 2026, session 10): the two lines, and the near-level look

SPECS 27 Interactive preview, panel captures as the capture tool returns them (JPEG, 1392 x 1910 px). The Lens viewport is rows 160 to 1749 of 1910; the lighter band above it is the preview panel's own margin.

**Every still here was driven by a script, not by a person.** The LEAF stills scenario `s11-d10-stills` planted each shot by case id, walked the head with the demo autopilot (DeviceTracking off) and then set the look. The corner tag says so on every frame ("scripted walk (test)"). LEAF's own overlay is switched off while a view is held. Build: the session-10 code, the same files the final regression ran on (`BUILD_LOG.md` row 10); taken 05:07 to 05:13 CST, after that regression.

| File | Pose | What it shows |
|---|---|---|
| `01_ghost_C219_foul_line_pitch-20.jpg` | foul line, 20° down | C219 (10 pin; start 31, aim 20, foul 28). In one frame: the 10 pin standing, the plan's line (green) running to it and the ball's line (amber) passing beside it, the dot and ring at the arrows, the sentence with its next move, and at the feet the start strip inside the plan's tick, the amber walk bracket, and the two lines 3 boards apart |
| `02_ghost_C219_foul_line_pitch-28.jpg` | the same reveal, 28° down | The scripted look of the earlier sets: every mark, word and button still inside the frame; the pin is above it |
| `03_aim_C231_foul_line_pitch-20.jpg` | foul line, 20° down | C231 (aim 22 against the plan's 20): the lines start together at the feet and part at the arrows; the dot is amber, 2 boards left of the ring |
| `04_mixed_C284_foul_line_pitch-20.jpg` | foul line, 20° down | C284 (3-9; start 30 against plan 28, foul 32): two causes, six lines of text at 3.3 cm. "plan 28" stands beyond both lines, 20 cm from its tick (see below) |
| `05_left_C603_foul_line_pitch-20.jpg` | foul line, 20° down | C603, a left-hander's 7 pin: C219 mirrored |
| `06_lane_edge_C127_foul_line_pitch-20.jpg` | foul line, 20° down | C127 (6 pin, walk drifted 4): the ball's line ends at the lane's right edge, 1,646 cm out, before it reaches the pin |
| `07_made_C217_foul_line_pitch-20.jpg` | foul line, 20° down | C217: "Made." and the check. No lines, no marks, no words on the lane; the lane's own dots and arrows at full colour |

## Measured as drawn (LEAF `c8-ghost-line`, final regression, 26 Nov 2026 04:12 CST; raw block in `devpost/LEAF_RUN_2026-11-26.txt`)

Read from the drawn objects (transforms, mesh bounds, materials, the camera's own projection) and compared with the scenario's own straight-line arithmetic.

| What | C219 (still 01 / 02) | Others |
|---|---|---|
| The ball's line, lane-local x and cm past the foul line | (−5.41, 0) → (−2.67, 231.0) → (−0.23, 437.5) → (17.24, 1915.6): boards 22.00 → 13.62. Own line: the same to 0.01 cm | C127: ends at (52.71, 1645.9), board 0.50, the lane's edge |
| The plan's line | (−13.51, 0) → (−6.69, 231.0) → (−0.58, 437.5) → (43.11, 1915.6): boards 25.00 → 4.05 | |
| Width across the lane | 2.70 cm (one board) on all six pieces | the same in every case |
| Gap between the two lines | 3.00 boards at the foul line, 0.00 at the arrows, 9.52 at the 10 pin | C231: 0.00 / 2.00 / 8.35. C284: 4.00 / 0.00 / 12.23. C127: 4.00 / 0.00 / 12.46 |
| How near each line passes the pin's centre (ball and pin touch at 16.8 cm) | ball's line 28.6 cm, plan's line 2.8 cm | C284, pin 3: 34.3 and 1.3 cm. C127, pin 6: 32.6 and 1.0 cm |
| Draw-in after the reveal starts | ball's line from 0.03 s (its far piece from 0.11 s), plan's line from 0.47 s (far piece 0.56 s); both whole at 0.9 s, when the sentence comes | within 0.02 s of that in every case |
| Draw order | plan's line 6, ball's line 7; marks 8 to 11; pins 12; words 14 | `v1-visual-audit`: 106 visuals in the reveal state, 0 at a wrong order |
| 20° down: height in the frame, 0 = top, 1 = bottom | 10 pin 0.048 to 0.080; both lines' far ends 0.080; ring 0.432 to 0.471; sentence 0.507 to 0.793; start row 0.849 to 0.896; bracket 0.918 to 0.943 | C127: the ball's line ends at 0.100 |
| 28° down | ring 0.218 to 0.258; sentence 0.295 to 0.578; start row 0.633 to 0.677; bracket 0.698 to 0.722; pin and line ends above the frame (−0.19 to −0.16) | |
| Words | "you" 5.61 x 3.14 cm, 221 cm out, 0.68°, 2.5 cm clear of the strip; "plan 31" 10.00 x 3.83 cm, 0.83°, 3.2 cm clear of the tick; "walk" 7.20 x 3.17 cm, 206.5 cm out, 0.72°, 2.1 cm clear of the bracket; "you" 10.52 x 5.88 cm, 450 cm out, 0.71°; "plan 20" 20.24 x 7.18 cm, 0.87°, 6.0 cm clear of the ring | C284: "plan 28" is 20.1 cm from its tick |
| Marks at the feet | bracket 204.8 to 210.4 cm past the line at rest (legs 4 cm; 204.5 as read in mid-pulse), the lane's dots at 212.1 to 214.6, strip 219 to 229, tick 217 to 231 | |

## Grey levels in the stills (5 x 5 pixel means, 0 to 255; spots from the scenario's own "PX" lines, the near pieces by an own projection that matches a printed spot to 4 decimals)

| Spot (still 01) | RGB | Grey |
|---|---|---|
| Ball's line, bright, 215 cm out | 255, 212, 117 | 214 |
| Ball's line, bright, 1,177 cm out (about 5 px wide there) | 239, 201, 110 | 202 |
| Ball's line, faint stretch, 334 cm out | 174, 139, 92 | 144 |
| Plan's line, bright, 215 cm out | 100, 183, 113 | 150 |
| Plan's line, bright, 1,177 cm out | 110, 177, 116 | 150 |
| Plan's line, faint stretch, 334 cm out | 120, 129, 93 | 122 |
| Maple beside the lines, 300 cm out | 136, 110, 85 | 115 |
| Pine, 700 cm out | 120, 97, 79 | 101 |
| A lane dot, dimmed | 128, 125, 106 | 124 |
| Start strip (green) / walk bracket (amber, glowing) | 100, 183, 113 / 254, 230, 171 | 150 / 231 |

## What these stills still do not show, and what reads poorly

- A person driving. Nobody has walked a shot with the keyboard and mouse.
- A furnished bowling centre: the lane stands in the preview's grey grid room.
- **The plan's line in its faint stretch is only 7 grey levels above the maple** (122 against 115). It is told from the wood by its hue, not its brightness; under the words that is the point, but on a grey-only display it would nearly vanish there. The ball's faint stretch is 29 above.
- **At the pins the picture is small.** The 9.5-board gap of still 01 is about 0.77° of the view (32 px of the 1,590), a line is about 3 px wide there, and a 5 x 5 patch at the ball's line's very end reads 134, not far above the wood.
- **"plan N" can stand far from its tick.** A word never stands in front of a line. Where the ball's line starts close to the start board, the word goes beyond both lines: 20 cm in still 04, at most 22.8 cm on the case set (88 of 2,690 words are more than 12 cm from their mark). There it reads as naming the green line, which is the plan's, but not the tick.
- **The lines are the ball's centre, one board wide; a ball is 8 boards wide.** On a single pin, and on 3-9 and 2-8 (one pin behind the other), the plan's line runs within 3.5 cm of each pin's centre, so it visibly meets the pin. On the other two-pin leaves (3-6, 2-4, 6-10, 4-7) it passes 5.2 to 9.6 cm from the pins' centres: on screen it grazes a pin or runs just beside it (a pin is 12.1 cm wide), though the model's ball touches both. None of those four is in these stills.
- Motion and sound: the draw-in, the bloom and the pulse are not in a still; no video exists yet.
- `../d9/`'s reveal stills (03, 04, 05) show the reveal before this session and were not retaken.

## One fault found while taking them

The first take (03:52 to 04:02) held the first view 130 s and the others 70 s each. The capture script gave up waiting for the second view two seconds before it came, so the 28° still was missed, and LEAF cut the scenario at its own 600 s limit after the seventh capture ("timed out after 600s"; the block is in the run file). The fault was the stills script's, not the Lens's. Holds are now 60 s and 40 s; these seven stills are from the second take, which PASSED in 352 s.

# Day-11 preview stills (26 Nov 2026, session 11): the stand-in centre, the reveal retaken, the off-view arrow

SPECS 27 Interactive preview, panel captures as the capture tool returns them (JPEG, 1392 x 1910 px). The Lens viewport is rows 160 to 1749 of 1910; the lighter band above it is the preview panel's own margin.

**Every still here was driven by a script, not by a person.** The LEAF stills scenario `s12-d11-stills` set the head pose (DeviceTracking off), planted each shot by case id and walked the head with the demo autopilot. The corner tag says so on every frame: "Lens Studio preview · stand-in lane and centre · scripted walk (test)". LEAF's own overlay is switched off while a view is held. Build: the session-11 code, the files the regression ran on (`BUILD_LOG.md` row 11); taken 10:50 to 10:56 CST in the regression's last run, which PASSED in 360 s.

**The centre is a stand-in.** Neighbour lanes, division caps, a ball return, a masking unit, carpet and a settee, as plain flat-coloured boxes made in the project (`Assets/Scripts/Lane/CentreMeshes.ts`). No imported model, no texture, no lettering, no brand mark. Its sizes are round figures of ours, not a real house's; only the neighbour lanes repeat this lane's real width and length. The lane itself is unchanged.

| File | Pose | What it shows |
|---|---|---|
| `01_centre_from_behind_the_settee.jpg` | 1,000 cm behind the foul line, 20 cm right of the centre line, turned 4° left, 10° down | The place, while choosing the 10 pin: the lane in play between two neighbour lanes with full racks, the caps between them, the ball return with three balls on the right, the masking unit over the pins, the carpet, the settee's back at the left. The rack at the lower right is the Lens's own leave rack, placed for a bowler on the approach; from here it sits low in the frame, with its name and hint below the frame |
| `02_choosing_board31_pitch-20.jpg` | the stand: board 31, 430 cm back, 20° down | Before the shot. The 10 pin, the rack "10 pin", "Pick your board and arrow. Hold still to lock." Nothing of the plan is drawn. The ball return's end is at the right edge |
| `03_ghost_C219_foul_line_pitch-20.jpg` | foul line, 20° down | C219 (10 pin; start 31, aim 20, foul 28) in the centre: the 10 pin standing under the masking unit, the plan's line (green) reaching it and the ball's line (amber) passing beside it, the dot and ring at the arrows, the sentence with its next move, the marks at the feet. `d10/01` is the same reveal in the empty room |
| `04_drift_C219_foul_line_pitch-28.jpg` | the same reveal, 28° down | **Retake of `d9/03`.** Every mark, word and button inside the frame; the pin is above it. No arrow: the mark the sentence names is in view |
| `05_offview_C219_head_40_right.jpg` | the same reveal, head turned 40° right, 28° down | **Retake of `d9/04`.** The whole reveal is outside the view. The arrow, at the left edge, now points up and left to the standing pin (155° on screen); in `d9/04` it pointed down and left to the dots row (−158°). What is in view is the right-hand neighbour lane and the caps |
| `06_level_C219_foul_line_pitch-5.jpg` | the same reveal, 5° down | A near-level look after the roll: the pin and both lines' far ends are in view, the marks at the feet are not, so the arrow points down to the named mark. The arrow lies over the sentence's first line (see below) |
| `07_mixed_C284_foul_line_pitch-28.jpg` | foul line, 28° down | **Retake of `d9/05`.** C284 (3-9; start 30 against plan 28, foul 32): two causes, six lines of text, both lines, "plan 28" beyond them |

`d9/03`, `04` and `05` stay in their folder as build history; these three replace them.

## Measured (LEAF, 26 Nov 2026; raw blocks in `devpost/LEAF_RUN_2026-11-26.txt`, "session 11")

| What | Value | From |
|---|---|---|
| The centre | 20 parts, 3,143 vertices, 5,022 triangles, one mesh and one flat colour each; all 20 test and write depth | `v1-visual-audit`, read from the drawn meshes |
| Nearest part to the lane's centre line below 60 cm, from the deck's end to the approach's back | 62.09 cm (the ball return's hood); the lane's edge is at 52.71 cm, its gutter's outer edge at 76.2 | `v1`; `tests/centre_meshes.test.mjs` |
| Masking unit | bottom edge 60.0 cm up, top 230 cm, front 1,788.8 cm past the foul line, 528.3 cm wide. The sight line from the stand (150 cm up, 430 cm back) to the 10 pin's top passes its front 43.8 cm up; the highest sight line from any standing spot checked, 45.1 cm | `v1`; node |
| Neighbour lanes | 105.41 cm wide, centred 170.18 cm (67 in) each side, pine from 487.68 to 1,767.84 cm; ten pins each, 38.1 cm tall | node |
| Ball return | hood 46 x 90 cm, 62 cm high, 30 to 120 cm behind the foul line; rack 38 cm wide, 40 cm high, to 300 cm; three balls 21.59 cm across | node |
| Settee | 160 cm wide, 70 to 230 cm left of the centre line, seat 42 cm, back 86 cm, 610 to 665 cm behind the foul line | node |
| Draw order | 126 visuals read in the reveal state, 0 at a wrong order, 0 not in the table. Floors, masking unit and pit at order 0; the standing furniture at 12, with the pins, after every flat mark | `v1` |
| Corner tag | "Lens Studio preview · stand-in lane and centre ·" / "scripted walk (test)": 18.13 cm wide (was 13.85), 2.15 cm high at 108 cm = 9.56° x 1.14° | `v1`; words checked by `c1` |
| Off-view arrow, still 05 | at screen 0.086, 0.331, pointing 155.0°; the scenario's own direction to the pin 155.0°, to the dots row −157.9°. 4.50 cm long, 103.4 cm from the eye. One chime, from the pin (45.7, 19.1, −1,908.0 cm) | `c7-off-view` |
| Off-view arrow at a level look (`c7`; still 06 is the same reveal 5° down, its arrow at 0.459, 0.924) | at screen 0.464, 0.924, pointing −94.3°; own direction to the dots-row mark −94.3° | `c7`, `s12` |
| Off-view arrow, an aim miss (C231, no still) | 10° up: the pin in view, the aim dot below the frame; arrow pointing −87.0°, own direction to the dot at the arrows −87.0°; chime from (−5.4, 0, −457.2 cm) | `c7` |
| What the centre costs a frame | **0.14 ms** at the stand (28° down) and **0.06 ms** looking at the whole centre, on frames of about 22 ms: in one run the centre was switched off and on in turn, six blocks of 120 frames each way (off 22.05 ms, on 22.18 ms; off 22.11, on 22.17) | `s13-centre-frame-time` |
| Frame time in Setup at the stand, separate runs (median of 200 frames) | before the centre 42.0 and 41.0 ms; with it 42.2, 46.8 and 44.8 ms. Not a fair comparison: the last two were taken with the machine's load average at 10, which is why `s13` was written | `s3-dwell-timing` |
| In still 03, height in the frame (0 = top, 1 = bottom) | masking unit's trim 0.031; 10 pin 0.048 to 0.080; the right neighbour's head pin 0.069; the pit behind the deck 0.053 | `s12`, the camera's own projection |
| In still 06 | masking unit's middle 0.368, its trim 0.442; 10 pin 0.457 to 0.487; both lines' far pieces 0.560; dot and ring 0.853; arrow 0.924 | `s12` |

## Grey levels in the stills (5 x 5 pixel means, 0 to 255; spots from the scenario's "PX" lines, the rest picked by hand on the named part)

| Spot | RGB | Grey |
|---|---|---|
| The room (the preview's grid), stills 01 and 06 | 59 to 62, neutral | 59 to 62 |
| Masking unit, face (stills 01, 06) | 73, 75, 87 | 76 |
| Masking unit, trim along its bottom edge | 110, 117, 134 | 117 to 121 |
| The pit behind the deck | 66, 66, 66 | 66 |
| Neighbour lane, pine / maple | 105, 86, 71 / 118, 95, 77 | 90 / 100 |
| This lane, pine / maple (still 01) | 118, 95, 77 / 130, 104, 79 | 100 / 109 |
| A neighbour's head pin | 212, 213, 208 | 212 |
| Division cap, top (still 02) | 99, 102, 109 | 102 |
| Ball return, top / the face toward the bowler (still 01) | 100, 101, 107 / 87, 90, 97 | 102 / 90 |
| A ball on the rack (still 01) | 142, 79, 100 | 100 |
| Carpet (still 01) | 74, 79, 99 | 80 |
| Settee, top / back / side (still 01) | 113, 86, 89 / 99, 77, 80 / 84, 72, 76 | 94 / 84 / 76 |
| Off-view arrow (stills 05, 06) | 248, 243, 223 | 242 |
| Still 03: start strip / walk bracket / aim dot | 100, 183, 113 / 255, 233, 176 / 100, 183, 113 | 150 / 233 / 150 |
| Still 06: the ball's line and the plan's line, far pieces | 247, 206, 123 / 108, 176, 115 | 209 / 149 |

## What these stills still do not show, and what reads poorly

- A person driving. Nobody has walked a shot with the keyboard and mouse.
- A real centre. This is a set of boxes: no ceiling, no walls, no light, no people, no scoring monitors. Past the outer lanes and above the masking unit the preview's grid room shows.
- **The centre is faint.** The preview draws the Lens the way the additive display does, so everything dark is see-through and the room's grid shows through every part, the lanes included. The masking unit's face is only 14 to 17 grey levels above the room (76 against 59 to 62); it reads by its lighter trim (117 to 121) and its outline. The pit is 4 to 7 above the room: it does not read at all. The first take's darker panel was all but invisible, which is why it is a mid tone now.
- **Boxes have no light on them.** A box's top, the faces toward and away from the bowler, and its sides are three flat shades of one colour (1, 0.8, 0.62). That is all that tells a face from its neighbour.
- **In still 06 the arrow lies over the sentence.** The arrow sits 5 cm inside the frame's bottom edge by design; at a 5° look the sentence's first line is at the same height, so the two overlap. It is a small arrow on large words and both stay legible, but it is not clean. Not changed in this session.
- **In still 01 the leave rack is cut by the frame's bottom edge**, and its name and hint are below it: the rack is placed for the working look from the approach (20° to 28° down), and this still looks 10° down from far behind it.
- From behind the settee, or from the neighbour's side of the ball return, the Lens's words (the board readout, the labels on the marks, the sentence) would draw over the furniture: text skips the depth test here. No still shows it, and a bowler on the approach never has furniture between the eye and the words.
- The foul line of the lane in play is brighter and thinner than the neighbours' (it is the lane's own mark, drawn as before; theirs is scenery).
- Motion and sound: no video exists yet. The chime has been played and counted, and heard by nobody.

## Faults found while taking them

1. **Take 1 (09:04): the settee hid the approach, and the lane's board lines showed through it.** It stood 240 cm wide straight behind the approach; from behind it filled the lower 40 % of the frame. The lane's flat marks skip the depth test, so they were drawn over a settee drawn before them. Fixed in the Lens: the settee is 160 cm wide and stands left of the lane's line, and the standing furniture is drawn after every flat mark, in the order the lane's own pins use.
2. **Take 1: the masking unit was almost invisible** (a dark panel on an additive display). It is a mid tone now.
3. **Take 1 was cut at 09:06** when Lens Studio's sign-in refresh reset the Lens under it; one dispatch before that never started (a second Lens reset after a recompile).
4. **Take 2 (09:16 to 09:22, PASSED): one capture was saved at 1014 x 1392** (the capture tool was given a size limit by mistake). These seven stills are from the third take, all at full size.

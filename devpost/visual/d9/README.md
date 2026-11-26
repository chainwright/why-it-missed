# Day-9 preview stills (26 Nov 2026, session 9): after judge round 2

SPECS 27 Interactive preview, panel captures as the capture tool returns them (JPEG, 1392 x 1910 px; still 06 was captured at 801 x 1100). The Lens viewport is rows 160 to 1749 of 1910; the lighter band above it is the preview panel's own margin.

**Every still here was driven by a script, not by a person.** A LEAF stills scenario set the head pose (DeviceTracking off) and planted the shot by case id: `s10-d7-stills` for 01 to 06, `s9-round-stills` for 07 and 08. The corner tag says so on every frame ("scripted walk (test)") and the round cards carry "Demo round: shots planted by script". LEAF's own overlay (the green "RUNS: ..." line) is switched off while a view is held. Build: commit `cc34859` plus a fix to the stills script's own "choosing" hold (below); the Lens code is `cc34859`'s.

| File | Pose | What it shows |
|---|---|---|
| `01_setup_start_pose_level.jpg` | board 20, 430 cm behind the foul line, level look | Setup: "Right-handed", "Ball lands 6 boards right of my slide foot", "I usually walk straight", Start; three notes, the second marking the board numbers as not coach-checked, the third the stand-in line. No rack, no pins |
| `02_choosing_board31_pitch-28.jpg` | board 31, 430 cm back, 28° down | Choosing the 10 pin: the rack, its name, and under it "Pick your board and arrow. / Hold still to lock." Nothing of the system |
| `03_drift_C219_foul_line_pitch-28.jpg` | foul line, 28° down | C219 (10 pin, start 31, aim 20, foul 28): "Your walk drifted 3 boards right. Next ball: start on 31 and walk straight." Marks named: "you" and "plan 31" under the start strip and the plan tick, "walk" beside the amber bracket, "plan 20" and "you" past the arrows |
| `04_offview_C219_head_40_right.jpg` | the same reveal, head turned 40° right | The off-view arrow at the frame's left edge |
| `05_mixed_drift+start_C284_foul_line_pitch-28.jpg` | foul line, 28° down | C284 (3-9, start 30 against plan 28, foul 32): two causes and "Next ball: start on 28 and walk straight." Six lines |
| `06_made_C217_foul_line_pitch-28.jpg` | foul line, 28° down | C217: "Made." and the check. No marks, no words on the lane, no second line |
| `07_round_card_round_1.jpg` | foul line, 28° down | The card after round 1 (3 of 6), with its caption. The hand is the preview's hand model, left where LEAF's simulated pinch ended |
| `08_round_card_round_1_and_2.jpg` | foul line, 28° down | The card after round 2: the same six leaves again (5 of 6). Planted numbers: this is what the card looks like, not anyone's result |

## Measured as drawn (LEAF, 26 Nov 2026, `devpost/LEAF_RUN_2026-11-26.txt`)

| Element | As drawn | From the eye |
|---|---|---|
| Sentence block, C219 (sentence + next-ball line, five lines) | 32.3 x 24.0 cm | inside its band; letters stepped down from 4 cm |
| Sentence block, C284 (six lines) | 33.6 x 24.4 cm, letters 3.40 cm | 128 cm: 1.52° = 66 px |
| "Made." | letters 4.00 cm | unchanged |
| "you" under the start strip | 3.14 cm tall, 174 cm past the foul line | 0.79° |
| "plan 31" / "plan 28" under the plan tick | 3.83 cm tall (with the p's descender), 163 cm past the line | 1.00° |
| "walk" beside the bracket | 3.17 cm tall, 7.20 cm wide, 2.10 cm clear of the bracket's end | 0.68° |
| "plan 20" past the target ring | 7.18 cm tall, 484 cm past the line | 0.81° |
| "you" past the aim dot | 5.88 cm tall, 524 cm past the line | 0.62° |
| Hint under the rack (two lines) | 15.90 x 3.06 cm; the rack's drawn extent ends 16.24 cm below its centre (limit 16.5) | 121 cm: 1.45° for the block |
| Setup sentence ("Ball lands 6 boards / right of my slide foot") | 17.72 x 4.83 cm in its 26 x 7 cm cell | 119 cm: 2.32° for the two lines |
| Setup panel | 57 x 37.9 cm; drawn bottom 37.56 cm under its top | screen box u 0.070–0.918, v 0.447–0.934 at a level look |
| Round card caption | 2.12 cm tall (with descenders) | screen v 0.257–0.283, the table's top at 0.293 |
| Round card dim cells ("Round 1", "Misses by cause") | brightness 0.797 (was 0.618); counts 0.944 | |
| Draw order | 100 visuals read in the reveal state, 0 at a wrong order, 0 not in the table; the five labels at order 12 | |

## What these stills still do not show

- A person driving. Nobody has walked a shot with the keyboard and mouse.
- A furnished bowling centre: the lane stands in the preview's grey grid room.
- The ball's path. After a miss the pin and the marks are still about 25° apart and nothing joins them (the "ghost line" from judge round 2 is not built).
- Grey levels: not re-measured for this set (the marks' colours did not change since `../d7/`).

## One fault found while taking them

The first take of still 02 showed no hint under the rack. The Lens was right: the stills script's "choosing" hold had been standing still long enough to lock (the log shows LOCKED one second into the hold), and the hint goes at the lock. The same script took the day-7 "choosing" still, so that frame also showed a locked Lens without anyone noticing. The hold now moves at once and the scenario fails if the view does not stay unlocked with the hint up; still 02 is from the fixed script.

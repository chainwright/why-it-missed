# For the judges: Why It Missed in 5 minutes

State on 26 Nov 2026 (Lens code as of commit `d4a08f5`). There is no video and no Devpost page yet; both need a person and are listed at the end. Everything else here points at files in this repo.

**What it is.** A SPECS Lens for bowlers who keep leaving spares. Nothing is drawn while you choose your board and your arrow. You lock them by standing still (your hands are on the ball), walk your approach, and if the spare stays up the lane tells you which part was off, on the boards themselves: where you started, where you aimed, or how your walk drifted. Then it tells you the next move: "Your walk drifted 3 boards right. Next ball: start on 31 and walk straight."

**What you are looking at.** Lens Studio's preview, not glasses. The lane, the roll and the pin fall are a stand-in worked out by geometry. So far every walk in the stills and the logs was set by a test script, and the Lens says so on screen ("scripted walk (test)"). No person has walked a shot with the keyboard yet, and no coach has checked the stand boards. `CLAIMS.md` has the full list.

## For judges: each criterion, and where to look

| Criterion | What to look at | Where |
|---|---|---|
| **Design** (a complete, coherent product) | The whole loop in stills: Setup → choosing blind → the reveal with its next move → off-view arrow → two causes → a make → the round card → both rounds. The reveal as it is now, with the ball's line and the plan's line from the foul line to the pin in one frame, in a stand-in bowling centre: `visual/d11/` | `visual/d11/`, `visual/d10/` and `visual/d9/` with their READMEs; `EVIDENCE.md` § Design |
| **Technical** (how well it is built; CLAD, Lens Studio, the MCP) | 21 node suites and 18 LEAF scenarios, each new check seen failing first; the rule on 776 cases, in node and inside the Lens; six broken rules each caught | `EVIDENCE.md` § Technical; `CASES_RUN.txt`; `LEAF_RUN_2026-11-26.txt` (search "session 10 FINAL REGRESSION"); `MUTATION_RUN_2026-11-25.txt`; `BUILD_LOG.md` |
| **Innovation** (does it differ from what exists) | The answer comes after you commit, not before, and it names which of three things failed. What we found that is close | `EVIDENCE.md` § Innovation; `CLAIMS.md`, last "Not claimed" line |
| **Presentation** (problem, who, why, end to end) | Not there yet: no video, no page, no named bowler | "Needs a person", below; `EVIDENCE.md` § Presentation |
| Rules (new work, planned first, disclosures) | Brief committed first, then the reference, then Lens code; what predates the brief; packages and sounds | `EVIDENCE.md` § Stage one and § Disclosures; `BUILD_LOG.md` rows 0 and 1 |

## 1. Look (2 min): the stills in `visual/d11/` (the current build, in its stand-in centre), `visual/d10/` and `visual/d9/`

Session 11 (26 Nov 2026) put a stand-in centre round the lane and retook the reveal. Start with `d11/03_ghost_C219_foul_line_pitch-20.jpg` (the moment, in the centre), `d11/02_choosing_board31_pitch-20.jpg` (before the shot) and `d11/01_centre_from_behind_the_settee.jpg` (the place). The `d10` and `d9` stills in the table below were taken before the centre existed: the Lens in them is the same except for the room behind it, the tag's words ("stand-in lane", now "stand-in lane and centre") and what the off-view arrow points to.

| Still | Shows |
|---|---|
| `d10/01_ghost_C219_foul_line_pitch-20.jpg` | **Cause and effect in one frame**, 20° down from the foul line: the 10 pin standing, the plan's line (green) reaching it, the ball's line (amber) passing beside it, the two lines 3 boards apart at the feet and 9.5 at the pin, "Your walk drifted 3 boards right. Next ball: start on 31 and walk straight." |
| `d10/06_lane_edge_C127_foul_line_pitch-20.jpg` | The ball's line ending at the lane's edge before the pin |
| `d9/01_setup_start_pose_level.jpg` | Setup in a bowler's words: "Ball lands 6 boards right of my slide foot", "I usually walk straight"; the board numbers marked as not coach-checked |
| `d9/02_choosing_board31_pitch-28.jpg` | Choosing blind: the lane, the rack "10 pin", "Pick your board and arrow. Hold still to lock." Nothing of the plan |
| `d10/04_mixed_C284_foul_line_pitch-20.jpg` | Two causes at once |
| `d10/07_made_C217_foul_line_pitch-20.jpg` | A make: "Made." and a check, nothing picked apart |
| `d9/08_round_card_round_1_and_2.jpg` | The round card, the same six leaves twice, captioned "Demo round: shots planted by script" |

## 2. Check (2 min)

- **The plan came first.** `design-brief.md` is in the first commit (`777f32d`, 17 Nov 2026) with the SPECS template; the Python model it ports is in the second (`049df1f`); Lens code starts in the third (`efb357a`). What changed after approval is listed at the end of the brief.
- **The rule.** `CASES_RUN.txt`: 769 of 769 model cases, 0 of 129 controls blamed, port equal to the reference on 776 of 776. It is a consistency check of the rule inside its own model; the file says so.
- **Every done criterion has a LEAF test**, and the final run of all of them on this commit is in `LEAF_RUN_2026-11-26.txt` under "session 10 FINAL REGRESSION": 18 of 18 PASSED on 26 Nov 2026, 04:06 to 05:13 CST, one scenario at a time, plus the four stills scenarios (one dispatch of `s10` was cut by a Lens reset and sent again; both blocks are in the file).
- **What is proven and what is not:** `CLAIMS.md`.

## 3. Run it (optional)

`bash tests/all.sh` runs the node suites (Node 22.15 or newer, Python 3). On a fresh clone one suite is skipped with a message, because it needs a folder Lens Studio generates.

To see the Lens, open `WhyItMissed.esproj` in Lens Studio 5.23.2 and start the preview (SPECS, Interactive). It opens on Setup. The LEAF panel lists the scenarios; `s12-d11-stills`, `s11-d10-stills`, `s10-d7-stills` and `s9-round-stills` hold each view of the stills for 40 to 45 seconds. Driving it by hand with the preview's keyboard and mouse is the intended way to try it, and it is untested: nobody has done it yet.

## Needs a person

These are not in the repo and the build cannot produce them:

1. **The video** (under 3 minutes, public on YouTube) and **the Devpost page**. Needs a person.
2. **One person-driven take** with the keyboard and mouse, with its log, before any clip is shown. Needs a person.
3. **A coach's check** of the stand boards, the 2-board step, the 6-board offset and the walk-straight rule. Until then they are marked "our geometry, not yet coach-checked". Needs a person.
4. **A named bowler with something at stake**, real and consenting. The brief's "I bowl in a league" has no name behind it in this repo. Needs a person.
5. **Listening to the two sounds**; first-time testers; the Discord post; whether the repo goes public. Needs a person.

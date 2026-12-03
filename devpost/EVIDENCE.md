# EVIDENCE: Why It Missed

Each judging criterion, and where the proof is. State on 26 Nov 2026, Lens code as of commit `d4a08f5`. Every entry points at a file in this repo and was filled from that file's contents. Where there is no proof yet the row says so; where it takes a person it says "needs a person".

Build: `d4a08f5` · LEAF runs: `LEAF_RUN_2026-11-17.txt`, `LEAF_RUN_2026-11-25.txt`, `LEAF_RUN_2026-11-26.txt` · case run: `CASES_RUN.txt` (26 Nov 2026) · video: none yet (needs a person)

## Stage one (pass / fail)

| Requirement | Proof |
|---|---|
| New project, started in the submission period | First commit `777f32d`, 17 Nov 2026 00:39 CST: the SPECS Base Template and the approved `design-brief.md` |
| Planned with the skill pack, before the build | `design-brief.md` (`status: approved`) in `777f32d`; the reference in `049df1f`; first Lens code in `efb357a`. `BUILD_LOG.md` row 1 records the `plan-lens` interview |
| Pre-existing work disclosed | The Python reference in `spare-reference/` was written on 11 Nov 2026, inside the period, before the brief. `BUILD_LOG.md` row 0 and `spare-reference/README.md` (with hashes, and what cannot be proven about the date) |
| Built with CLAD, Lens Studio and the Lens Studio MCP | `BUILD_LOG.md`, sessions 1 to 10: every session ran against Lens Studio 5.23.2 through the MCP (in session 10 through a second Claude Code client; row 10 says why). There is no session recording in the repo; a clip of a real session needs a person |
| Runs in the Lens Studio preview | 18 LEAF scenarios run in the preview on this commit: 18 of 18 PASSED on 26 Nov 2026, 04:06 to 05:13 CST, one scenario at a time, on the session-10 build; the four stills scenarios (`s8` to `s11`) also PASSED (one dispatch of `s10` was cut when Lens Studio's sign-in refresh reset the Lens at 04:56, and was sent again; both blocks are in the file) (`LEAF_RUN_2026-11-26.txt`, "session 10 FINAL REGRESSION"). Stills: `visual/d9/` and, for the reveal, `visual/d10/`. Session 11 (the stand-in centre, the off-view arrow's target) ran them all again one at a time on 26 Nov 2026, 09:23 to 11:14 CST, with two new scenarios (`s12` for its stills, `s13` for the centre's frame time): 24 of 24 PASSED on the final code, after two test-script races were found and fixed (`BUILD_LOG.md` row 11; `LEAF_RUN_2026-11-26.txt`, "session 11 regression"). Stills: `visual/d11/` |
| Video under 3 minutes, public | None yet. Needs a person |
| Repo has the Lens Studio project and `devpost/` at the root | `WhyItMissed.esproj`, `Assets/`, `Packages/`, `devpost/`, `README.md` |
| No third-party trademarks or unlicensed music | The only product name on screen is "Lens Studio" (the hackathon's own tool), in the corner tag. No logos. The Lens has no music, only two short generated sounds (Disclosures). Music for the video: needs a person |

## Design: a complete, coherent product, not a proof of concept

| What a judge should see | Proof |
|---|---|
| The whole loop: Setup → a leave → choose blind → lock by standing still → approach → roll → reveal → next move → round card → round 2 | Stills `visual/d9/01` to `08` and, for the reveal as it is now, `visual/d10/01` to `07`; LEAF `c6`, `c1`, `c2`, `c3`, `c4`, `c5`, `c5b` in the final regression. An uncut take by a person: needs a person |
| Hands free: no pinch between choosing and the reveal | LEAF `c2-dwell-lock` (the lock is 1.0 s of standing still, on the first frame at or past 1.0 s) and `c3-release-and-roll` (the release is 0.5 s of standing still at the foul line) |
| Shows only what is needed: nothing of the plan before the roll | LEAF `c1` to `c7` audit every frame against an allow-list: 0 failures in the final regression |
| The loop does not dead-end after a miss | Every miss sentence is followed by "Next ball: ..." with the plan's own boards; in the model, following it makes the spare on all 538 misses of the case set (`tests/next_ball.test.mjs`) |
| Words a bowler knows | Setup: "Ball lands 6 boards right of my slide foot", "I usually walk straight"; under the rack "Pick your board and arrow. Hold still to lock."; the marks are named "you", "plan 31", "walk" (stills 01, 02, 03) |
| Designed for the narrow view | Sizes and screen boxes measured as drawn: `visual/d9/README.md` and `visual/d7/README.md`. From the foul line, 20° down, the standing pin, the arrows' marks, the sentence and the marks at the feet are in one frame, joined by the ball's line and the plan's line; 28° down holds all of it but the pin (LEAF `c8-ghost-line`, `s5-one-look`, `c4`; `visual/d10/README.md`) |
| Honest labels | "scripted walk (test)" on script-driven frames; "Demo round: shots planted by script" on planted round cards; "Board numbers are our geometry, not yet coach-checked." on Setup |

Since session 11 the lane stands in a stand-in bowling centre (neighbour lanes, ball return, masking unit, carpet, settee: plain boxes made in the project, labelled "stand-in lane and centre" on every frame; stills `visual/d11/`). Not there: a real centre or a likeness of one; practising one chosen leave; changing hand or offset mid-session; telling the Lens "I made it" or "I fouled".

## Technical: how well it is built, and its use of CLAD, Lens Studio and the MCP

| What | Proof |
|---|---|
| The rule on the case set: 769 of 769 model cases, 0 of 129 controls blamed; the TypeScript port equals the Python reference on 776 of 776 cases and 44 of 44 leaves | `CASES_RUN.txt` (26 Nov 2026). It is a consistency check inside the rule's own model, and the file says so |
| The same rule inside the Lens | LEAF `p1-case-set`: PASSED, 26 Nov: 769/769 model cases, 0 fails; the 7 cases that need a bowler get the label the case set recorded |
| Six broken rules, each caught by node and inside the Lens | `MUTATION_RUN_2026-11-25.txt`; node re-run in `CASES_RUN.txt` |
| One LEAF scenario per done criterion, all passing on this commit | `LEAF_RUN_2026-11-26.txt`, "session 10 FINAL REGRESSION": 18 of 18 PASSED on 26 Nov 2026, 04:06 to 05:13 CST, one scenario at a time, on the session-10 build; the four stills scenarios (`s8` to `s11`) also PASSED (one dispatch of `s10` was cut when Lens Studio's sign-in refresh reset the Lens at 04:56, and was sent again; both blocks are in the file) |
| Cause and effect in one frame (judge round 2: "nothing joins the error at the feet to the miss at the pin") | After a miss the lane carries two lines from the foul line to the back of the pin deck: the ball's path (amber) and the plan's path (green), both the straight line the rule and the roll already use. LEAF `c8-ghost-line` reads their ends, widths, colours and draw order from the drawn objects against its own straight-line arithmetic, and checks that at 20° down the standing pin, the arrows' marks and the marks at the feet are inside one frame, and that everything of the reveal is inside the frame at 28° as well. It FAILED on the build before (70 checks: no lines; the start row and its words outside the frame at 20°), then PASSED. In the drift case it measures the two lines 3.00 boards apart at the foul line, 0.00 at the arrows and 9.52 at the 10 pin. Stills: `visual/d10/` |
| Each new check failed once before it was trusted | `BUILD_LOG.md` rows 4 to 10; the raw FAILED blocks are in the LEAF run files (search "BROKEN ON PURPOSE" and "must FAIL") |
| Node gate | `bash tests/all.sh`: 21 suites; on a fresh clone 20 run and 1 is skipped with a message |
| World tracking as the measurement; spatial audio | The start board, the aim board and the foul board come from the camera's position and heading (LEAF `s1`, `s2`, `s4`, `c2`, `c3`); the tick plays from the bowler's feet and the chime from whatever the off-view arrow first points to, the standing pin or the named mark (LEAF `c2`, `c7`). On a device: unmeasured |
| CLAD and the MCP at work | `BUILD_LOG.md`: scene objects, packages, compiles, LEAF dispatches and captures all went through the MCP; two sounds made with CLAD's SFX engine. `Packages/AiPreviewAgentInspect.lspkg` is CLAD's own inspection package, still in the project; it is preview tooling and is to be removed before the final freeze |

## Innovation: does it differ from existing concepts?

| What | Proof |
|---|---|
| The difference in one sentence | Why It Missed never draws the line before you roll. You choose your board and arrow blind, and only afterwards does it show which part was off (start, aim or walk) on the boards you stood on, and what to do on the next ball |
| What we found that is close | Our own review on 26 Nov 2026 (an AI review panel, six web searches) found no glasses that tell a bowler why a spare missed. It did find: Google Glass used for bowling coaching (ITRC, about 2014), spare practice in VR (ForeVR Bowl), phone apps that coach spares (Bowling Coach: Shot Tracker; LuckyStrike's AI Spare Coach), and lane-tracking systems (Specto). Both Devpost galleries returned 403 to the search, so other entries were not checked: "not found" is not "none" |
| Whether the glasses are needed | Argued, not shown: the start board, the facing and the walk come from the glasses' own position while both hands hold the ball. A tripod phone or lane tracking could get the feet and the ball another way. No device run backs either side |

## Presentation: problem, who, why, end to end

| What | Proof |
|---|---|
| The problem and who it is for | `JUDGES.md`, first paragraph; `README.md`. A named bowler: needs a person |
| End to end, shown | Stills (`visual/d11/` for the current build in its stand-in centre; `visual/d10/` and `visual/d9/` before it). A video and a person-driven take: need a person |
| Why now | Not written. The first draft's "no consumer coach on the lane" was false (see Innovation) and was cut |
| Limits said plainly | `CLAIMS.md`; the on-screen labels above |

## Disclosures

- **Work before the brief.** `spare-reference/` (Python: geometry, the stand table, the cause rule, 776 cases) was written on 11 Nov 2026 and committed unchanged on 17 Nov, right after the brief. Its only edit since is the opening comment of `cases.py` (26 Nov 2026; `spare-reference/README.md` gives the hashes).
- **LEAF.** `Packages/Leaf.lspkg` is LEAF 2.0.2, copied from our own Round 1 project (`BUILD_LOG.md` row 4), because the Asset Library's LEAF 4.0.0 was built for a newer Lens Studio. It is a test package; no Round 1 Lens code is in this project.
- **Reviews.** The "judges" mentioned in `spare-reference/RESEARCH.md` and the review that prompted session 9 were AI review panels run by the author, not the hackathon's judges and not people.
- **Sounds.** `Assets/GeneratedSFX/lock_tick.wav` and `reveal_chime.wav` were generated by CLAD's algorithmic SFX engine (`tests/gen_tick.cjs`, `tests/gen_chime.cjs`; no samples). We have not linked a licence text for that engine here: needs a person to confirm before publishing.
- **Coaching numbers.** Our straight-ball geometry, not yet coach-checked (`CLAIMS.md`, "Not claimed").
- **AI tools.** The Lens was built with CLAD in Lens Studio, as the hackathon asks. There is no AI inside the Lens.

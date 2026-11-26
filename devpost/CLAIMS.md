# CLAIMS: what is proven, what isn't

State on 26 Nov 2026, after build session 11. Every line is one of three kinds: tested (a command or a LEAF scenario, raw output in this repo), seen working but not measured, or not claimed. Nothing here has been checked by a bowler, a coach or any second person; where a line needs one, it says "needs a person".

Two facts frame everything below:

- **It runs in Lens Studio's preview only.** No SPECS device was used. The lane, the roll and the pin fall are a stand-in worked out by geometry.
- **Every run on record is scripted.** A LEAF test set the head pose and planted the shot. No person has walked a shot with the keyboard and mouse. The Lens says so on screen ("scripted walk (test)") and on the round card ("Demo round: shots planted by script").

## Tested (reproducible; raw output committed)

| Claim | How to reproduce | Result |
|---|---|---|
| The rule recovers the planted cause in all 769 model cases, on the Lens's own TypeScript. This is a consistency check inside the rule's own model (the cases and the rule share the plan, the lever arithmetic, the 1-board band, the 75 % threshold and the geometry), not a result about bowlers | `node tests/run_cases.mjs` → `devpost/CASES_RUN.txt` | 769/769, 26 Nov 2026 |
| It names no cause in the 129 negative controls (textbook shot, start cancelled by drift, own valid line, sub-band noise, declared walk) | same run, "Negative controls" | 0 blamed |
| The TypeScript port equals the Python reference on every case and leave | same run, "Parity" | 776/776 cases, 44/44 leaves, largest difference 0 |
| Six deliberately broken rules are each caught, by node and inside the Lens | `node tests/run_mutants.mjs`; `devpost/MUTATION_RUN_2026-11-25.txt` | 6/6 on both sides (25 Nov; node re-run 26 Nov) |
| The same rule gives the same labels when it runs inside the Lens | LEAF `p1-case-set` | PASSED, 26 Nov: 769/769 model cases, 0 fails; the 7 cases that need a bowler get the label the case set recorded |
| Nothing of the system is drawn before the roll (criterion 1) | LEAF `c1-leave-and-board`; every frame of c1 to c8 is audited against an allow-list | PASSED, 26 Nov: 46 frames audited, 0 allow-list failures |
| Standing still 1 s locks start and aim; moving earlier locks nothing (criterion 2) | LEAF `c2-dwell-lock` | PASSED, 26 Nov: 778 frames audited, 0 failures |
| The ball rolls from the foul board minus the offset through the locked aim; the pins left standing match the reference geometry (criterion 3) | LEAF `c3-release-and-roll` | PASSED, 26 Nov: 8 cases and a walk-through, 3,201 frames audited, 0 failures |
| After a miss the marks sit on the measured boards, the sentence equals the reference's, and a next-ball line follows it; after a make only "Made." (criterion 4) | LEAF `c4-reveal` | PASSED, 26 Nov: 9 cases, 4,091 frames audited, 0 failures before the reveal |
| The round card counts makes and causes, round 1 beside round 2, on the same six leaves; a scripted round carries its caption (criterion 5) | LEAF `c5-round-card`, `c5b-round-two` | PASSED, 26 Nov: 2,442 and 4,276 frames audited, 0 failures |
| Following the next-ball line makes the spare, in the model: on all 538 misses of the case set and on 20 planted declared-walk misses | `node tests/next_ball.test.mjs` | 4,272 checks, 0 failed |
| Setup's settings (hand, where the ball lands, the usual walk) reach the roll and the diagnosis | LEAF `c6-setup` | PASSED, 26 Nov: 699 frames audited, 0 failures |
| The corner tag says "scripted walk (test)" while a script moves the head and "your walk is the keyboard" only with the preview's own tracking on | LEAF `c1-leave-and-board` | same run as criterion 1 |
| The off-view arrow and its one chime come up only for a miss, and only while the mark the sentence names is outside the view. The arrow points to the standing pin (where the two lines end) when that is outside the view too, otherwise to the named mark: the lane's dots for a start or a walk, the dot at the arrows for an aim. The chime plays from whatever the arrow first points to | LEAF `c7-off-view`; `node tests/off_view.test.mjs` | PASSED, 26 Nov (session 11): 1,458 frames audited, 0 failures; node 1,997 checks, 0 failed |
| After a miss, two lines on the lane run from the foul line to the back of the pin deck (or to the lane's edge): the ball's path, amber, and the plan's path, green, each the model's own straight line (`Path(foul board − offset, aim)` and `Path(stand − offset, target)`), one board wide. No new physics: the ball's line is the line the roll and the rule already use | LEAF `c8-ghost-line`; `node tests/reveal_layout.test.mjs` (all 538 misses of the case set) | PASSED, 26 Nov: 5 misses and a make, 2,645 frames audited, 0 failures; node 135,026 checks, 0 failed |
| At a 20° look from the foul line the standing pin, the arrows' marks, the marks at the feet and both lines' far ends are inside one frame; every mark, word, the sentence, the rack and the buttons are inside the frame at 20° and at 28° | LEAF `c8-ghost-line` (five cases, from the camera's own projection); node, same file (538 misses × three eye spots of the release zone × 20°, 24°, 28°, own projection) | same runs |
| Every visual sits at its place in one draw-order table; sizes measured as drawn | LEAF `v1-visual-audit` | PASSED, 26 Nov: 126 visuals read in the reveal state (the six line pieces and the centre's twenty parts among them), 0 at a wrong order, 0 not in the table |
| The lane stands in a stand-in bowling centre made in the project: a neighbour lane each side with its pins, division caps, a ball return, a masking unit over the pins, carpet and a settee. Twenty flat-coloured parts, 3,143 vertices, no imported model, texture, lettering or brand mark. Nothing of it is nearer the lane's centre line than 62.09 cm below 60 cm (the lane's edge is at 52.71), the masking unit's bottom edge is above every sight line from the approach to a pin's top, and the lane's own meshes and lengths are byte for byte those of the build before it. Every frame's allow-list names all twenty parts | `node tests/centre_meshes.test.mjs`; LEAF `v1-visual-audit` (read from the drawn meshes); the allow-list of c1 to c8 | node 126 checks, 0 failed; v1 PASSED, 26 Nov |
| The centre does not cost frame time in the preview | LEAF `s13-centre-frame-time`: in one run the centre is switched off and on in turn, six blocks of 120 frames each way, in two views | PASSED, 26 Nov: 0.14 ms a frame at the stand and 0.06 ms looking at the whole centre, on frames of about 22 ms. One machine, the preview only; it says nothing about a device |
| A fresh clone passes the node gate | `git clone`, `bash tests/all.sh` | exit 0, 21 suites run, 1 skipped with a message (the type check needs Lens Studio's generated `Support/` folder), 26 Nov (session 9, with 20 suites; session 11 added one suite and did not repeat the clone) |

Each new check was seen to fail once before it was trusted: by running it on the old code, or by breaking the Lens on purpose and restoring it. The raw FAILED blocks are in the LEAF run files; `devpost/BUILD_LOG.md` lists them per session.

## Seen working, not measured (logic shown in the preview; feel unproven)

- **A person's walk.** Not done at all: needs a person. The preview's keyboard and mouse should drive the same position the tests set, but nobody has tried, so "works end to end for a person" is not claimed.
- **Head tracking on SPECS.** Whether real head position is good to well under 1 board is unmeasured. Corner pins allow only about ±1 to 1.5 boards at the foul line, and the case set's own C772 shows the rule blaming drift wrongly when the head-to-foot estimate is 1 board off.
- **Aim from head direction.** From the stand, where the aim locks, one board at the arrows is about 0.17° of head turn (0.34° from the foul line). Real head steadiness on SPECS is unknown.
- **Reading it on glasses.** Sizes are measured in the preview (letters 0.6° to 1.5° tall). Whether they read through SPECS' display at a real foul line is unknown.
- **The two sounds** (lock tick, off-view chime): played, counted by the tests, heard by nobody. Needs a person.
- **A real lane.** Anchoring a real lane with two pinches and reporting Made / Missed by hand are described in the brief, not built.
- **The two lines are the model's, not the ball's.** They are the ball's CENTRE line in a straight-ball model fed the measured foul board, the declared offset and the locked aim. A real ball hooks, and nothing here tracks a real ball. A ball is 8 boards wide and the line is 1: on 3-6, 2-4, 6-10 and 4-7 the plan's line passes 5.2 to 9.6 cm from the pins' centres, grazing a pin or just beside it on screen, though the model's ball touches both.
- **Learning.** The round cards in the stills show planted shots (3 of 6, then 5 of 6). That is what the card looks like, not evidence that anyone improved. No one has played two rounds.

## Not claimed

- That the Lens is correct on a real lane. "769/769" is the rule against its own model; in the preview the pins fall by the same geometry the rule uses.
- That the stand boards are a coaching standard. The stand table (10 → 31, 6 → 29.5, 3/9 → 28, 1/5 → 26, 7 → 14.5, 4 → 16, 2/8 → 17.5), the step of about 2 boards per pin, the default of 6 boards between slide foot and ball, and "walk straight on every spare" are **our straight-ball geometry, not yet coach-checked**. One published USBC source (Michelle Mullen, bowl.com, 2019) gives a 10-pin stance near board 35 with 3-board steps, and a walk slightly toward the target on left-side spares; a bowler taught that way would be told "drift". Setup says the numbers are unchecked. A coach check needs a person.
- Ball tracking, release, hook, speed, oil, pin-to-pin deflection, fouls. The Lens does not sense them. Its no-clear-cause sentence says only that it does not measure the release.
- Splits and thin multi-pin leaves (not offered). The two rounds use six of the sixteen offered leaves.
- "Measure my walk (3 shots)" from the brief: cut. The walk is declared by hand.
- A real bowling centre, or a likeness of one. The centre round the lane is a stand-in of plain boxes in round figures of ours (only the neighbour lanes repeat this lane's real width and length); the corner tag and Setup call it "stand-in lane and centre". Past the outer lanes and above the masking unit the preview's empty grid room still shows. The preview draws the Lens the way the additive display does, so the centre's dark parts are see-through there.
- Any AI inside the Lens: geometry decides.
- Being first. We say only: we found no glasses that tell a bowler why a spare missed (our own review, 26 Nov 2026, six web searches). The same review found neighbours: Google Glass used for bowling coaching (ITRC, about 2014), spare practice in VR (ForeVR Bowl), phone apps that coach spares (Bowling Coach: Shot Tracker; LuckyStrike's AI Spare Coach) and lane-tracking systems (Specto). The Devpost galleries could not be read, so other entries were not checked.

## Needs a person (nothing below can be done by the build)

1. Walk one full take with the keyboard and mouse (Setup, six leaves, the card) and keep the log.
2. One USBC-certified coach checks the stand table, the 2-board step, the offset of 6 and the walk-straight rule.
3. A named bowler with something at stake, real and consenting, for the page and the video.
4. One to three first-time testers, with consent.
5. Listen to the tick and the 2-second chime.
6. The video, the Devpost page, the Discord post, and the decision to make the repo public.

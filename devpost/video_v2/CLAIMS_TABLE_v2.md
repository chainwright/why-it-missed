# Film v2 claims table (3 Dec 2026)

Every spoken line and every on-screen claim of `WhyItMissed_v2_final.mp4`, with the line of `devpost/CLAIMS.md` (or the run file) that backs it. Times are film seconds of the final cut (53.5 s version, 3 Dec 13:1x). "Run today" = output kept in `devpost/video_v2/terminal/` or `take/`.

## Spoken (Roma's voice; words checked by whisper, `out/whisper_final_v2.json`)

| t | Words | Backed by | Verdict |
|---|---|---|---|
| 2.6 | "Hi, I'm Roman." | Owner on camera (QNX O1 clip reused) | intro, no claim |
| 4.4 | "You missed the spare. But why?" | — | framing, no claim |
| 8.5 | "This Lens names the one that missed." | CLAIMS.md:22 (c4: after a miss the sentence names the cause), :14 (769/769 in its own model) | supported, inside the model; the film says "Lens Studio preview" on every preview shot (CLAIMS.md:7) |
| 11.2 | "Pick your board." | BUILD_LOG.md row 5 (c1: board-under-you readout = own formula); take log: readout 30 → 31 (`take/events.json`) | supported |
| 13.0 | "Face your arrow." | CLAIMS.md:20 (aim locks from the heading) | supported |
| 14.7 | "Hold still. It locks." | CLAIMS.md:20 (standing still 1 s locks start and aim) | supported |
| 17.3 | "Bowl." | CLAIMS.md:21 (release and roll), :8 (every run is scripted) | supported; the walk is a script (caption) |
| 19.9 | "Amber is your ball. Green is the plan." | CLAIMS.md:28 (amber = ball's path, green = plan's path) and :45 ("the two lines are the model's, not the ball's"); BUILD_LOG.md:55 asks the video to say "straight-ball model" where the lines are on screen | wording is the approved script's; see the on-screen label row "straight-ball model" below |
| 23.5 | "One sentence. One fix." | CLAIMS.md:22 (sentence + next-ball line), :24 | supported |
| 26.4 | "Leave after leave." (replaced "Every leave. Every cause." on 3 Dec 13:1x: that line was overstated, CLAIMS.md:53, six of sixteen offered leaves are dealt) | the take: four leaves follow one another (12a–d) | no claim; describes what is on screen |
| 28.3 | "Look away, and an arrow brings you back." (added after the judge pass, coordinator's OK) | CLAIMS.md:27 (off-view arrow points back to the named mark or the standing pin; one chime) | supported (scripted look-away in the take, arrow and chime logged) |
| 31.8 | "One card. Makes and causes." | CLAIMS.md:23 (c5 round card) | supported |
| 35.2 | "In its own model, every planted miss gets the right cause: 769 of 769." | CLAIMS.md:14 and :50 (consistency check inside the rule's own model, not a real lane); run today: `terminal/all_sh_shot14.txt` (run_cases 769/769) | supported, scoped in the words and on screen |
| 42.5 | "No AI inside. Geometry decides." | CLAIMS.md:56 | supported |
| 46.0 | "Next ball, fix one thing." | CLAIMS.md:24 (following the next-ball line makes the spare, in the model) | supported (model) |
| 48.8 | "Why It Missed. Try it in Lens Studio. Link below." | CLAIMS.md:7 (runs in the preview only); repo link is a placeholder until the repo is public | supported once the link exists |

## On screen

| Shot | Text / element | Backed by | Verdict |
|---|---|---|---|
| every preview shot | caption "Lens Studio preview · scripted walk" | CLAIMS.md:7, :8 | supported |
| 3 | chip "For bowlers practising spares" | the brief's audience (design-brief.md); a target, not a result | no evidence claim |
| 5 (first 1.2 s) | real screenshot of the Lens Studio window (12:11, menu bar and dock cropped, an OS notification blurred) pushing into Preview 1, chip "Lens Studio · Preview panel" | `work/ls_window/lens_studio_window_1211.png` (screen capture of this session; its preview tag then read "your walk is the keyboard" because tracking was back on after the run) | supported |
| 6 | chip "the walk in this film is a test script, not a person" | CLAIMS.md:8 | supported |
| 10a/10b | chip "lines: the straight-ball model, not ball tracking" | CLAIMS.md:45; BUILD_LOG.md:55 | supported |
| 14a | chip "built with CLAD + the Lens Studio MCP" | BUILD_LOG.md:3 (every session through the Lens Studio MCP with the CLAD plugin) | supported |
| every preview shot | caption "white hand = the test script's simulated pinch" (the white glove is LEAF's simulated hand) | BUILD_LOG.md:62 (presses come from LEAF's simulated hand `LeafHandInteractor`, no person's hand) | supported |
| preview shots where the frame bottom is kept | the Lens's own corner tag "… scripted walk (test)" | CLAIMS.md:26; LEAF s14 check "the corner tag says scripted walk (test)" passed (`take/LEAF_RUN_film_2026-12-03.txt`) | supported (cropped out where a shot is framed on the upper lane; our burned caption stays on every preview shot) |
| 1 | "MISSED." | take: leave 4, C075, the 4 pin stays (`take/events.json`) | supported |
| 2 | lower third "Roman Pryvrotskyi · built Why It Missed" | the owner's project | not a CLAIMS item |
| 4 | "START? AIM? WALK?" over three real misses | take frames of C272 START, C159 AIM, C219 DRIFT | framing |
| 6 | chip "BOARD 31" | take log: readout 31 at 17.1 s of the take | supported |
| 8 | chips "HOLD STILL · 1 s" → "LOCKED" + the Lens's lock_tick.wav at the lock frame | CLAIMS.md:20; tick laid at the logged lock (take 19.63 s); CLAIMS.md:43 (sounds played by the Lens, now heard in the film) | supported |
| 9 | chip "2×" | edit: that piece is exactly 2.0× (render_v2.py shot_ramp) | true of the edit |
| 10a/10b | amber and green lines with a glow (edit) | CLAIMS.md:28, :45 | glow is an edit effect on the Lens's own lines |
| 12a–d | corner "START · AIM · WALK" / "MADE" lit per leave | the Lens's labels in the take log: C159 AIM, C121 MADE, C075 DRIFT (= walk), C272 START | supported |
| 12c | off-view arrow + the Lens's reveal_chime.wav | CLAIMS.md:27; chime laid at the logged chime (take 68.93 s) | supported |
| 13 | round card "Demo round: shots planted by script", Made 1 of 6, Start 1, Aim 1, Walk 3 | CLAIMS.md:23; s14 log card column | supported |
| 14a | `bash tests/all.sh` output, "ALL GREEN · exit 0" | run today 12:14 (`terminal/all_sh_shot14.txt`); CLAIMS.md:33 | supported (this machine; the fresh-clone run is CLAIMS.md:33's) |
| 14b | `node tests/run_mutants.mjs` output, "planted broken rules: 6 of 6 caught" | run today (`terminal/run_mutants_shot14.txt`); CLAIMS.md:17 | supported |
| 14c | "769 / 769 planted-cause cases, each with the right cause", "a check of the rule against its own model, not a real lane", "run_cases · parity 776/776 · controls blamed 0" | CLAIMS.md:14–16, :50 | supported, scoped |
| 14d/e | "NO AI INSIDE." "GEOMETRY DECIDES." | CLAIMS.md:56 | supported |
| 16 | "For Spectacles · Lens Studio preview", "Try it in Lens Studio", "Repo link below", music credit | CLAIMS.md:7; MUSIC_LICENSE.md | supported |

## Not claimed (kept out on purpose)
A person's walk, a device, a real lane, ball tracking, coach-checked numbers (CLAIMS.md:39–46, 48–57).

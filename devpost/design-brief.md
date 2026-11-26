---
status: approved
---

# Design brief: Why It Missed

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
The 10-pin is standing, sixty feet away, and nothing is drawn. I walk to the board I think is right, face the arrow I mean to hit, stand still until a soft tick, and walk my approach to the foul line with my eyes down the lane. The ball rolls and the 10 stays up. Looking down the lane about 28° below level, I see the lane answer in one look: my start board and aim dot glow green, a thin amber bracket on the boards runs from the board I started on to the board I ended on, and one line reads "Your walk drifted 3 boards right." It was my feet, not my eyes.

The answer is hidden on purpose. I commit first, and the Lens tells me which of three things failed (where I started, where I aimed, or how my walk drifted), so the skill is still mine when the glasses come off.

## Why it belongs on glasses
- Uses: shares your view, draws in the world, leaves your body free.
- Why it's better than the phone or laptop version: both hands hold a 6 to 16 lb ball and my eyes stay down the lane, so there's nothing to hold or prop on a tripod. My start board, facing and walk come from the glasses' own position, not from a camera on the ball. The answer is drawn on the lane's own boards, where it happened, at real size. A phone can show a chart before the shot or a video after it. It can't stay quiet while I choose, know which board my feet were on at the start and at the foul line, and then draw my own mistake on the lane. A spare chart, or the LED spare-line bar some centres have, gives the answer first. This gives it only after I commit.

## Product or overlay
- Type: overlay. It responds to a real lane and my real body on it.
- What the real version would sense: my position and head direction (world tracking), and the lane itself, anchored by two pinches (the foul-line dots and the head pin). After the roll, one pinch on Made / Missed, because without a camera the glasses can't see pins. No ball tracking, no camera on the pins, no recognition of people. This real-lane version is described, not built.
- Stand-ins for the preview:
  1. **The lane:** a real-size virtual lane. 41.5 in (105.4 cm) wide, 39 boards, a 15 ft approach with its dots, the foul line, the lane dots, seven arrows at 15 ft past the foul line, the head pin 60 ft from the foul line, ten pins on the deck. Mid-tone wood with faint board lines. Labelled once: "Stand-in lane. On a real lane, two pinches anchor the real boards." *[Changed after approval: change 5 below.]*
  2. **The roll and the result:** the Lens works it out. The ball rolls straight from the board I reach at the foul line (minus my ball offset) through the arrow I locked. Pins fall or stay by straight-line geometry, direct contact only, using the same geometry as the learner's Python reference model (`devpost/spare-reference/`). No throw gesture is claimed.
  3. **My walk:** WASD to walk and the mouse to look. This is the same position the glasses would measure, but in the preview the drift is whatever the person at the keyboard pressed. A corner tag says so: "Lens Studio preview · stand-in lane · your walk is the keyboard". *[Not yet done by a person: as of 26 Nov 2026 every run on record is scripted. The tag now has two wordings: change 1 below.]*
  4. **Head-to-foot offset:** in the preview the camera stands over the slide foot (offset 0). On a device, Setup would measure it once.
- Scale: the lane stays at real size (about 23 m). The approach I walk is 4.6 m, and everything I read is within 4.6 m of me. Past the arrows the lane is scenery and can be hidden or faded visually if the simulated room clips it. Nothing in the model gets shortened.

## Where things live
- Where the user is looking during the main task: down the lane, about 28° below level, from the approach and then from the foul line.
- **Board under me** (only while choosing a start): a small number on the approach just ahead of my feet, e.g. "31", counted from my own side (right gutter for a right-hander, left gutter for a left-hander), the way bowlers count from the approach dots. It shows where I am, never where I should be. Text height about 6 cm (default).
- **Leave rack:** a small ten-dot pin diagram with the standing pins lit and the leave's name ("10 pin"), about 1.2 m ahead and 25° below eye level, low and out of the lane line. Real pins at 60 ft are only about 1.2° tall, so this is how I read the leave. About 20 cm wide (default).
- **The reveal**, all on the lane's own boards (a board drawn at the dots row is the board I stood on):
  - **Start:** two short strips on the lane's dots row (about 2.1 m past the foul line): the board I started on, and a hollow tick on the board the system starts this leave on.
  - **Walk:** a thin bracket on the dots row from my start board to my foul-line board. Its width is my drift.
  - **Aim:** a dot on the arrows (4.57 m) at the board I locked, and a hollow ring at the system's arrow board.
  - Green = within 1 board of the plan, amber = off by 1 board or more. The part the rule names glows. Colour never works alone: shape (tick / bracket / dot) and the sentence carry it too.
- **The one sentence:** on a small stalk about 1.2 m ahead, 1 m high, in the same look as the marks. Light text, about 4 cm cap height (default).
- **Buttons "Again" and "Next leave":** beside the sentence, 11 × 10 cm each, 3 cm gap.
- **Round card:** after six leaves, in the sentence's place.
- **Setup panel** (before round 1): about 1.2 m ahead, a little below eye level (default).
- Check done in the interview: with eyes about 1.6 m up and looking 28° down, a 37° × 32° view covers the lane surface from about 1.5 m to well past 9 m ahead, and about 1.2 m across at the dots row. The dots-row marks, the arrow dot and the sentence all fall in one look.

## Hands and input
- **Choose a leave:** pinch "Next leave". The Lens deals the next one from a fixed round of six (a different six in round 2), only leaves the reference model covers. *[Changed after approval: round 2 deals the same six, change 2 below.]*
- **Commit start and aim:** walk to the board I choose, face the arrow I choose, and stand still for one second. A tick says it's locked. No pinch, because my hands are on the ball. It's head position and heading held still, which the keyboard and mouse can do in the preview.
- **Release:** stopping within 40 cm of the foul line for half a second counts as the release, and the ball rolls.
- **After the answer:** "Again" re-throws the same leave and "Next leave" moves on. Two buttons at most. Between shots my hands are free (the ball is on the return).
- **Setup, before round 1:** pinch − / + for ball offset (boards right of my slide foot, default 6) and for my walk (N boards left or right of my start, default 0), a hand R / L toggle, and "measure my walk (3 shots)", which measures my habit so drift becomes the change from it. *[Not built: "measure my walk (3 shots)" was cut on 25 Nov 2026; the walk is declared by hand. Change 3 below.]* Setup shows the one-line system: "Hold the target, move your feet about 2 boards per pin." Plus: "This Lens holds the target and moves your feet. If you move your target, it will call that aim."
- **Real lane only (described, not built):** one pinch Made / Missed after the roll.
- Targets are big and highlight when aimed at.
- Voice is a stretch, not a done criterion: "ten pin", "next", "again" would press the same buttons. The pinch always works.

## When things show
- **Leave rack and board number:** show while I'm choosing (before the tick). Nothing else: no system board, no arrow highlight, no line.
- **Board number:** hides at the tick.
- **During the approach:** nothing drawn.
- **The roll:** the ball rolls about 2.5 s and pins fall or stay.
- **The reveal (miss):** half a second after the ball reaches the pins, the three marks bloom 0.3 s each (start, then walk, then aim). Then the named one glows and the sentence appears. Marks stay until I pinch Next leave or Again, and they clear with that pinch.
- **Made:** only "Made." and a small green check on the rack. No marks. A made spare is never picked apart.
- **Round card:** after leave 6, in the sentence's place: "Spares 3 of 6 · Drift: 2 of your 3 misses". After round 2: "Spares 3 -> 5 · drift misses 2 -> 0" (whatever was measured). *[These numbers are an example of the card's form, not a result. No person has played two rounds. A scripted round says so on its card: change 2 below.]*
- **Sentences** (exactly one shows):
  - "Your walk drifted 3 boards right."
  - "You aimed 2 boards left of the target."
  - "You started 2 boards left of the mark."
  - "Two things: your walk drifted 2 boards left, and you started 2 boards left of the mark."
  - "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes." *[Reworded in the Lens, and a "Next ball" line added under every miss sentence: change 4 below.]*
  - "Made."
  (Numbers and directions come from the measurement.)
- If something needs attention out of view: if I'm looking away from the lane at the reveal, a small arrow at the edge of the view and one soft chime point back to the dots row, then quiet. *[Changed after approval: the arrow points to the standing pin or to the mark the sentence names, change 8 below.]*

## The rule the Lens checks
Ported unchanged from the learner's Python reference (`devpost/spare-reference/`, written 11 Nov 2026 as design research, committed to this repo).
- **System** (straight ball, straight walk; right-hander's boards counted from the right gutter; a left-hander uses the same numbers from the left gutter, with the leave mirrored): right-side and centre leaves target board 20 (the centre arrow); left-side leaves target board 15. Stand (slide-foot board): 10 -> 31, 6 -> 29.5, 3/9 -> 28, 1/5 -> 26, 7 -> 14.5, 4 -> 16, 2/8 -> 17.5, and six doubles from the reference's checker table (2-8, 3-9, 3-6, 2-4, 6-10, 4-7). The ball goes down `offset` boards right of the slide foot (default 6, set in Setup).
- **Measured:** start = board under the slide foot when the aim locks; aim = board where the locked head direction crosses the arrows (15 ft); foul = board under the slide foot at the foul line; drift = foul − start (minus a declared walk).
- **Diagnosis:** made -> MADE, never blamed. Otherwise each part's error becomes its effect at the key pin (start and drift about −3×, aim about +4×). A part can be named only if its error is at least 1 board and it pushed the ball the way it missed. None -> UNSURE. One clearly largest -> that part. A second within 75 % of the first -> MIXED (both named).
- **Offered leaves:** the 10 singles and those 6 doubles, both hands (the 16 the case set covers). No thin multi-pin leaves or splits.
- **Port check:** the TypeScript port must give the same label as the reference on every case in the reference's `cases.json` (769 model cases), with the run's output committed.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. When the Lens opens on a leave, the leave rack shows the standing pins and the board under me updates while I move. No system board, target, line or hint is drawn anywhere on the lane.
2. Standing still for 1 s locks my start board and aim board (read from the Lens's state: start from my position, aim from my heading at the arrows), plays the tick, and hides the board number. Moving before 1 s locks nothing.
3. Stopping at the foul line rolls the ball from my foul-line board minus the offset, through my locked aim board. The pins left standing match the reference geometry for that line.
4. After a miss, the three marks sit on the boards the Lens measured (start, foul line, aim) next to the system's boards, and the named part and the sentence equal the reference rule's label and words for those three numbers. After a make, only "Made." shows.
5. After 6 leaves the round card shows spares made and the cause counts. After round 2 it shows both rounds side by side.

## Out of scope
- Tracking the real ball, release, hook, speed, oil, pin-to-pin deflection.
- Seeing the real pins.
- Strike shots, scoring a game, splits and thin multi-pin leaves.
- Eye tracking (aim is head direction).
- Remembering rounds between sessions.
- AI inside the Lens (geometry decides, exactly).
- Other people: no recording, identifying or following anyone on the next lane.

## Risks and open questions
- **The walk is the keyboard in the preview.** The preview proves the checker and the reveal, not a learner's walk. The video says so.
- **Precision (feel unproven):** on the 10-pin the ball must go down within −1.6 / +1.1 boards of the plan, and the aim within about ±1 board at the arrows. One board at 15 ft is about 0.34° of head turn. *[That is from the foul line. From the stand, where the aim actually locks, one board is about 0.17° (measured 17 Nov 2026, BUILD_LOG "Day-1 unknowns" row 2): twice as fine.]* Whether SPECS head direction is that steady is unknown; the aim may need a coarser band on a device.
- **Head-to-foot estimate:** if it's off by 1 board or more, the Lens can blame drift wrongly (a known blind spot in the case set). Device accuracy must be measured before any real-lane claim.
- **Stand boards and default offset 6** are the learner's geometry, not a coach's. One certified coach should check them before the video.
- **Arrow distance varies** (sources say 12 to 16 ft; this uses 15). On a real lane, Setup would anchor the real arrows.
- **Coaches differ on the walk** (straight on same-side spares, slightly toward the target on opposite-side spares, or a fixed drift away). Setup lets me declare my walk or measure it in 3 shots; drift is measured against that. *[Only the declared walk is built: change 3 below.]*
- **Dwell lock:** if standing still for 1 s can't be driven reliably in the preview or by LEAF, the preview-only fallback is "still for 1 s or pinch Lock", labelled as a stand-in. Dwell stays the device design.
- **The 23 m lane** in the simulated room may clip; the far lane is scenery and can fade.
- **Marks at 2.1 m and 4.57 m** are beyond the usual 0.6 to 1.6 m comfort band; the learner keeps them on the boards on purpose. Day 1 checks whether one look holds them; fallback: draw them nearer, at about 3 m, never on the toes.
- **Reference must be in the repo before the build:** `devpost/spare-reference/` (with `cases.json`) has to be committed before CLAD starts, or done criteria 3 and 4 can't be checked against it.
- **Non-bowling viewers** need "board", "arrow" and "spare" explained in the first 20 seconds of the video.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources

## Changes since approval (26 Nov 2026)
The brief above is the text approved on 17 Nov 2026. These things changed in the build afterwards; each place above carries a bracketed pointer. Reasons and tests are in `devpost/BUILD_LOG.md`, rows 8 to 11.

1. **The corner tag has two wordings.** "… · scripted walk (test)" while a script sets the head pose (every LEAF run, the demo autopilot); "… · your walk is the keyboard" only while a person moves the head with the preview's keyboard and mouse. The first build showed the keyboard line on frames a test script had driven.
2. **Round 2 deals the same six leaves as round 1** (10, 7, 6, 4, 3-9, 2-8), so the card compares a leave with itself. When any shot on the card was planted or walked by a script, the card says "Demo round: shots planted by script".
3. **"Measure my walk (3 shots)" was cut.** Setup has three sentences: "Right-handed", "Ball lands 6 boards right of my slide foot", "I usually walk straight" (or "I usually drift 2 boards left"). The words "Ball offset" and "My walk" are gone from the panel.
4. **Every miss sentence is followed by the next move**, for example "Next ball: start on 31 and walk straight." The plan's marks carry their board ("plan 31", "plan 20") and every mark is named ("you", "plan", "walk"). The no-clear-cause sentence now reads "No clear cause in your start, aim or walk. This Lens does not measure the release." (the first wording claimed the release and the eyes, which the Lens does not measure).
5. **The stand-in line moved from under the leave rack to the Setup panel** (still shown once, before round 1), worded "Stand-in lane. On a real lane, two pinches would pin it to the real boards." Under the rack, while choosing, the Lens now says "Pick your board and arrow. Hold still to lock."
6. **The stand boards, the 2-boards-per-pin step and the default of 6 boards are this project's straight-ball geometry. No certified coach has checked them yet.** Setup says so ("Board numbers are our geometry, not yet coach-checked."). One published USBC source (Mullen, bowl.com, 2019) gives a different 10-pin stance; see `spare-reference/RESEARCH.md`.
7. **After a miss the lane also draws two lines** (26 Nov 2026, session 10; `BUILD_LOG.md` row 10): the ball's path in amber and the plan's path in green, from the foul line to the back of the pin deck, each the straight line of the model the rule already uses. They come after the roll, with the marks; nothing is drawn before it, and a make draws none. The marks at the feet moved to one tight group at the lane's dots (the walk bracket just short of them, the start strip and the plan's tick just past them) and every word now stands beside its mark, so the whole reveal sits inside the view at a 20° look, which also holds the pins, as well as at the 28° look this brief measured. The "one look" of this brief (the dots row, the arrows and the sentence) now includes the standing pin.
8. **The off-view arrow points to what matters most among the things outside the view** (26 Nov 2026, session 11; `BUILD_LOG.md` row 11). It is up while the mark the sentence names is outside the view: the lane's dots for a start or a walk, the dot at the arrows for an aim. If the standing pin, where the two lines end, is outside the view as well, the whole reveal is off-view and the arrow points to the pin; turning to it brings the lines into view and they lead back down the lane. Otherwise it points to the named mark. With the named mark in view there is no arrow. The one chime plays from whatever the arrow first points to.
9. **The stand-in lane stands in a stand-in centre** (session 11): a neighbour lane each side, a ball return, a masking unit above the pins, carpet and a settee, as plain flat-coloured boxes made in the project. The lane's own geometry is unchanged. The corner tag reads "Lens Studio preview · stand-in lane and centre · ..." and Setup's third note "Stand-in lane and centre. On a real lane, two pinches would pin it to the boards."

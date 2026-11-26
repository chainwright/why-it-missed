# plan-lens interview: the answers we went in with, and gave

> **Status note, 26 Nov 2026.** These are the answers as they were given to `plan-lens` on 17 Nov 2026, kept as given. Four things in them are not true of the built Lens: (1) "measure my walk (3 shots)" was cut (the walk is declared by hand); (2) no person has walked a shot with the keyboard yet, every run on record is scripted, and the corner tag now says "scripted walk (test)" on such frames; (3) "one board at 15 ft is about 0.34°" is from the foul line: from the stand, where the aim locks, it is about 0.17°; (4) round 2 deals the same six leaves as round 1. The current state is in `design-brief.md` ("Changes since approval") and `CLAIMS.md`.

Prepared on 11 Nov 2026 from a pre-interview draft of the brief, so the approved brief can be compared with what we came with. Given one per turn in the `plan-lens` interview on 17 Nov 2026 (session 1 in `BUILD_LOG.md`). The headings are the skill's questions; the text under each is what was answered, word for word. The brief the skill wrote from them is `design-brief.md`.

What the skill added or decided itself (all marked `(default)` or listed by it): board-number text ~6 cm, leave rack ~20 cm wide, sentence text ~4 cm cap height, Setup panel ~1.2 m ahead; its own one-look check (eyes 1.6 m up, 28° down, 37° × 32° view: the lane surface from ~1.5 m to past 9 m, ~1.2 m across at the dots row); and one new risk: the reference has to be in the repo before the build.

## 1. What would you like to make for glasses?

I bowl in a league and I keep leaving spares. I want a Lens that works as a spare coach on the lane, but one that doesn't tell me the answer first. A few pins are standing. I pick the board I think I should stand on and the arrow I mean to roll over, with nothing drawn. I walk my approach. If the spare stays up, the lane tells me which of three things put me off: where I started, where I aimed, or how my walk drifted. I call it "Why It Missed".

Why this and not a spare chart: charts and phone apps tell you the plan before the shot. When the pin stays up you still can't tell which part was wrong, because you can't see the boards under your own feet or the drift of your own walk. The glasses can.


## 2. Picture the moment right after the spare stays up and the Lens is at its best. Where are you standing, where are you looking, and what does the lane show you?

The 10-pin is standing, sixty feet away. Nothing is drawn. I walk to the board I think is right, face the arrow I mean to hit, stand still for a second until I hear a soft tick, and walk my approach to the foul line, eyes down the lane, as I would with a ball in both hands. The ball rolls and the 10 stays up. I'm standing at the foul line, looking down the lane about 28 degrees below level. Then the lane answers in one look: my start board and my aim dot glow green, so I got both right, and a thin amber bracket on the boards in front of me runs from the board I started on to the board I ended on. One line: "Your walk drifted 3 boards right." It was my feet, not my eyes.

Why glasses and not a phone: both hands hold a 6 to 16 lb ball and my eyes stay down the lane, so there is nothing to hold or set on a tripod. My start board, my facing and my walk are read from the glasses' own position, not from a camera on the ball. And the answer is drawn on the lane's own boards, where it happened, at real size. A phone can show a chart before the shot or a video after it; it can't stay quiet while I choose, know which board my feet were on at the start and at the foul line, and then draw my own mistake on the lane. Nothing floats in front of my face: the marks sit on the boards, and the one sentence sits low, 1.2 m ahead, in the same look as the marks.

The answer is hidden on purpose. The skill is choosing my own board and arrow. If the Lens drew the line first it would be the LED spare-line bar some centres already have. Here I commit first, and it tells me which of three things failed, so the skill is still mine when the glasses come off.


## 3. The stand-ins: what should be there instead of the real lane, and how should the Lens learn that the 10 stayed up?

It's an overlay: it responds to a real lane and my real body on it. On real glasses it would sense where I stand and which way my head faces (world tracking) and the lane itself: two pinches on a real lane anchor its boards (the foul-line dots and the head pin). No ball tracking, no camera on the pins, no recognition of people. On a real lane I'd say whether the spare was made with one pinch, Made or Missed, because without a camera the glasses can't see pins.

Stand-ins for the preview:
1. The lane: a real-size virtual lane. 41.5 in (105.4 cm) wide, 39 boards, a 15 ft approach with its dots, the foul line, the lane dots, seven arrows at 15 ft past the foul line, the head pin 60 ft from the foul line, ten pins on the deck. Mid-tone wood, faint board lines. Labelled once: "Stand-in lane. On a real lane, two pinches anchor the real boards."
2. The roll and the result: the Lens works it out. The ball rolls straight from the board I reach at the foul line (minus my ball offset) through the arrow I locked; pins fall or stay by straight-line geometry, direct contact only, the same geometry as a reference model I wrote in Python on 11 Nov as design research. No throw gesture is claimed.
3. My walk: in the preview I walk with WASD and look with the mouse. It's the same position the glasses would measure, but the drift in the preview is whatever the person at the keyboard pressed. A corner tag says so: "Lens Studio preview · stand-in lane · your walk is the keyboard".
4. Head-to-foot offset: in the preview the camera stands over my slide foot (0). On a device Setup would measure it once.

I know a 23 m lane is big for a simulated room. I want to keep it at real size: the approach I walk is 4.6 m and everything I read is within 4.6 m of me; the far lane past the arrows is scenery and can be hidden or faded only visually if the room clips it. Nothing in the model gets shortened.


## 4. From the start of a try to the next one, what do you do with your hands?

Hands:
- Choose a leave: I pinch "Next leave"; the Lens deals the next one from a fixed round of six (a different six in round 2), only leaves my reference model covers.
- Commit start and aim: I walk to the board I choose, face the arrow I choose, and stand still for one second. The tick says it's locked. No pinch, because my hands are on the ball. It isn't a hand gesture: it's the head position and heading held still, which the keyboard and mouse can do in the preview.
- Approach: I walk to the foul line. Stopping within 40 cm of it for half a second counts as the release, and the ball rolls.
- After the answer: "Again" re-throws the same leave, "Next leave" moves on. Two buttons at most, beside the sentence, 11 x 10 cm each with a 3 cm gap. Between shots my hands are free (the ball is on the return).
- Setup, before round 1: pinch - / + for my ball offset and my walk boards, a hand R / L toggle, and "measure my walk (3 shots)".
- On a real lane only (described, not built): one pinch Made / Missed after the roll.
- Voice is a stretch, not a done criterion: "ten pin", "next", "again" would press the same buttons. The pinch always works.

Since placement came up, the few things I haven't placed yet:
- Board under me (only while I'm choosing my start): a small number on the approach just ahead of my feet, "31", the way bowlers count boards from the approach dots. It shows where I am, never where I should be. It counts from my own side (right gutter for a right-hander, left gutter for a left-hander).
- Leave rack: a small ten-dot pin diagram with the standing pins lit and the leave's name, "10 pin", about 1.2 m ahead and 25 degrees below eye level, low and out of the lane line. Real pins at 60 ft are only about 1.2 degrees tall, so the rack is how I read the leave.
- The reveal, all on the boards themselves (boards run the whole lane, so a board drawn at the dots row is the board I stood on): Start = two short strips on the lane's dots row (about 2.1 m ahead of the foul line): the board I started on, and a hollow tick on the board the system starts this leave on. Walk = a thin bracket on the dots row from my start board to my foul-line board; its width is my drift. Aim = a dot on the arrows (4.57 m) at the board I locked, and a hollow ring at the system's arrow board. Green = within 1 board of the plan, amber = off by 1 board or more. The part the rule names glows. Colour never works alone: shape (tick / bracket / dot) and the sentence carry it too.
- The one sentence: on a small stalk about 1.2 m ahead, 1 m high, in the same look as the marks.
- Round card: after six leaves, at the sentence's place: "Spares 3 of 6 · Drift: 2 of your 3 misses". After round 2: "Spares 3 -> 5 · drift misses 2 -> 0" (whatever was measured).
- Setup panel: hand R / L, ball offset - 6 + (boards right of my slide foot, default 6), my walk: N boards left or right of my start (default 0; or the 3-shot baseline measures my habit and drift is the change from it), and the one-line system: "Hold the target, move your feet about 2 boards per pin." Plus one line for bowlers who move their target instead: "This Lens holds the target and moves your feet. If you move your target, it will call that aim."

I know the marks at 2.1 m and 4.57 m are further than the usual 0.6 to 1.6 m band. They have to be on the boards where it happened; that is the point. The sentence and buttons are at 1.2 m. I'd rather keep the marks on the lane and test on day 1 whether one look holds them; the fallback is to draw them nearer, at about 3 m, never on my toes.


## 5. When should each thing appear, and when should it get out of the way?

One try, in order:
- While I'm choosing (before the tick): the leave rack and the board under me. Nothing else: no system board, no arrow highlight, no line.
- After the tick: the board number goes away. Nothing is drawn during the approach.
- The roll: the ball rolls about 2.5 s; pins fall or stay.
- The reveal: half a second after the ball reaches the pins, the three marks bloom (0.3 s each, start, then walk, then aim), then the named one glows and the sentence appears. The marks stay until I pinch Next leave or Again; they clear with that pinch.
- If the spare is made: only "Made." and a small green check on the rack. No marks. A made spare is never picked apart.
- Out of view: if I look away from the lane at the reveal, a small arrow at the edge of the view and one soft chime point back to the dots row, then quiet.
- The round card comes after leave 6, at the sentence's place.
- The sentence can be one of: "Your walk drifted 3 boards right." / "You aimed 2 boards left of the target." / "You started 2 boards left of the mark." / "Two things: your walk drifted 2 boards left, and you started 2 boards left of the mark." / "Your start, aim and walk were on plan. The miss came from the release, not your feet or eyes." / "Made."


## 6. How will you know it works? Name three to five things you should be able to do or see in the preview.

Five things, each checkable in the preview:
1. When the Lens opens on a leave, the leave rack shows the standing pins and the board under me is shown while I move; no system board, target, line or hint is drawn anywhere on the lane.
2. Standing still for 1 s locks my start board and aim board (read from the Lens's state: start from my position, aim from my heading at the arrows), plays the tick, and hides the board number; moving before 1 s locks nothing.
3. Stopping at the foul line rolls the ball from my foul-line board minus the offset through my locked aim board; the pins left standing match the reference geometry for that line.
4. After a miss, the three marks sit on the boards the Lens measured (start, foul line, aim) next to the system's boards, and the named part and the sentence equal the reference rule's label and words for those three numbers; after a make, only "Made." shows.
5. After 6 leaves the round card shows spares made and the cause counts; after round 2 it shows both rounds side by side.

The rule the Lens checks, so the brief has it exactly (it is ported from my Python reference, which I will commit into this repo as devpost/spare-reference/ right after the brief; it was written on 11 Nov 2026, inside the submission period, as design research before this brief, and my build log will say so):
- System (straight ball, walk straight; right-hander's boards counted from the right gutter; a left-hander uses the same board numbers counted from the left gutter, leave mirrored): right-side and centre leaves target board 20 (the centre arrow); left-side leaves target board 15. Stand (slide-foot board): 10 -> 31, 6 -> 29.5, 3/9 -> 28, 1/5 -> 26, 7 -> 14.5, 4 -> 16, 2/8 -> 17.5, and six doubles from the reference's checker table (2-8, 3-9, 3-6, 2-4, 6-10, 4-7). The ball goes down `offset` boards right of the slide foot (default 6, calibrated in Setup).
- Measured: start = board under the slide foot when the aim locks; aim = board where the locked head direction crosses the arrows (15 ft); foul = board under the slide foot at the foul line; drift = foul - start (minus a declared walk).
- Diagnosis: made -> MADE, never blamed. Otherwise each part's error becomes its effect at the key pin (start and drift about -3x, aim about +4x). A part can be named only if its error is at least 1 board (the band) and it pushed the ball the way it missed. None -> UNSURE. One clearly largest -> that part. A second within 75 % of the first -> MIXED (both named).
- Offered leaves: the 10 singles and those 6 doubles, both hands: the 16 the case set covers. Thin multi-pin leaves and splits are not offered.
- The port to TypeScript must be unchanged from the reference and give the same label on every case in the reference's cases.json (769 model cases), with the run's output committed.

Out of scope: tracking the real ball, release, hook, speed, oil, pin-to-pin deflection; seeing the real pins; strike shots, scoring a game, splits and thin multi-pin leaves; eye tracking (aim is head direction); remembering rounds between sessions; AI inside the Lens (geometry decides, exactly); other people (no recording, identifying or following anyone on the next lane).

Risks I keep on purpose:
- The walk is the keyboard in the preview. The preview proves the checker and the reveal, not a learner's walk. The video says so.
- Precision: on the 10-pin the ball must go down within -1.6/+1.1 boards of the plan, and the aim within about +/-1 board at the arrows. One board at 15 ft is about 0.34 degrees of head turn. Whether head direction on SPECS is that steady is feel unproven; the aim may need a coarser band on a device.
- Head-to-foot estimate: if it's off by 1 board or more, the Lens can blame drift wrongly (known blind spot in my case set). Device accuracy must be measured before any real-lane claim.
- The stand boards and the default offset of 6 are my geometry, not a coach's. One certified coach should check them before the video.
- Arrow distance varies (sources say 12 to 16 ft; I use 15). On a real lane Setup would anchor the real arrows.
- Coaches differ on the walk (straight on same-side spares, slightly toward the target on opposite-side spares, or a fixed drift away). Setup lets me declare my walk in boards or measure it in 3 shots; drift is measured against that.
- Dwell lock: if standing still 1 s can't be driven reliably in the preview or by LEAF, the preview-only fallback is "still for 1 s or pinch Lock", labelled as a stand-in; dwell stays the device design.
- The 23 m lane in the simulated room; marks at 2.1 m and 4.57 m beyond the usual comfort band (fallback: draw them at about 3 m).
- Non-bowling viewers need "board", "arrow" and "spare" explained in the first 20 seconds of the video.

No other people are involved: nothing recorded, no one identified or followed.


## 7. Should anything change? (after reading the draft brief)

I read the whole file. Looks good, nothing to change.


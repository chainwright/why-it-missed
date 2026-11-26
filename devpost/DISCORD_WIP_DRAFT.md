# Discord WIP post: draft, NOT posted

For `#devpost-learn-feedback` (tags "Learn AR with SPECS", "Will It Ship"). Written 26 Nov 2026, build session 11. Nothing has been posted anywhere. The owner reads it, changes what he likes and posts it himself; the live review picks posts that are up by about 1 Dec.

## The post

> WIP: Why It Missed, a SPECS Lens for league bowlers who keep leaving the same spares.
>
> You pick your board and arrow with nothing drawn on the lane, hold still a second to lock them, and walk your shot. Only after the ball is gone does the lane answer, at your feet: one sentence like "Your walk drifted 3 boards right", and two ghost lines running to the pin that's still up, green for the plan's ball and amber for yours.
>
> It's preview-only so far, on a stand-in lane with a scripted walk (the corner tag says so), and the board numbers haven't been through a coach.
>
> If you bowl: would you want the answer held back until after the shot, or is that just annoying? And does the first still read in one look, or is it too much at once?

Six sentences. What it is and who for (1), the one moment (2, 3), what it isn't yet (4), the feedback we want (5, 6).

## Stills to attach (in this order)

| # | File | Why this one |
|---|---|---|
| 1 | `devpost/visual/d11/03_ghost_C219_foul_line_pitch-20.jpg` | The moment itself: the standing 10 pin, both lines, the marks at the feet and the sentence in one frame, in the stand-in centre |
| 2 | `devpost/visual/d11/02_choosing_board31_pitch-20.jpg` | Before the shot: nothing of the answer is drawn, only the leave and "Pick your board and arrow. Hold still to lock." |
| 3 | `devpost/visual/d11/01_centre_from_behind_the_settee.jpg` | Where it happens: the lane with its neighbours, the ball return, the masking unit, the settee |
| 4 | `devpost/visual/d10/03_aim_C231_foul_line_pitch-20.jpg` | A different cause (aim, 2 boards): the lines start together and part at the arrows. Taken before the centre existed, so the room behind it is the empty grid |

Optional fifth, if the thread asks what a two-cause miss looks like: `devpost/visual/d11/07_mixed_C284_foul_line_pitch-28.jpg`.

Not to attach: anything from `d1` to `d7` (the tag on them is wrong), the round cards (planted numbers read as a result), and the off-view arrow stills (they need the story first).

## Where each sentence comes from (`devpost/CLAIMS.md`)

| Sentence | Backed by |
|---|---|
| "nothing drawn on the lane" before the shot | Tested: criterion 1, LEAF `c1-leave-and-board`, every frame audited against an allow-list |
| "stand still for a second to lock them" | Tested: criterion 2, LEAF `c2-dwell-lock` |
| "the lane answers, at your feet: one sentence like ..." | Tested: criterion 4, LEAF `c4-reveal`; the sentence is the first still's own |
| "two ghost lines running to the pin that's still up, green for the plan's ball and amber for yours" | Tested: LEAF `c8-ghost-line`. In CLAIMS' words these are the model's straight lines, not a tracked ball; sentence 4 says the lane and the walk are stand-ins. If someone asks, say so plainly |
| "preview-only", "stand-in lane", "scripted walk", "haven't been through a coach" | The two framing facts of CLAIMS and its "Not claimed" list |
| "for league bowlers who keep leaving the same spares" | The brief's user, and judge round 2's suggested one-line pitch. No named bowler: none is real and consenting yet |

Left out on purpose: 769/769 (it is the rule against its own model and needs a paragraph to say so), any word about learning or improvement, "first", any tool name.

## Before it goes up (needs a person)

1. The owner's OK on the text, and his own voice where this isn't it.
2. A repo link, once the repo is public or shared. The draft has none.
3. Judge round 2 asked for a 30 to 60 s clip of one miss driven by a person. There is none yet; the post above is honest with stills only, but a clip would do more.

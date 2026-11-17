# Spare Line: straight-ball spare system, research and model (11 Nov 2026)

Pre-build design work only. No Lens Studio, nothing posted.
Run: `python3 checker.py && python3 cases.py && python3 -m unittest discover -s tests` (exit 0 = green; 22 tests).
Outputs: `CHECKER_TABLE.md` / `checker_table.csv` (leave → stand + target → contact), `CASES.md` / `cases.json` (776 labelled cases).

## 1. What the sources say

**Lane facts (used as model constants)**
- Lane 41.5 in wide, 39 boards; 60 ft from the foul line to the head-pin centre; pins 12 in apart centre to centre; pin max width 4.766 in; ball 8.500–8.595 in; arrows "about 15 feet" past the foul line. ([Wikipedia, Tenpin bowling](https://en.wikipedia.org/wiki/Tenpin_bowling), citing USBC specs.) USBC certification handbook: foul line to head-pin spot 59′11½″–60′½″ ([USBC Tiered Center Certification Handbook, May 2025](https://bowl.com/getmedia/5d757433-f147-4c1e-b941-1a8e02394a36/May-2025_Tiered-Center-Certification-Handbook_final.pdf)).
- **Disagreement on arrow distance:** one page gives the rule as "12′–16′ past the foul line" ([bowlingball.com, regulation lanes](https://www.bowlingball.com/BowlVersity/regulation-bowling-lanes), page not fetched, quoted from search snippet). Another says some arrows sit at 15 ft and others at 17 ft. We could not reach the USBC equipment manual itself. The model uses 15 ft and tests 13–17 ft (sensitivity table).

**Which ball for spares**
- Plastic ball, thrown straight, is the mainstream coaching advice: "The plastic ball does not hook, so you are throwing it directly at the pin." (Michelle Mullen, USBC Gold coach, [bowl.com spare clinic, 2019](https://bowl.com/news/why-your-spare-game-is-broken-and-what-to-do-about-it-a-spare-shooting-clinic)); Jason McEwen, [National Bowling Academy, Dec 2023](https://www.nationalbowlingacademy.com/post/level-up-with-better-spare-shooting): plastic, end-over-end, "throws straight at spares".
- **3-6-9 is a strike-ball (hook) system.** It keeps the strike target and moves the feet 3/6/9 boards. Sources describe it as the hook bowler's system; Mullen presents it as the older method to move away from. ([bowlingball.com 3-6-9](https://bowlingball.com/BowlVersity/bowling-3-6-9-spare-system), [BowlingLife pt 1](https://bowlinglife.eu/mastering-spare-shooting-pt-1-the-3-6-9-system), both from search snippets.) Our model confirms the judges' point: with a straight ball, 3-6-9 misses the 6, 7 and 10 (10-pin by about 11 boards). See the "Published systems" table.

**Straight-ball cross-lane lines (right-hander)**
| Source | 10-pin | 7-pin | Other |
|---|---|---|---|
| Mullen (USBC) | slide on ~35, target between 3rd and 4th arrows counted from the right (≈ board 17.5); "walk straight … ending on the same board you started on" | slide ~15, target "between the third and fourth arrows" (count direction not stated); walk "slightly toward the target" | 6: feet 3 right of the 10 stance; 3/9: 6 right; 4: 3 left of the 7; 2/8: 6 left; 4-7: 1.5 left; 2-4-5, 2-8: key on the 2 |
| McEwen (NBA) | stand on the left, target the 4th (centre) arrow | start from the 7 | adjust in 2-board steps across the right-side and left-side pins |
| BowlingLife "KISS" ([pt 3, 2024](https://bowlinglife.eu/mastering-spare-shooting-pt-3)) | target offsets from the strike target, feet fixed | – | the article's own text and chart disagree; not used |

**Where the sources disagree (and what the model says)**
1. *How much a foot move shifts the ball.* The common rule is 1 board of feet = 3 boards at the pins (a straight line with the target at 15 ft). Bill Sempsrott ([Bowling This Month](https://www.bowlingthismonth.com/bowling-tips/spare-shooting-for-the-rest-of-us/)) calls that "completely wrong almost 100% of the time", because bowlers walk from the stance toward the target, which gives about 1.5 boards per board. A blog gives 2. The difference comes from the walk: **3× holds if you walk straight; less if you walk toward the target.** The Lens measures the foul-line board directly, so it does not need either rule. That is also why drift is a real, separate cause.
2. *Walk straight or toward the target?* Mullen says walk straight on right-side spares and slightly toward the target on left-side spares (shoulders closed). Our declared system says **walk straight on every spare**, so drift has one meaning. A bowler who walks Mullen's way declares it in Setup (`expected_drift`), and the Lens then measures drift against that walk (cases C773 vs C774).
3. *Mullen's 10-pin line doesn't close in straight geometry* at a normal ball offset. From slide board 35 through board 17.5, a straight ball reaches the 10 only if it is laid down about 12–13 boards right of the slide foot. Sources put that offset at 5–6 boards ([bowlingball.com](https://bowlingball.com/bowlversity/where-to-finish-your-bowling-slide): "about 5 or 6 boards right of the sliding board", search snippet, page not fetched; BTM uses 6 as its example). Her 7, 4, 2 and 8 lines do close, at offsets of 4–8. Her numbers say "approximately" and "you may need to adjust", so we read them as starting points and do not copy them.

## 2. Our declared system (right-hander; left-hander = same boards, mirrored pins)
- **Ball:** straight (plastic), walk straight, slide foot ends on the start board.
- **Right-side and centre leaves** (1, 3, 5, 6, 9, 10 and combos): target **board 20 (centre arrow)**. Stand: 10 → **31**, 6 → **29.5**, 3/9 → **28**, 1/5 → **26**.
- **Left-side leaves** (2, 4, 7, 8 and combos): target **board 15 (3rd arrow)**. Stand: 7 → **14.5**, 4 → **16**, 2/8 → **17.5**.
- **The straight-ball rule:** with the target held, one pin column = about **2 boards** of feet (1.9), not 3. It matches McEwen's 2-board steps and fixes the 3-6-9 bug.
- Stand = laydown + the bowler's ball offset (default 6). **The offset is personal and must be calibrated.** Our singles still convert only if the offset is right to within 1–2 boards (sensitivity table).
- **Offered:** all 10 singles and 22 multi-pin leaves. Of those, 10 are thin (< 1 board to spare, or they rely on pin deflection) and marked for a bowler's check: 3-10, 2-7, 2-4-5, 3-5-6, the two buckets, 3-6-10, 2-4-7, 1-2-4 and 1-3-6. **Not offered:** splits and washouts such as 7-10, 4-6, 8-10, 5-7 and 1-2-4-7, where no straight line touches every pin.
- **Precision it demands:** on the 10-pin the ball must go down within −1.6/+1.1 boards of plan at the foul line, and the aim must be within about ±1 board at the arrows. Corner pins are a 3-board-wide target at the feet, not a 12-board one.

## 3. Limits (honest)
- **Direct contact only.** Pin-to-pin deflection, ball deflection, hook, speed and oil are not modelled. Multi-pin leaves are "touches every pin on a straight line", which is a necessary condition, not proof of a conversion.
- **The case set proves the rule, not the bowler.** In the preview, pins fall by the same geometry the rule uses. So "names the right cause N/N" means "the rule recovers every planted cause in the model world". It does not mean "correct on a real lane". The 7 HUMAN cases list what only a bowler or video can confirm.
- **Known blind spot (C772):** if the head-to-foot estimate is off by ≥ 1 board, the Lens can blame drift wrongly. The ±1-board band the judges asked for is the same size as the whole corner-pin tolerance, so device accuracy must be well under 1 board, measured, before any real-lane claim.
- **Sub-band misses:** in 10 of 32 "all errors < 1 board" controls (corner pins), small errors add up to a miss and the rule correctly says UNSURE. On corner pins the Lens will sometimes have nothing to name. That is the honest answer.
- **A real lane has no pin feedback without a camera.** The bowler reports what stayed up. In the preview, geometry decides.
- Not checked against a coach yet: our stand boards, and the default offset of 6. One USBC-certified coach should check them before the video.

# For the judges: Why It Missed in 5 minutes

Skeleton. Times and links are filled from the final video and the frozen build (`TBD`).

**What it is:** a SPECS Lens for bowlers who keep leaving spares. Nothing is drawn while you choose your board and arrow. You lock them by standing still (your hands are on the ball), walk your approach, and if the spare stays up the lane tells you which part was off: where you started, where you aimed, or how your walk drifted, drawn on the boards themselves.

**In the preview the walk is a stand-in.** The Lens reads the same position it would read on SPECS. So far every walk in the stills and the logs is a head pose set by a test script, and the Lens says so on screen ("scripted walk (test)"); no person has walked a shot with the keyboard yet. What the preview proves is the checker and the reveal.

## 1. Watch (3 min): `TBD (YouTube link)`
| Time | What to look for |
|---|---|
| 0:00–0:20 | A spare, a board, an arrow, taught on the lane in 20 seconds |
| `TBD` | Choosing blind: only the leave and the board under you |
| `TBD` | The tick: aim locked by standing still, no pinch |
| `TBD`–`TBD` | Uncut: approach, roll, the 10 stays up, the amber bracket of your walk, the sentence |
| `TBD` | Round 2 and the card: cause counts round 1 → round 2 |
| `TBD` | Under the hood: 769 labelled cases, LEAF |
| `TBD` | How it was built: the plan-lens brief, a real CLAD/MCP session |

## 2. Look (1 min): stills in `devpost/visual/`
| Still | Shows |
|---|---|
| `TBD` | Choosing: lane clean, rack "10 pin", board under you |
| `TBD` | The reveal: start and aim green, the drift bracket amber, one sentence |
| `TBD` | The round card, round 1 → round 2 |

## 3. Check (1 min)
- The plan came first: `devpost/design-brief.md`, committed in `TBD` before any Lens code. The Python reference it ports (`devpost/spare-reference/`, written 11 Nov during the period) is committed right after it; BUILD_LOG row 0 explains.
- The rule on 769 labelled cases, run on the Lens's own TypeScript: `devpost/CASES_RUN.txt` (`TBD`/769; negative controls blamed: `TBD`).
- Every done criterion has a LEAF test: `devpost/LEAF_RUN_TBD.txt` (`TBD of TBD`).
- What's proven and what isn't: `devpost/CLAIMS.md`.

## To run it (optional)
Open `WhyItMissed.esproj` in Lens Studio `TBD` (signed in), press Preview. WASD to walk the approach, right-drag to look, hold still 1 s to lock, click to pinch. `TBD` (how to start the demo autopilot).

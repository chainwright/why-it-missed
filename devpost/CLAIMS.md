# CLAIMS: what is proven, what isn't

Skeleton. Every sentence on the page, in the README and in the video goes into one of these three lists before publishing, and the hound fact-checks each one. Absolute words ("always", "every", "never", "first", "proven") need a test behind them or they go.

## Tested (reproducible: a command or a LEAF scenario, raw output committed)
| Claim | How to reproduce | Result |
|---|---|---|
| The rule names the expected cause in `TBD` of 769 model cases, on the Lens's TypeScript port | `node run_cases.mjs` → `devpost/CASES_RUN.txt` | `TBD` (Python reference: 769/769, 11 Nov 2026) |
| It blames nothing in the 129 negative controls (correct throw, start cancelled by drift, own valid line, sub-band noise, declared walk) | same run, controls section | `TBD` |
| The TS port gives the same label as the Python reference on every case | parity section of `CASES_RUN.txt` | `TBD` |
| Each of 6 deliberately broken rules is caught by the case set | `TBD` (mutation run) | `TBD` |
| Nothing of the system is drawn before the roll | LEAF `TBD` (criterion 1) | `TBD` |
| Standing still 1 s locks start and aim; moving earlier locks nothing | LEAF `TBD` (criterion 2) | `TBD` |
| Pins left standing match the reference geometry for the measured line | LEAF `TBD` (criterion 3) | `TBD` |
| The marks sit on the measured boards and the sentence equals the reference's | LEAF `TBD` (criterion 4) | `TBD` |
| The round card counts spares and causes, round 1 vs round 2 | LEAF `TBD` (criterion 5) | `TBD` |
| The demo take is the real Lens | LEAF `TBD` (autopilot check) | `TBD` |

## Seen working, not measured (logic proven in the preview; feel unproven)
- The walk: in the preview it's the keyboard. Whether real head-tracked drift is accurate to well under 1 board on SPECS is unmeasured (corner pins allow only about ±1–1.5 boards; case C772).
- Aim from head direction: from the stand, where the aim locks, one board at the arrows is about 0.17° of head turn (0.34° from the foul line); real head steadiness on SPECS is unknown.
- Head-to-foot offset calibration: designed, `TBD` (built / described only).
- Reading the reveal while standing at the foul line through SPECS' narrow view.
- Anchoring a real lane with two pinches: described, not built.
- Learning effect: round 1 → round 2 in the take is the autopilot's planted walk (`TBD` → `TBD`); novice runs `TBD` (n = `TBD`, if any).

## Not claimed
- That the Lens is correct on a real lane. "769/769" proves the rule in the model world; in the preview pins fall by the same geometry the rule uses.
- Ball tracking, release, hook, speed, oil, pin-to-pin deflection.
- That our stand boards are a coaching standard: they come from straight-ball geometry; coach check `TBD` (name and certification, with permission).
- Splits and thin multi-pin leaves (not offered).
- Any AI inside the Lens.
- Being the first ever. We say only: "we found no glasses that tell a bowler why a spare missed" (our own review, 26 Nov 2026, six web searches; it did find Google Glass bowling coaching from about 2014, VR spare practice, phone spare coaches and lane tracking; the Devpost galleries could not be read).

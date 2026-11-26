# Why It Missed

A Lens for Spectacles, built in Lens Studio for the Devpost "Learn AR with SPECS" hackathon (Round 2). It is for bowlers who keep leaving spares.

You choose the board you stand on and the arrow you aim at with nothing drawn. You lock them by standing still, walk your approach, and if the spare stays up the lane shows which part was off (where you started, where you aimed, or how your walk drifted), on the boards themselves, with one sentence and the next move: "Your walk drifted 3 boards right. Next ball: start on 31 and walk straight."

**What this is today (26 Nov 2026).** It runs in Lens Studio's preview only. There is no SPECS device in this project. The lane, the roll and the pin fall are a stand-in worked out by geometry. So far every run on record was driven by a test script, not by a person, and the Lens says so on screen ("scripted walk (test)"). No bowler and no coach has checked the stand boards. `devpost/CLAIMS.md` lists what is tested, what is only seen, and what is not claimed.

## Where to look

| You want | Open |
|---|---|
| The five-minute tour for judges | `devpost/JUDGES.md` |
| Each judging criterion and its proof | `devpost/EVIDENCE.md` |
| What is proven and what is not | `devpost/CLAIMS.md` |
| The plan the build followed | `devpost/design-brief.md` |
| How it was built, session by session | `devpost/BUILD_LOG.md` |
| Stills of the current build | `devpost/visual/d11/` (the lane in its stand-in centre: choosing, the reveal, the off-view arrow), `devpost/visual/d10/` (more reveal cases, before the centre) and `devpost/visual/d9/` (Setup, round cards) |
| The Python model the Lens ports | `devpost/spare-reference/` |

## Layout

```
WhyItMissed.esproj      the Lens Studio project (open this)
Assets/Scripts/         the Lens: Spare/ (rule and geometry), Flow/, Lane/, Reveal/, Setup/, UI/
Assets/Tests/Leaf/      LEAF scenarios that run inside the preview
tests/                  node tests on the same TypeScript, and the scripts that log LEAF runs
devpost/                brief, build log, evidence, raw test output, stills
Packages/               Spectacles Interaction Kit, UI Kit, LEAF 2.0.2 (see devpost/EVIDENCE.md, disclosures)
```

## Run the tests

Node 22.15 or newer and Python 3:

```
bash tests/all.sh
```

It runs 21 suites and exits 0 only if every one passes. One suite (`ls_tsc_check`) needs Lens Studio installed and the project's `Support/` folder, which Lens Studio writes when it opens the project and which is not in git. On a fresh clone that suite prints "SKIPPED, nothing type-checked" and the last line reads "ALL GREEN (1 skipped: see its line above)".

The LEAF scenarios need Lens Studio 5.23.2 with the project open and the LEAF panel on "preview". Their raw output is committed in `devpost/LEAF_RUN_*.txt`.

## Open it in Lens Studio

Open `WhyItMissed.esproj` in Lens Studio 5.23.2 and start the preview (SPECS, Interactive). The Lens opens on Setup. Keyboard and mouse drive the preview's camera; **nobody has yet walked a full shot that way, so treat the controls as untested by a person** (`devpost/JUDGES.md`, "Needs a person").

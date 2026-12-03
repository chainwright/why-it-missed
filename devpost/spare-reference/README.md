# spare-reference: the model the Lens ports

Written on **11 Nov 2026** (files dated 08:56–10:48 CST), inside the submission period (opened 10 Nov 12:00 ET), as design research **before** the design brief (approved 17 Nov). It is plain Python, not Lens code. It is committed here unchanged, right after the brief and before any Lens code, so the port can be checked against it. Its working title then was "Spare Line"; the Lens is now called Why It Missed.

- `geometry.py` lane constants and straight-ball contact
- `system.py` the declared spare system (stand board and target per leave)
- `causes.py` the rule: start / aim / drift / mixed / unsure, and the sentence
- `cases.py` → `cases.json`, `CASES.md`: 776 planted-cause cases (769 model, 7 that need a bowler)
- `checker.py` → `CHECKER_TABLE.md`, `checker_table.csv`
- `RESEARCH.md` sources and limits

Run: `python3 -m unittest discover -s tests` (exit 0 = green, 22 tests).

## Disclosures (added 26 Nov 2026)

**What can and cannot be shown about the date.** The files were written on 11 Nov 2026. The only record anyone else can check is git: they first appear in commit `049df1f` (17 Nov 2026, 00:39 CST), right after the brief. There is no earlier public copy and no hash from 11 Nov, so "written 11 Nov" is our statement, not something this repo proves. SHA-256 of the files as committed on 17 Nov (unchanged since, except `cases.py`, below):

```
ffdaf76c65d9d6f5cf7aca32a2b4b49237a091619cdc399f311024075f198e1b  geometry.py
9dfbd90f5547767bad947ef128020e1f8c491511c5527a375628cee0c85c102b  system.py
d513851e7ef03150a381dfac9f8949fe7bf6c4f684a32bb1560e7d04e916936a  causes.py
4e1080a0b093effe0d8de2866c35cbb92f285e526678db687d34eb2812281508  cases.py (as committed 17 Nov)
234da26aa18987146744ad4034e137aef6b10b39250f547b8e21d0d4a0e93145  checker.py
c60da9678bbea93dab7170b6b7c19f14a4844ffc7aa897e842cd83856b8f8d78  cases.json
1be879fbf166ff5ac7501c75473a359e2366053ce66c26ff01a1cc43e0c01a54  checker_table.csv
648c9014c430532cef4a0445fcc027a76f4630c39b8b82f25029c30ced4bc200  CASES.md
397270f3dbcaf3ddc446903bf20e1c43dd91ab00dfa0f9e31d3c484034ad8290  CHECKER_TABLE.md
dc9903e1d0fda8c973bfb14191ba55fb40a22dca5fe15e0100ef68a3f8c239c2  RESEARCH.md
7feb183bad2e30dd66ab0aedefbf831f4e7c035b850329c65815d3f3c7ac84f6  tests/test_spare_model.py
```

**One file changed on 26 Nov 2026: `cases.py`, its opening comment only.** The first wording called the case set proof that the rule "names the right cause every time" and said the cases share only the geometry with the rule. Both were overstated: the cases and the rule share the plan, the lever arithmetic, the 1-board band, the 75 % threshold and the geometry. The comment now says what the set is: a consistency check of the rule inside its own model. No code changed; `python3 cases.py` still writes `cases.json` and `CASES.md` byte for byte (hashes above), and the 22 tests pass. New hash of `cases.py`: `0028832ecaeaeb850955aae8eb6c2a103eeab0d5fbf53b0479590a99d8dbd437`.

**Who "the judges" are in `RESEARCH.md` and `system.py`.** Lines such as "our model confirms the judges' point" and "the band the judges asked for" refer to an AI review panel the author ran on the idea before 11 Nov 2026 (language-model reviewers prompted as hackathon judges). They are not the hackathon's judges and not people. Those files are left as written.

**What the case set is.** 769 model cases and 7 that need a bowler. "769/769" is a consistency check: the rule recovers every cause planted in its own model world. The 7 are not a score: the run only checks that the rule says what the case set recorded it would say, and in one of them (C772) the case set records that the rule is wrong. No bowler and no coach has checked any case, the stand boards, or the default ball offset.


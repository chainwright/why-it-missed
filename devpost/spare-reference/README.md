# spare-reference: the model the Lens ports

Written on **11 Nov 2026** (files dated 08:56–10:48 CST), inside the submission period (opened 10 Nov 12:00 ET), as design research **before** the design brief (approved 17 Nov). It is plain Python, not Lens code. It is committed here unchanged, right after the brief and before any Lens code, so the port can be checked against it. Its working title then was "Spare Line"; the Lens is now called Why It Missed.

- `geometry.py` lane constants and straight-ball contact
- `system.py` the declared spare system (stand board and target per leave)
- `causes.py` the rule: start / aim / drift / mixed / unsure, and the sentence
- `cases.py` → `cases.json`, `CASES.md`: 776 planted-cause cases (769 model, 7 that need a bowler)
- `checker.py` → `CHECKER_TABLE.md`, `checker_table.csv`
- `RESEARCH.md` sources and limits

Run: `python3 -m unittest discover -s tests` (exit 0 = green, 22 tests).

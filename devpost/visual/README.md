# Preview stills, by build day

Every still in these folders is a capture of Lens Studio's preview panel (SPECS 27, Interactive), taken while a LEAF scenario held the view. **No still here was driven by a person**: a test script set the head pose (DeviceTracking off) and planted the shot.

| Folder | Status |
|---|---|
| `d1` … `d5`, `d7` | Build history (17 and 25 Nov 2026). From `d2` on, the corner tag on these frames reads "your walk is the keyboard". **That line is wrong on them**: a script moved the head. They also carry LEAF's own overlay (the green "RUNS: ..." line and the dark strip under it). Kept so the build log's references still resolve; not for the page or the video. |
| `d9` | 26 Nov 2026, session 9. The tag reads "scripted walk (test)", which is true for these frames, and LEAF's overlay is switched off for the capture. Current for Setup (01), choosing (02), the made view (06) and the round cards (07, 08). **Its reveal stills (03, 04, 05) show the reveal before session 10**: no lines, the start row short of the lane's dots, the words under and past the marks. |
| `d10` | Current set for the reveal (26 Nov 2026, session 10): the ball's line and the plan's line from the foul line to the pin deck, seen 20° down and 28° down. Same honest tag, no LEAF overlay. |

How the tag is worded now: `Assets/Scripts/WhyItMissedMain.ts` reads the camera's DeviceTracking component every frame. On: "your walk is the keyboard". Off: "scripted walk (test)". LEAF `c1-leave-and-board` checks both ways.

How the overlay is switched off: the stills scenarios (`s8`, `s9`, `s10`, `s11`) disable LEAF's root object `LeafDebugUICamera` while they hold a view and enable it again when they end (`Assets/Tests/Leaf/WimProbe.ts`, `leafBanner`). Measured on the Setup view, 26 Nov 2026, in the top 8 % of the Lens viewport: the 25 Nov still (`d7/01`) has mean grey 72.3 against 61.8 just below it, with 1,652 green text samples; the capture with the overlay off has 61.9 against 61.8, with 0. The lighter band above the viewport (rows 0 to 159 of 1910) is the preview panel's own margin, not the Lens and not LEAF.

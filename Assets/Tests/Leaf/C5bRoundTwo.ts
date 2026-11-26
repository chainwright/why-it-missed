// c5b (done criterion 5, second half): round 2 and the two rounds side by
// side. Preview only. The autopilot plants twelve cases by id: round 1 as in
// c5 (C219 DRIFT, C146 DRIFT, C128 START, C073 MADE, C272 START, C242 DRIFT),
// then round 2 on the SAME six leaves (session 9: 10, 7, 6, 4, 3-9, 2-8):
// C234 UNSURE, C156 AIM, C132 AIM, C084 AIM, C284 MIXED:drift+start, C260
// MIXED:drift+start. Both cards carry the caption "Demo round: shots planted
// by script". So
// the two columns differ in every row: round 1 Made 1, Start 2, Aim 0, Walk 3,
// Two causes 0, No clear cause 0; round 2 Made 0, Start 0, Aim 3, Walk 0, Two
// causes 2, No clear cause 1. Checked:
// - round 1's card has one column and the button "Round 2" (pinched);
// - round 2 deals the same six leaves again; the sixth reveal's button reads "See
//   round" (pinched);
// - the card then has TWO columns, "Round 1" beside "Round 2", each equal to
//   the test's own count of that round's planted labels, read from the drawn
//   Text objects; round 1's column is left of round 2's on screen; every cell
//   and the button inside the frame (margin 0.04), none overlapping;
// - the button reads "Start over"; pinched, it deals round 1's first leave
//   (the 10 pin) with both rounds' counts cleared and the card gone.
// The ordinary "Next leave" presses inside the rounds call the Lens's own
// handler (c5 pinches every one of them); the three card presses are pinches.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head } from "./WimProbe";
import { FrameAudit } from "./WimAudit";
import { OWN_CAPTION, OWN_ROW_LABELS, RoundPlayer, laneMarksLum, ownColumn, ownCounts } from "./WimRound";

const ROUND_1_IDS = ["C219", "C146", "C128", "C073", "C272", "C242"];
const ROUND_2_IDS = ["C234", "C156", "C132", "C084", "C284", "C260"];

@component
export class C5bRoundTwo extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const p = new RoundPlayer(a, "C5b");
    const flow = h.main.flow;
    try {
      flow.startOver();
      await a.frame();
      const laneFull = laneMarksLum(h.main.laneRoot);
      const l1 = await p.playRound(1, ROUND_1_IDS, false);
      await p.pressNext(true); // See round
      await a.frames(3);
      const c1 = p.drawnColumn(0);
      print(`[C5b] round 1 card: column 1 [${c1.join(" | ")}], column 2 [${p.drawnColumn(1).join(" | ")}], button "${p.view.nextText.text}"`);
      p.check("round 1 card: one column = own counts", flow.state.phase === "ROUND_CARD" && c1.join("|") === ownColumn(1, l1).join("|") && p.drawnColumn(1).every((s) => s === ""));
      p.check("round 1 card: the button reads Round 2", p.view.nextText.text === "Round 2");
      p.check("round 1 card: the caption is drawn (scripted round)", p.card.caption.getSceneObject().isEnabledInHierarchy && p.card.caption.text === OWN_CAPTION, p.card.caption.text);
      await p.pressNext(true); // Round 2
      await a.frames(3);
      p.check("Round 2 pressed: the card and its caption are gone", !p.card.isUp() && !p.card.caption.getSceneObject().isEnabledInHierarchy);

      const l2 = await p.playRound(2, ROUND_2_IDS, false);
      const o1 = ownCounts(l1), o2 = ownCounts(l2);
      print(`[C5b] planted round 1 ${l1.join(", ")}; round 2 ${l2.join(", ")}`);
      p.check("the card is not up before See round", !p.card.isUp() && flow.state.phase === "REVEAL");
      await p.pressNext(true); // See round
      await a.frames(3);
      p.checkCardDrawn(2, laneFull, laneMarksLum(h.main.laneRoot));
      const d1 = p.drawnColumn(0), d2 = p.drawnColumn(1);
      const w1 = ownColumn(1, l1), w2 = ownColumn(2, l2);
      print(`[C5b] round 2 card: labels [${p.drawnLabels().join(" | ")}] column 1 [${d1.join(" | ")}] (own [${w1.join(" | ")}]) column 2 [${d2.join(" | ")}] (own [${w2.join(" | ")}]); button "${p.view.nextText.text}"`);
      p.check("round 2 card: row labels word for word", p.drawnLabels().join("|") === OWN_ROW_LABELS.join("|"));
      p.check("round 2 card: round 1 column = own count of round 1's planted labels", d1.join("|") === w1.join("|"), `${d1.join("|")} vs ${w1.join("|")}`);
      p.check("round 2 card: round 2 column = own count of round 2's planted labels", d2.join("|") === w2.join("|"), `${d2.join("|")} vs ${w2.join("|")}`);
      p.check("round 2 card: the two columns differ in every counted row", [1, 3, 4, 5, 6, 7].every((i) => w1[i] !== w2[i]));
      // side by side: on each row, round 1's cell is left of round 2's, same height on screen
      let side = true;
      let sideRows = 0;
      for (let i = 0; i < p.card.cols[0].length; i++) {
        const t1 = p.card.cols[0][i], t2 = p.card.cols[1][i];
        if (!t1.getSceneObject().isEnabledInHierarchy || !t2.getSceneObject().isEnabledInHierarchy) continue;
        const r1 = p.textRect(t1), r2 = p.textRect(t2);
        sideRows++;
        side = side && r1[2] <= r2[0] && Math.abs(r1[1] - r2[1]) < 0.02;
      }
      p.check("round 2 card: round 1 left of round 2 on all 7 rows, level", side && sideRows === 7, String(sideRows));
      p.check("round 2 card: the button reads Start over", p.view.nextText.text === "Start over" && p.view.nextObj.isEnabledInHierarchy, p.view.nextText.text);
      const t1 = flow.tally.counts(1), t2 = flow.tally.counts(2);
      p.check("the Lens's tally = own counts, both rounds", t1.leaves === 6 && t2.leaves === 6 && t1.made === o1.made && t1.walk === o1.walk && t1.start === o1.start && t2.made === o2.made && t2.aim === o2.aim && t2.mixed === o2.mixed && t2.unsure === o2.unsure);

      await p.pressNext(true); // Start over
      await a.frames(3);
      print(`[C5b] after Start over: phase ${flow.state.phase}, round ${flow.state.round} leave ${flow.state.leaveIndex + 1} rh ${flow.state.rhLeave.join("-")}, counts ${flow.tally.counts(1).leaves}/${flow.tally.counts(2).leaves}, card up ${p.card.isUp()}`);
      p.check("Start over: round 1's first leave (10 pin), CHOOSING", flow.state.phase === "CHOOSING" && flow.state.round === 1 && flow.state.leaveIndex === 0 && flow.state.rhLeave.join("-") === "10");
      p.check("Start over: both rounds' counts cleared, the card gone, the rack back", flow.tally.counts(1).leaves === 0 && flow.tally.counts(2).leaves === 0 && !p.card.isUp() && (p.ui.rack as SceneObject).isEnabledInHierarchy);

      print(`[C5b] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL, ${a.cardFrames} on the card); allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C5b] FAIL ${f}`);
      print(`[C5b] checks failed: ${p.bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(p.bad).toBe(0);
    } finally {
      flow.startOver();
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}

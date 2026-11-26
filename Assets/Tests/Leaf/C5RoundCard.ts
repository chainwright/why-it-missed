// c5 (done criterion 5, first half): a round of six and its card. Preview only.
// The autopilot plants six reference cases BY ID on the six leaves of round 1
// (10, 7, 6, 4, 3-9, 2-8; right-hander) and plays them: C219 DRIFT, C146
// DRIFT, C128 START, C073 MADE, C272 START, C242 DRIFT. On the second leave
// "Again" is pinched and a MADE case (C145) rolled: it must not count.
// Checked:
// - each leave is the round's leave, each reveal's label is the case's, each
//   first roll is counted, the Again roll is not;
// - the one button reads "Next leave" on leaves 1-5 and "See round" on the
//   sixth; all presses are pinches by LEAF's simulated hand on the SIK button (LeafHandInteractor);
// - "See round" opens the card: ROUND_CARD, the reveal gone, the rack hidden,
//   nothing else drawn, the lane's marks back to full colour;
// - the card's cells, read from the drawn Text objects, equal the test's OWN
//   count of the planted cases' labels: Made 1 of 6, Start 2, Aim 0, Walk 3,
//   Two causes 0, No clear cause 0 (four different numbers, so a swapped
//   bucket shows); one column only ("Round 1"); the row labels word for word;
// - every cell and the button inside the frame (margin 0.04), none
//   overlapping; cap height 2.4 cm; no score or praise words on the card;
// - the card's button reads "Round 2"; pinched, it deals round 2's first leave
//   (the 10 pin again: session 9, both rounds deal the same six), the card
//   goes, the rack comes back, round 1's counts stay;
// - session 9: the card carries the caption "Demo round: shots planted by
//   script" above the table (the scenario moves the head and plants the cases).
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head } from "./WimProbe";
import { FrameAudit } from "./WimAudit";
import { OWN_ROW_LABELS, RoundPlayer, laneMarksLum, ownColumn, ownCounts } from "./WimRound";

const ROUND_1_IDS = ["C219", "C146", "C128", "C073", "C272", "C242"];
const AGAIN_AT = 1;
const AGAIN_ID = "C145";

@component
export class C5RoundCard extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const p = new RoundPlayer(a, "C5");
    const flow = h.main.flow;
    try {
      flow.startOver();
      await a.frame();
      const laneFull = laneMarksLum(h.main.laneRoot);
      p.check("start: round 1, leave 1, no counts, no card", flow.state.round === 1 && flow.state.leaveIndex === 0 && flow.tally.counts(1).leaves === 0 && !p.card.isUp());
      const labels = await p.playRound(1, ROUND_1_IDS, true, AGAIN_AT, AGAIN_ID);
      const own = ownCounts(labels);
      print(`[C5] planted labels ${labels.join(", ")} -> own counts made ${own.made} start ${own.start} aim ${own.aim} walk ${own.walk} mixed ${own.mixed} unsure ${own.unsure}`);
      p.check("the card is not up before See round", !p.card.isUp() && flow.state.phase === "REVEAL");

      // ---- See round (a pinch by LEAF's simulated hand)
      await p.pressNext(true);
      await a.frames(3);
      p.checkCardDrawn(1, laneFull, laneMarksLum(h.main.laneRoot));
      const col = p.drawnColumn(0), want = ownColumn(1, labels);
      print(`[C5] card labels [${p.drawnLabels().join(" | ")}] round 1 column [${col.join(" | ")}] (own [${want.join(" | ")}]); column 2 [${p.drawnColumn(1).join(" | ")}]`);
      p.check("card: row labels word for word", p.drawnLabels().join("|") === OWN_ROW_LABELS.join("|"), p.drawnLabels().join("|"));
      p.check("card: round 1 column = own count of the planted labels", col.join("|") === want.join("|"), `${col.join("|")} vs ${want.join("|")}`);
      p.check("card: no round 2 column yet", p.drawnColumn(1).every((s) => s === ""));
      const copy = p.drawnLabels().concat(col).join(" ") + " " + p.view.nextText.text + " " + p.card.caption.text;
      p.check("card: no score or praise words", !/score|point|great|good|nice|well|bravo|perfect|awesome|%|!/i.test(copy), copy);
      p.check("card: the button reads Round 2", p.view.nextText.text === "Round 2" && p.view.nextObj.isEnabledInHierarchy, p.view.nextText.text);
      const t = flow.tally.counts(1);
      p.check("the Lens's tally = own counts", t.leaves === 6 && t.made === own.made && t.start === own.start && t.aim === own.aim && t.walk === own.walk && t.mixed === own.mixed && t.unsure === own.unsure);

      // ---- Round 2 (a pinch by LEAF's simulated hand)
      await p.pressNext(true);
      await a.frames(3);
      print(`[C5] after Round 2: phase ${flow.state.phase}, round ${flow.state.round} leave ${flow.state.leaveIndex + 1} rh ${flow.state.rhLeave.join("-")}, card up ${p.card.isUp()}, rack ${(p.ui.rack as SceneObject).isEnabledInHierarchy}, button "${p.view.nextText.text}" shown ${p.view.nextObj.isEnabledInHierarchy}`);
      p.check("Round 2: round 2's first leave (the 10 pin again), CHOOSING", flow.state.phase === "CHOOSING" && flow.state.round === 2 && flow.state.leaveIndex === 0 && flow.state.rhLeave.join("-") === "10", flow.state.rhLeave.join("-"));
      p.check("Round 2: the card is gone, the rack is back, no button", !p.card.isUp() && !p.card.root.enabled && (p.ui.rack as SceneObject).isEnabledInHierarchy && !p.view.nextObj.isEnabledInHierarchy);
      p.check("Round 2: round 1's counts stay, round 2 empty", flow.tally.counts(1).leaves === 6 && flow.tally.counts(2).leaves === 0);

      print(`[C5] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL, ${a.cardFrames} on the card); allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C5] FAIL ${f}`);
      print(`[C5] checks failed: ${p.bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(p.bad).toBe(0);
    } finally {
      flow.startOver();
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}

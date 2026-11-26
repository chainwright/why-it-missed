// s9 (stills only, not a criterion): plays round 1 and round 2 by planted
// case ids and HOLDS the sixth reveal of round 1 ("See round" on the button),
// the round card after round 1, and the round card after round 2 (two rounds
// side by side), so the preview panel can be captured. Prints "[S9] HOLD
// <what>" when a hold starts and "[S9] END <what>" when it ends. Preview only.
// It checks nothing beyond reaching each card.
// Round 1: 10 pin C219 DRIFT, 7 pin C145 MADE, 6 pin C121 MADE, 4 pin C080
// START, 3-9 C265 MADE, 2-8 C242 DRIFT -> Made 3 of 6, Start 1, Walk 2.
// Round 2 (session 9: the same six leaves): 10 pin C217 MADE, 7 pin C145 MADE,
// 6 pin C121 MADE, 4 pin C073 MADE, 3-9 C265 MADE, 2-8 C252 AIM -> Made 5 of
// 6, Aim 1. Every shot is planted by case id and walked by this script, and
// the card says so: "Demo round: shots planted by script".
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head, leafBanner } from "./WimProbe";
import { FrameAudit } from "./WimAudit";
import { RoundPlayer } from "./WimRound";

const ROUND_1_IDS = ["C219", "C145", "C121", "C080", "C265", "C242"];
const ROUND_2_IDS = ["C217", "C145", "C121", "C073", "C265", "C252"];
/** run_leaf_scenario blocks the caller for about a minute; round 1 takes about 55 s, so every hold starts after it */
const HOLD_S = 40;

@component
export class S9RoundStills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const p = new RoundPlayer(a, "S9");
    const flow = h.main.flow;
    let cards = 0;
    const hold = async (what: string): Promise<void> => {
      print(`[S9] HOLD ${what}`);
      await a.hold(HOLD_S);
      print(`[S9] END ${what}`);
    };
    // session 9: captures show the Lens only (LEAF's own "RUNS: ..." overlay is off while views are held)
    print(`[S9] LEAF overlay off for the captures: ${leafBanner(false)} object(s)`);
    try {
      flow.startOver();
      await a.frame();
      await p.playRound(1, ROUND_1_IDS, false);
      await hold("sixth-reveal-see-round");
      await p.pressNext(true);
      await a.frames(3);
      if (flow.state.phase === "ROUND_CARD") cards++;
      await hold("card-round-1");
      await p.pressNext(true);
      await a.frames(3);
      await p.playRound(2, ROUND_2_IDS, false);
      await p.pressNext(true);
      await a.frames(3);
      if (flow.state.phase === "ROUND_CARD") cards++;
      await hold("card-round-1-and-2");
      expect(cards).toBe(2);
    } finally {
      flow.startOver();
      flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}

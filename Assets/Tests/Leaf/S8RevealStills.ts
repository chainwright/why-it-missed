// s8 (stills only, not a criterion): drives three planted cases to the
// reveal and HOLDS each for HOLD_S seconds at the foul-line look (pitch -28,
// the autopilot's heading) so the preview panel can be captured. Prints
// "[S8] HOLD <id> <label>" when a hold starts and "[S8] END <id>" when it ends.
// Preview only. It checks nothing beyond reaching the reveal.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head } from "./WimProbe";
import { FrameAudit } from "./WimAudit";
import { driveCase } from "./WimDrive";

const STILLS = ["C219", "C217", "C284"];
const HOLD_S = 45;
/** the first hold is longer: run_leaf_scenario blocks the caller for about a minute, so the first reveal must outlast it */
const FIRST_HOLD_S = 100;

@component
export class S8RevealStills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    let reached = 0;
    try {
      for (const id of STILLS) {
        await driveCase(a, id);
        const roll = h.main.flow.roll;
        if (h.main.flow.state.phase === "REVEAL") reached++;
        print(`[S8] HOLD ${id} ${roll ? roll.label : "?"} "${roll ? roll.sentence : ""}"`);
        await a.hold(id === STILLS[0] ? FIRST_HOLD_S : HOLD_S);
        print(`[S8] END ${id}`);
      }
      expect(reached).toBe(STILLS.length);
    } finally {
      h.main.flow.plantLeave([10], "R");
      h.release();
    }
  }
}

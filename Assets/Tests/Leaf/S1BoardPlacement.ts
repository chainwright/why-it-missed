// S1 (Day-1 unknown 1): put the head on 10 chosen boards, 430 cm behind the
// foul line, eyes 150 cm up, looking 28 deg down the lane; read
// WhyItMissedMain.state.boardUnderFoot. Pass: every reading within half a
// board of the target. Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, fmt, xOfBoard } from "./WimProbe";

const TARGETS = [31, 29.5, 28, 26, 14.5, 16, 17.5, 20, 5, 35];

@component
export class S1BoardPlacement extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    let worst = 0;
    try {
      for (const b of TARGETS) {
        await h.go(xOfBoard(b), EYE_CM, 430, 0, -28);
        const read = h.state.boardUnderFoot;
        const err = read - b;
        worst = Math.max(worst, Math.abs(err));
        print(`[S1] target ${b} read ${fmt(read)} err ${fmt(err)} boards; camLocal y ${fmt(h.state.camLocal.y, 1)} z ${fmt(h.state.camLocal.z, 1)}`);
        expect(Math.abs(err) < 0.5).toBe(true);
      }
      print(`[S1] worst |err| ${fmt(worst)} boards over ${TARGETS.length} targets (limit 0.5)`);
    } finally {
      h.release();
    }
  }
}

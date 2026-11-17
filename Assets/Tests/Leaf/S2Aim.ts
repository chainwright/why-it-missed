// S2 (Day-1 unknown 2): from stands on board 31 and 14.5 (430 cm behind the
// foul line), turn the head to 10 target boards at the arrows (15 ft) and
// read WhyItMissedMain.state.aimBoardAtArrows. Pitch 28 deg down (the
// reading is floor-projected, so pitch must not matter). Pass: every reading
// within half a board of the target. Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, fmt, xOfBoard, yawToBoardAtArrows } from "./WimProbe";

const STANDS = [31, 14.5];
const AIMS = [20, 15, 10, 25, 30, 5, 35, 17.5, 22.5, 12];

@component
export class S2Aim extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    let worst = 0;
    try {
      for (const s of STANDS) {
        const xs = xOfBoard(s);
        for (const t of AIMS) {
          const yaw = yawToBoardAtArrows(xs, 430, t);
          await h.go(xs, EYE_CM, 430, yaw, -28);
          const read = h.state.aimBoardAtArrows;
          const err = read - t;
          worst = Math.max(worst, Math.abs(err));
          const perBoard = yawToBoardAtArrows(xs, 430, t + 0.5) - yawToBoardAtArrows(xs, 430, t - 0.5);
          print(`[S2] stand ${s} aim ${t} yaw ${fmt(yaw, 3)} deg read ${fmt(read)} err ${fmt(err)} boards; 1 board here = ${fmt(Math.abs(perBoard), 4)} deg`);
          expect(Math.abs(err) < 0.5).toBe(true);
        }
      }
      print(`[S2] worst |err| ${fmt(worst)} boards over ${STANDS.length * AIMS.length} aims (limit 0.5)`);
    } finally {
      h.release();
    }
  }
}

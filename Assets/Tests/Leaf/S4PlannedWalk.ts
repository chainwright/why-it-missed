// S4 (Day-1 unknown 4): a planned straight walk with planted drift. Stand on
// board 31, 430 cm behind the foul line, then walk to the foul line in 2.0 s
// of Lens time, drifting linearly to board 34 (3 boards). Read
// WhyItMissedMain.state at the start (standing still) and on the first frame
// at the foul line (distanceToFoulLine <= 0). Pass: start 31 and foul 34,
// each within half a board, so the drift reads 3 +- 1. Also reports frame
// steps during the walk (Day-1 unknown 9, smoothness). Preview only.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { EYE_CM, Head, fmt, xOfBoard } from "./WimProbe";

const START = 31;
const END = 34;
const WALK_S = 2.0;

@component
export class S4PlannedWalk extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    try {
      const x0 = xOfBoard(START);
      const x1 = xOfBoard(END);
      await h.go(x0, EYE_CM, 430, 0, -28, 3);
      const startRead = h.state.boardUnderFoot;
      const tStart = h.state.time;
      let foulRead = NaN;
      let frames = 0;
      let maxDt = 0;
      let maxStep = 0;
      let prevT = tStart;
      let prevZ = 430;
      for (let i = 0; i < 600; i++) {
        const f = h.state.frame;
        const u = Math.min(1, (h.state.time - tStart) / WALK_S);
        h.set(x0 + (x1 - x0) * u, EYE_CM, 430 * (1 - u), 0, -28);
        for (let k = 0; k < 20 && h.state.frame === f; k++) await nextFrame();
        frames++;
        maxDt = Math.max(maxDt, h.state.time - prevT);
        maxStep = Math.max(maxStep, Math.abs(prevZ - h.state.camLocal.z));
        prevT = h.state.time;
        prevZ = h.state.camLocal.z;
        if (h.state.distanceToFoulLine <= 1e-6) {
          foulRead = h.state.boardUnderFoot;
          break;
        }
      }
      const drift = foulRead - startRead;
      print(`[S4] start ${fmt(startRead)} (plan ${START}), foul ${fmt(foulRead)} (plan ${END}), drift ${fmt(drift)} boards; walk ${fmt(prevT - tStart, 3)} s Lens time in ${frames} frames, max dt ${fmt(maxDt * 1000, 1)} ms, max step ${fmt(maxStep, 1)} cm`);
      expect(Math.abs(startRead - START) < 0.5).toBe(true);
      expect(Math.abs(foulRead - END) < 0.5).toBe(true);
    } finally {
      h.release();
    }
  }
}

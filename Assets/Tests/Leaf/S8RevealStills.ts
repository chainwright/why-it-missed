// s8 (stills only, not a criterion): drives four planted cases to the
// reveal and HOLDS each for HOLD_S seconds at the foul-line look (pitch -28,
// the autopilot's heading) so the preview panel can be captured. Prints
// "[S8] HOLD <id> <label>" when a hold starts and "[S8] END <id>" when it ends.
// Preview only. It checks nothing beyond reaching the reveal.
// Session 7: it also prints, per hold, where to sample each mark in the still
// ("[S8] PX <id> <spot> u v", normalized screen, top-left origin): the five
// marks, a lane dot (board 14), an arrow (board 10) and bare wood, so the
// grey levels in devpost/visual/d4/README.md are measured at known spots.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { Head, leafBanner } from "./WimProbe";
import { FrameAudit } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { ARROWS_DIST_CM, ARROW_LEN_CM, BOARD_W_CM, LANE_DOTS_DIST_CM, boardToX } from "../../Scripts/Lane/LaneLayout";
import { RING_LINE_BOARDS, TICK_LINE_CM } from "../../Scripts/Reveal/RevealLayout";

// C219 drift (aim on target: the ring around the dot), C141 drift with a start 1 board off (a steady amber
// strip and tick: they are not the named part, so they do not pulse), C217 made, C284 two causes
const STILLS = ["C219", "C141", "C217", "C284"];
const HOLD_S = 40;
/** the first hold is longer: run_leaf_scenario blocks the caller for about a minute, so the first reveal must outlast it */
const FIRST_HOLD_S = 100;

@component
export class S8RevealStills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    let reached = 0;
    // session 9: captures show the Lens only (LEAF's own "RUNS: ..." overlay is off while views are held)
    print(`[S8] LEAF overlay off for the captures: ${leafBanner(false)} object(s)`);
    try {
      for (const id of STILLS) {
        await driveCase(a, id);
        const roll = h.main.flow.roll;
        if (h.main.flow.state.phase === "REVEAL") reached++;
        print(`[S8] HOLD ${id} ${roll ? roll.label : "?"} "${roll ? roll.sentence : ""}"`);
        const px = (spot: string, x: number, z: number): void => {
          const q = h.screen(x, 0.15, z);
          print(`[S8] PX ${id} ${spot} ${q.u.toFixed(4)} ${q.v.toFixed(4)}`);
        };
        const view = (WimUI.instance as WimUI).reveal;
        if (view) {
          for (const v of view.marks) {
            const m = v.mark;
            const tint = (m.amber ? "amber" : "green") + (m.glow ? "-glow" : "");
            if (m.kind === "tick") px(`tick:${tint}`, m.x - m.w / 2 + TICK_LINE_CM / 2, m.z);
            else if (m.kind === "ring") px(`ring:${tint}`, m.x + m.w / 2 - (RING_LINE_BOARDS * BOARD_W_CM) / 2, m.z);
            else px(`${m.kind}:${tint}`, m.x, m.z);
          }
        }
        px("lane-dot", boardToX(14, "R"), -LANE_DOTS_DIST_CM);
        px("arrow", boardToX(10, "R"), -(ARROWS_DIST_CM - ARROW_LEN_CM * 0.7));
        px("wood", boardToX(23, "R"), -300);
        await a.hold(id === STILLS[0] ? FIRST_HOLD_S : HOLD_S);
        print(`[S8] END ${id}`);
      }
      expect(reached).toBe(STILLS.length);
    } finally {
      h.main.flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}

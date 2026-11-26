// s10 (stills only, not a criterion; session 8, the day-7 visual pass): holds
// seven views for the preview panel to be captured, each with the head set at
// a stated pose. Prints "[S10] HOLD <name> ..." when a hold starts,
// "[S10] PX <name> <spot> u v" for the spots whose pixels the README samples,
// and "[S10] END <name>" when it ends. Preview only. It checks only that each
// state was reached (and, since session 9, that the choosing view really
// stays unlocked with its hint up for the whole hold).
//   1 setup        Setup at the start pose, level look
//   2 choosing     the 10 pin, start pose on board 31, 28 deg down (rack, lane, splice)
//   3 drift        C219 reveal from the foul line, 28 deg down
//   4 offview      the same reveal, head turned 40 deg to the right: the arrow
//   5 mixed        C284 reveal (two causes)
//   6 made         C217
// (The round card's stills are s9-round-stills.)
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, leafBanner } from "./WimProbe";
import { FrameAudit, camLocal, ownX } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { ARROWS_DIST_CM, ARROW_LEN_CM, BOARD_W_CM, LANE_DOTS_DIST_CM, boardToX } from "../../Scripts/Lane/LaneLayout";
import { RING_LINE_BOARDS, TICK_LINE_CM } from "../../Scripts/Reveal/RevealLayout";
import { SPLICE_NEAR_CM } from "../../Scripts/Lane/LaneMeshes";

const HOLD_S = 45;
/** the first hold is longer: run_leaf_scenario can block the caller for about a minute */
const FIRST_HOLD_S = 100;

@component
export class S10D7Stills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const main = h.main;
    const flow = main.flow;
    const ui = WimUI.instance as WimUI;
    let reached = 0;
    let first = true;
    const hold = async (name: string, note: string): Promise<void> => {
      print(`[S10] HOLD ${name} ${note}`);
      await a.hold(first ? FIRST_HOLD_S : HOLD_S);
      first = false;
      print(`[S10] END ${name}`);
    };
    const px = (name: string, spot: string, x: number, z: number, y: number = 0.15): void => {
      const q = h.screen(x, y, z);
      print(`[S10] PX ${name} ${spot} ${q.u.toFixed(4)} ${q.v.toFixed(4)}`);
    };
    const lanePx = (name: string): void => {
      px(name, "lane-dot", boardToX(14, "R"), -LANE_DOTS_DIST_CM);
      px(name, "arrow", boardToX(10, "R"), -(ARROWS_DIST_CM - ARROW_LEN_CM * 0.7));
      px(name, "maple", boardToX(23, "R"), -300);
      px(name, "pine", boardToX(23, "R"), -(SPLICE_NEAR_CM + 120));
      px(name, "board-line", boardToX(22.5, "R"), -300);
    };
    const marksPx = (name: string): void => {
      const view = ui.reveal;
      if (!view) return;
      for (const v of view.marks) {
        const m = v.mark;
        const tint = (m.amber ? "amber" : "green") + (m.glow ? "-glow" : "");
        if (m.kind === "tick") px(name, `tick:${tint}`, m.x - m.w / 2 + TICK_LINE_CM / 2, m.z);
        else if (m.kind === "ring") px(name, `ring:${tint}`, m.x + m.w / 2 - (RING_LINE_BOARDS * BOARD_W_CM) / 2, m.z);
        else px(name, `${m.kind}:${tint}`, m.x, m.z);
      }
    };
    // session 9: captures show the Lens only (LEAF's own "RUNS: ..." overlay is off while views are held)
    print(`[S10] LEAF overlay off for the captures: ${leafBanner(false)} object(s)`);
    try {
      // 1 setup
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      flow.openSetup();
      await h.go(ownX(20, "R"), EYE_CM, 430, 0, 0, 2);
      await a.frames(4);
      if (flow.state.phase === "SETUP" && ui.setup && ui.setup.isUp()) reached++;
      await hold("setup", "start pose (board 20, 430 cm back), level look");
      // 2 choosing
      main.startRound();
      await h.go(ownX(31, "R"), EYE_CM, 430, 0, -28, 2);
      await a.frames(4);
      if (flow.state.phase === "CHOOSING") reached++;
      lanePx("choosing");
      // hold just under the dwell: step 2 cm every 0.3 s so nothing locks (0.6 s until session 11: on 26 Nov 2026
      // 10:21 one 0.6 s step of the last second ran past 1.0 s on a long frame and the Lens locked 0.1 s before
      // the hold ended; the scenario FAILED 6 of 7). The first step comes at once (k = 1):
      // session 9 found this hold had been LOCKING (the head had already stood still through the frames above,
      // and the first pose of the loop was the same one), so the "choosing" still of day 7 showed a locked Lens.
      print(`[S10] HOLD choosing board 31, 430 cm back, 28 deg down`);
      const t0 = h.state.time;
      let k = 1;
      let stayedChoosing = true;
      while (h.state.time - t0 < HOLD_S) {
        await h.go(ownX(31, "R") + (k % 2) * 2, EYE_CM, 430, 0, -28, 0);
        await a.hold(0.3);
        stayedChoosing = stayedChoosing && flow.state.phase === "CHOOSING" && !!ui.hint && ui.hint.getSceneObject().isEnabledInHierarchy;
        k++;
      }
      print(`[S10] END choosing (still choosing with the hint up through the whole hold: ${stayedChoosing})`);
      if (stayedChoosing) reached++;
      // 3 drift, 4 off-view
      await driveCase(a, "C219");
      if (flow.state.phase === "REVEAL") reached++;
      marksPx("drift");
      lanePx("drift");
      await hold("drift", `C219 ${flow.roll ? flow.roll.label : "?"} from the foul line, 28 deg down`);
      const c = camLocal(h);
      const yaw0 = h.state.yawDeg;
      await h.go(c.x, EYE_CM, c.z, yaw0 + 40, -28, 2);
      await a.frames(4);
      if (ui.offArrow && ui.offArrow.isEnabledInHierarchy) reached++;
      const ap = ui.offArrow ? ui.offArrow.getTransform().getWorldPosition().sub(h.laneOrigin()) : new vec3(0, 0, 0);
      const aq = h.screen(ap.x, ap.y, ap.z);
      print(`[S10] PX offview arrow ${aq.u.toFixed(4)} ${aq.v.toFixed(4)}`);
      await hold("offview", "the same reveal, head turned 40 deg right");
      await h.go(c.x, EYE_CM, c.z, yaw0, -28, 2);
      // 5 mixed
      await driveCase(a, "C284");
      if (flow.state.phase === "REVEAL") reached++;
      marksPx("mixed");
      lanePx("mixed");
      await hold("mixed", `C284 ${flow.roll ? flow.roll.label : "?"}`);
      // 6 made
      await driveCase(a, "C217");
      if (flow.state.phase === "REVEAL") reached++;
      lanePx("made");
      await hold("made", `C217 ${flow.roll ? flow.roll.label : "?"}`);
      expect(reached).toBe(7);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}

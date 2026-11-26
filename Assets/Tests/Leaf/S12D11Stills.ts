// s12 (stills only, not a criterion; session 11, the stand-in centre and the retaken reveal stills): holds
// seven views for the preview panel to be captured, each with the head set at a stated pose. Prints
// "[S12] HOLD <name> ..." when a hold starts, "[S12] PX <name> <spot> u v in|out" for the spots whose pixels
// the README samples, "[S12] VIEW <name> ..." with what the Lens shows, and "[S12] END <name>". Preview only;
// LEAF's own overlay is off while views are held. It checks only that each state was reached.
//   1 centre     choosing the 10 pin, seen from behind the settee (1,000 cm behind the foul line), 10 deg down
//   2 choosing   choosing the 10 pin from the stand (board 31, 430 cm back), 20 deg down
//   3 ghost20    C219 (10 pin, walk drifted 3) from the foul line, 20 deg down
//   4 drift28    the same reveal, 28 deg down            (retake of d9/03)
//   5 offview    the same reveal, head 40 deg right      (retake of d9/04: the arrow now points to the pin)
//   6 level      the same reveal, 5 deg down: the pin in view, the arrow points down to the named mark
//   7 mixed28    C284 (3-9, two causes), 28 deg down     (retake of d9/05)
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, leafBanner } from "./WimProbe";
import { FrameAudit, camLocal, ownX } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { pinPos } from "../../Scripts/Lane/LaneLayout";

// 70 s + 6 x 45 s of holds and three drives: inside LEAF's 600 s limit per scenario
const HOLD_S = 45;
const FIRST_HOLD_S = 70;

@component
export class S12D11Stills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const main = h.main;
    const flow = main.flow;
    const ui = WimUI.instance as WimUI;
    let reached = 0;
    let first = true;
    const px = (name: string, spot: string, x: number, y: number, z: number): void => {
      const q = h.screen(x, y, z);
      print(`[S12] PX ${name} ${spot} ${q.u.toFixed(4)} ${q.v.toFixed(4)} ${q.inside ? "in" : "out"}`);
    };
    /** where the centre's parts and the lane's own things are in this view (lane-local points, own numbers) */
    const scenery = (name: string): void => {
      px(name, "masking-unit", 0, 150, -1788.8);
      px(name, "masking-trim", 0, 63, -1788.8);
      px(name, "pit", 30, 30, -1950.6);
      px(name, "neighbour-pine-right", 170.18, 0, -900);
      px(name, "neighbour-pine-left", -170.18, 0, -900);
      px(name, "neighbour-maple-right", 170.18, 0, -300);
      px(name, "neighbour-headpin-right", 170.18, 19, -1828.8);
      px(name, "cap-right", 85.09, 4, -300);
      px(name, "return-hood-top", 85.09, 62, 75);
      px(name, "return-rack-top", 72, 40, 230);
      px(name, "return-ball", 85.09, 50.8, 205);
      px(name, "carpet", -200, 0, 720);
      px(name, "settee-seat", -150, 42, 630);
      px(name, "settee-back", -150, 64, 665);
      px(name, "own-maple", 8, 0, -300);
      px(name, "own-pine", 8, 0, -700);
      px(name, "own-approach", 8, 0, 200);
    };
    const reveal = (name: string): void => {
      const v = ui.reveal;
      if (!v) return;
      for (const p of v.paths) {
        const k = p.piece;
        px(name, `path:${k.name.replace(/ /g, "-")}`, (k.x0 + k.x1) / 2, 0.12, -(k.d0 + k.d1) / 2);
      }
      for (const m of v.marks) px(name, `mark:${m.mark.kind}:${m.mark.amber ? "amber" : "green"}`, m.mark.kind === "tick" ? m.mark.x - m.mark.w / 2 + 0.45 : m.mark.kind === "ring" ? m.mark.x + m.mark.w / 2 - 0.8 : m.mark.x, 0.15, m.mark.z);
      const standing = flow.roll ? flow.roll.standing : [];
      for (const p of standing) {
        const q = pinPos(p);
        px(name, `pin-${p}-base`, q.x, 0, q.z);
        px(name, `pin-${p}-top`, q.x, 38.1, q.z);
      }
      const arrow = ui.offArrow as SceneObject;
      if (arrow.isEnabledInHierarchy) {
        const ap = arrow.getTransform().getWorldPosition().sub(h.laneOrigin());
        px(name, "off-view-arrow", ap.x, ap.y, ap.z);
      }
      print(`[S12] VIEW ${name}: pitch ${h.state.pitchDeg.toFixed(1)} yaw ${h.state.yawDeg.toFixed(1)}, ${v.paths.length} line pieces, ${v.marks.length} marks, standing [${standing.join(",")}], arrow ${arrow.isEnabledInHierarchy ? "up, pointing to the " + main.off.what : "down"}, tag "${(ui.tag as Text).text.replace(/\n/g, " ")}", sentence "${v.sentence.text.replace(/\n/g, " / ")}"`);
    };
    const hold = async (name: string, note: string): Promise<void> => {
      print(`[S12] HOLD ${name} ${note}`);
      await a.hold(first ? FIRST_HOLD_S : HOLD_S);
      first = false;
      print(`[S12] END ${name}`);
    };
    /** hold a choosing view without locking: step 2 cm every 0.3 s (a head that stands still for 1 s locks) */
    const holdChoosing = async (name: string, note: string, x: number, z: number, yaw: number, pitch: number): Promise<boolean> => {
      await h.go(x, EYE_CM, z, yaw, pitch, 2);
      await a.frames(4);
      scenery(name);
      print(`[S12] VIEW ${name}: phase ${flow.state.phase}, leave ${flow.state.leaveName}, pitch ${pitch} yaw ${yaw}, tag "${(ui.tag as Text).text.replace(/\n/g, " ")}"`);
      print(`[S12] HOLD ${name} ${note}`);
      const t0 = h.state.time;
      let k = 1;
      let stayed = true;
      const secs = first ? FIRST_HOLD_S : HOLD_S;
      first = false;
      while (h.state.time - t0 < secs) {
        await h.go(x + (k % 2) * 2, EYE_CM, z, yaw, pitch, 0);
        await a.hold(0.3);
        stayed = stayed && flow.state.phase === "CHOOSING";
        k++;
      }
      print(`[S12] END ${name} (still choosing through the whole hold: ${stayed})`);
      return stayed;
    };
    const look = async (yaw: number, pitch: number): Promise<void> => {
      const c = camLocal(h);
      await h.go(c.x, EYE_CM, c.z, yaw, pitch, 2);
      await a.frames(4);
    };
    print(`[S12] LEAF overlay off for the captures: ${leafBanner(false)} object(s)`);
    try {
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      main.startRound();
      // 1, 2: choosing, nothing of the system drawn
      if (await holdChoosing("centre", "choosing the 10 pin, from behind the settee (1,000 cm behind the foul line, 20 cm right of the centre line), turned 4 deg left, 10 deg down", 20, 1000, -4, -10)) reached++;
      if (await holdChoosing("choosing", "choosing the 10 pin from the stand: board 31, 430 cm back, 20 deg down", ownX(31, "R"), 430, 0, -20)) reached++;
      // 3..6: C219
      await driveCase(a, "C219");
      const yaw0 = h.state.yawDeg;
      const shots: [string, number, number, string][] = [
        ["ghost20", 0, -20, "C219 from the foul line, 20 deg down"],
        ["drift28", 0, -28, "the same reveal, 28 deg down"],
        ["offview", 40, -28, "the same reveal, head turned 40 deg right, 28 deg down"],
        ["level", 0, -5, "the same reveal, 5 deg down"],
      ];
      for (const [name, dyaw, pitch, note] of shots) {
        await look(yaw0 + dyaw, pitch);
        if (flow.state.phase === "REVEAL") reached++;
        scenery(name);
        reveal(name);
        await hold(name, `C219 ${flow.roll ? flow.roll.label : "?"}: ${note}`);
      }
      // 7: C284
      await driveCase(a, "C284");
      await look(h.state.yawDeg, -28);
      if (flow.state.phase === "REVEAL") reached++;
      scenery("mixed28");
      reveal("mixed28");
      await hold("mixed28", `C284 ${flow.roll ? flow.roll.label : "?"}: 3-9, two causes, from the foul line, 28 deg down`);
      expect(reached).toBe(7);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}

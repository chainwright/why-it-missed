// s11 (stills only, not a criterion; session 10, the ghost line): holds seven views for the preview panel
// to be captured, each with the head set at a stated pose. Prints "[S11] HOLD <name> ..." when a hold
// starts, "[S11] PX <name> <spot> u v" for the spots whose pixels the README samples and
// "[S11] VIEW <name> ..." with what is inside the frame, and "[S11] END <name>" when it ends. Preview
// only; LEAF's own overlay is off while views are held. It checks only that each state was reached.
//   1 ghost20   C219 (10 pin, walk drifted 3) from the foul line, 20 deg down: pin, arrows, marks, both lines
//   2 ghost28   the same reveal, 28 deg down (the scripted look)
//   3 aim20     C231 (aim 2 boards off), 20 deg down
//   4 mixed20   C284 (3-9, two causes), 20 deg down
//   5 left20    C603 (left-hander's 7 pin), 20 deg down
//   6 edge20    C127 (6 pin: the ball's line ends at the lane's edge before the pin), 20 deg down
//   7 made20    C217 (made: no lines, no marks), 20 deg down
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, leafBanner } from "./WimProbe";
import { FrameAudit, camLocal } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { pinPos } from "../../Scripts/Lane/LaneLayout";

// Seven holds must fit LEAF's 600 s limit per scenario with the drives between them: the first take of this
// scenario held 130 s + 6 x 70 s and was cut by that limit after the seventh capture ("timed out after 600s").
const HOLD_S = 40;
/** the first hold is a little longer: the capture starts only once the hold's line is seen in the log */
const FIRST_HOLD_S = 60;

@component
export class S11D10Stills extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const flow = h.main.flow;
    const ui = WimUI.instance as WimUI;
    let reached = 0;
    let first = true;
    const hold = async (name: string, note: string): Promise<void> => {
      print(`[S11] HOLD ${name} ${note}`);
      await a.hold(first ? FIRST_HOLD_S : HOLD_S);
      first = false;
      print(`[S11] END ${name}`);
    };
    const px = (name: string, spot: string, x: number, z: number, y: number = 0.15): void => {
      const q = h.screen(x, y, z);
      print(`[S11] PX ${name} ${spot} ${q.u.toFixed(4)} ${q.v.toFixed(4)} ${q.inside ? "in" : "out"}`);
    };
    /** where things are in this view: the lines' pieces (their middles), the marks, the standing pins */
    const view = (name: string): void => {
      const v = ui.reveal;
      if (!v) return;
      for (const p of v.paths) {
        const k = p.piece;
        px(name, `path:${k.name.replace(/ /g, "-")}`, (k.x0 + k.x1) / 2, -(k.d0 + k.d1) / 2, 0.12);
        if (k.piece === "Far") px(name, `path-end:${k.who}`, k.x1, -k.d1, 0.12);
      }
      for (const m of v.marks) px(name, `mark:${m.mark.kind}:${m.mark.amber ? "amber" : "green"}`, m.mark.kind === "tick" ? m.mark.x - m.mark.w / 2 + 0.45 : m.mark.kind === "ring" ? m.mark.x + m.mark.w / 2 - 0.8 : m.mark.x, m.mark.z);
      const standing = flow.roll ? flow.roll.standing : [];
      for (const p of standing) {
        const q = pinPos(p);
        px(name, `pin-${p}-base`, q.x, q.z, 0);
        px(name, `pin-${p}-top`, q.x, q.z, 38.1);
      }
      print(`[S11] VIEW ${name}: pitch ${h.state.pitchDeg.toFixed(1)}, ${v.paths.length} line pieces, ${v.marks.length} marks, ${v.labels.length} labels, standing [${standing.join(",")}], sentence "${v.sentence.text.replace(/\n/g, " / ")}" at ${v.capCm.toFixed(2)} cm`);
    };
    const look = async (pitch: number): Promise<void> => {
      const c = camLocal(h);
      await h.go(c.x, EYE_CM, c.z, h.state.yawDeg, pitch, 2);
      await a.frames(4);
    };
    print(`[S11] LEAF overlay off for the captures: ${leafBanner(false)} object(s)`);
    try {
      h.main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      h.main.startRound();
      const shots: [string, string, number, string][] = [
        ["ghost20", "C219", -20, "10 pin, walk drifted 3 boards, from the foul line, 20 deg down"],
        ["ghost28", "", -28, "the same reveal, 28 deg down"],
        ["aim20", "C231", -20, "10 pin, aim 2 boards off, 20 deg down"],
        ["mixed20", "C284", -20, "3-9, two causes, 20 deg down"],
        ["left20", "C603", -20, "left-hander's 7 pin, walk drifted 3 boards, 20 deg down"],
        ["edge20", "C127", -20, "6 pin, the ball's line leaves the lane before the pin, 20 deg down"],
        ["made20", "C217", -20, "10 pin made: no lines, no marks, 20 deg down"],
      ];
      for (const [name, id, pitch, note] of shots) {
        if (id !== "") await driveCase(a, id);
        await look(pitch);
        if (flow.state.phase === "REVEAL") reached++;
        view(name);
        await hold(name, `${id === "" ? "(same)" : id} ${flow.roll ? flow.roll.label : "?"}: ${note}`);
      }
      expect(reached).toBe(shots.length);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
      leafBanner(true);
    }
  }
}

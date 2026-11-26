// c7 (session 8; the brief's "if something needs attention out of view"): the
// off-view arrow and its one chime. Preview only. Case C219 (a miss: DRIFT) is
// driven to the reveal at the foul line, then the head is turned. Checked from
// the drawn object, with the test's OWN projection (the Lens camera's
// worldSpaceToScreenSpace), not the Lens's layout module:
// - looking down the lane at the reveal (28 deg down): the dots row is in the
//   frame, no arrow, no chime;
// - head turned 40 deg right: the dots-row target is outside the frame, the
//   arrow is drawn, inside the frame near its LEFT edge, pointing left and
//   down toward the target (its direction equals the own screen direction to
//   the target within 3 deg), about 4.5 cm long at 100 cm; the chime played
//   once;
// - back to the lane: the arrow goes (it stays up to 2 deg inside the edge);
// - away again (40 deg left, then level, then straight behind): the arrow
//   returns each time on the target's side; the chime does NOT play again in
//   the same reveal;
// - Again, then a new roll: the count starts over (one more chime when the
//   head turns away in the new reveal);
// - a make (C217): looking away draws no arrow and plays no chime;
// - before the roll (CHOOSING, LOCKED, ROLLING), looking away: no arrow (the
//   frame audit's allow-list has no arrow in it).
// Session 11: WHAT it points to. The arrow is up while the mark the sentence
// names is outside the view. If the standing pin (where the two lines end) is
// outside too, the whole reveal is off-view and the arrow points to the pin;
// otherwise to the named mark: the dots row for a start or a walk, the dot at
// the arrows for an aim (C231). The chime plays from the thing the arrow
// first points to. Own targets: the 10 pin from the brief's numbers (18 in
// right of the centre line, three rows of 10.39 in behind the head pin at
// 60 ft, half of its 15 in up).
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { ARROWS_CM, DOTS_ROW_CM, EYE_CM, HEAD_PIN_CM, PIN_H_CM, Head, fmt } from "./WimProbe";
import { FrameAudit, camLocal, ownX } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";

const R2D = 180 / Math.PI;
/** own: the 10 pin's centre, lane-local cm */
const PIN10 = { x: 18 * 2.54, y: PIN_H_CM / 2, z: -(HEAD_PIN_CM + 3 * 10.39 * 2.54) };

@component
export class C7OffView extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = WimUI.instance as WimUI;
    const main = h.main;
    const flow = main.flow;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C7] FAIL ${name} ${d}`);
      }
    };
    const arrow = ui.offArrow as SceneObject;
    const up = (): boolean => arrow.isEnabledInHierarchy;
    // own: the target (dots row, mid-way between the start and foul boards) and its screen point
    let tx = 0;
    const target = (): { u: number; v: number; inside: boolean; depth: number } => h.screen(tx, 0, -DOTS_ROW_CM);
    const pin = (): { u: number; v: number; inside: boolean; depth: number } => h.screen(PIN10.x, PIN10.y, PIN10.z);
    /** own: the screen direction from the frame's centre to a screen point in front of the eye (deg) */
    const dirTo = (q: { u: number; v: number }): number => Math.atan2(-(q.v - 0.5), (q.u - 0.5) * h.cam.aspect) * R2D;
    /** the arrow's screen centre, its tip's screen point and the direction it points on screen (deg, 0 = right, 90 = up) */
    const arrowSeen = (): { u: number; v: number; dirDeg: number; lenCm: number; distCm: number; inFrame: boolean } => {
      const t = arrow.getTransform();
      const o = h.laneOrigin();
      const wt = t.getWorldTransform();
      const c = wt.multiplyPoint(new vec3(0, 0, 0)), tip = wt.multiplyPoint(new vec3(2.25, 0, 0)), tail = wt.multiplyPoint(new vec3(-2.25, 0, 0));
      const sc = h.screen(c.x - o.x, c.y - o.y, c.z - o.z), st = h.screen(tip.x - o.x, tip.y - o.y, tip.z - o.z);
      // screen v grows downward; the frame is not square: scale by the aspect so the angle is a real one
      const asp = h.cam.aspect;
      const dir = Math.atan2(-(st.v - sc.v), (st.u - sc.u) * asp) * R2D;
      const rmv = arrow.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      const lenCm = (rmv.mesh.aabbMax.x - rmv.mesh.aabbMin.x) * t.getWorldScale().x;
      return { u: sc.u, v: sc.v, dirDeg: dir, lenCm: lenCm, distCm: c.sub(h.camObj.getTransform().getWorldPosition()).length, inFrame: sc.inside && st.inside && h.screen(tail.x - o.x, tail.y - o.y, tail.z - o.z).inside };
    };
    /** own: the screen direction from the frame's centre to the target (deg), for a target in front of the eye */
    const ownDir = (): number => {
      const q = target();
      return Math.atan2(-(q.v - 0.5), (q.u - 0.5) * h.cam.aspect) * R2D;
    };
    const angDiff = (p: number, q: number): number => Math.abs(((p - q + 540) % 360) - 180);
    const look = async (yawDeg: number, pitchDeg: number): Promise<void> => {
      const c = camLocal(h);
      await h.go(c.x, EYE_CM, c.z, yawDeg, pitchDeg, 2);
      await a.frames(3);
    };
    try {
      check("the arrow object exists and is hidden before anything", !!arrow && !up());
      // ---- before the roll: look away while CHOOSING (the allow-list audits every frame)
      flow.plantCase("C219");
      await h.go(ownX(31, "R"), EYE_CM, 430, 70, -5, 2);
      await a.frames(6);
      check("CHOOSING, looking 70 deg away: no arrow", !up());
      const chimes0 = ui.chimePlays;

      // ---- a miss
      const r = await driveCase(a, "C219", false, 9, 1.2);
      tx = (ownX(r.ownStart, "R") + ownX(r.ownFoul, "R")) / 2;
      const yaw0 = h.state.yawDeg;
      const q0 = target();
      print(`[C7] C219 reveal (${flow.roll ? flow.roll.label : "?"}): head yaw ${fmt(yaw0, 2)} pitch ${fmt(h.state.pitchDeg, 1)}; target (dots row, x ${fmt(tx, 1)} cm) at screen ${fmt(q0.u, 3)}, ${fmt(q0.v, 3)} inside ${q0.inside}; arrow ${up()}; chimes ${ui.chimePlays - chimes0}`);
      check("reveal reached, a miss", flow.state.phase === "REVEAL" && !!flow.roll && flow.roll.label === "DRIFT");
      check("looking down the lane: target in the frame, no arrow, no chime", q0.inside && !up() && ui.chimePlays === chimes0);

      // ---- turned 40 deg right
      await look(yaw0 + 40, -28);
      const q1 = target();
      const s1 = arrowSeen();
      const p1 = pin();
      print(`[C7] 40 deg right: dots-row mark at ${fmt(q1.u, 3)}, ${fmt(q1.v, 3)} inside ${q1.inside}, pin at ${fmt(p1.u, 3)}, ${fmt(p1.v, 3)} inside ${p1.inside}; arrow ${up()} at ${fmt(s1.u, 3)}, ${fmt(s1.v, 3)} pointing ${fmt(s1.dirDeg, 1)} deg (own: to the pin ${fmt(dirTo(p1), 1)}, to the dots row ${fmt(ownDir(), 1)}), ${fmt(s1.lenCm, 2)} cm long, ${fmt(s1.distCm, 1)} cm from the eye; chimes ${ui.chimePlays - chimes0}`);
      check("40 right: the named mark and the pin are both outside the frame", !q1.inside && !p1.inside);
      check("40 right: the arrow is drawn, whole, inside the frame", up() && s1.inFrame);
      check("40 right: near the left edge", s1.u < 0.2, fmt(s1.u, 3));
      check("40 right: points at the PIN (own direction, +-3 deg), not at the dots row", angDiff(s1.dirDeg, dirTo(p1)) <= 3 && angDiff(dirTo(p1), ownDir()) > 10, `${fmt(s1.dirDeg, 1)} vs pin ${fmt(dirTo(p1), 1)} (dots row ${fmt(ownDir(), 1)})`);
      const ca1 = ui.chimeAt;
      check("the chime plays from the pin the arrow first points to", Math.abs(ca1.x - PIN10.x) < 0.5 && Math.abs(ca1.y - PIN10.y) < 0.5 && Math.abs(ca1.z - PIN10.z) < 0.5, `${fmt(ca1.x, 1)} ${fmt(ca1.y, 1)} ${fmt(ca1.z, 1)}`);
      check("40 right: points left", Math.abs(s1.dirDeg) > 120);
      check("arrow 4.5 cm long, about 100 cm from the eye", Math.abs(s1.lenCm - 4.5) < 0.05 && s1.distCm > 95 && s1.distCm < 112, `${fmt(s1.lenCm, 2)} ${fmt(s1.distCm, 1)}`);
      check("one chime", ui.chimePlays === chimes0 + 1, String(ui.chimePlays - chimes0));
      check("the arrow is drawn above everything (render order 31)", (arrow.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).getRenderOrder() === 31);

      // ---- back to the lane
      await look(yaw0, -28);
      check("back on the lane: the arrow is gone", !up());
      // ---- away again, other side, level, behind: arrow yes, chime no
      await look(yaw0 - 40, -28);
      const s2 = arrowSeen();
      print(`[C7] 40 deg left: arrow ${up()} at ${fmt(s2.u, 3)}, ${fmt(s2.v, 3)} pointing ${fmt(s2.dirDeg, 1)} deg (own: to the pin ${fmt(dirTo(pin()), 1)}, to the dots row ${fmt(ownDir(), 1)}); chimes ${ui.chimePlays - chimes0}`);
      check("40 left: arrow near the right edge, pointing right at the pin", up() && s2.inFrame && s2.u > 0.8 && angDiff(s2.dirDeg, dirTo(pin())) <= 3 && Math.abs(s2.dirDeg) < 60, `${fmt(s2.dirDeg, 1)} vs ${fmt(dirTo(pin()), 1)}`);
      await look(yaw0, 0);
      const s3 = arrowSeen();
      print(`[C7] level look: pin inside ${pin().inside}, dots-row mark at v ${fmt(target().v, 3)}; arrow ${up()} at ${fmt(s3.u, 3)}, ${fmt(s3.v, 3)} pointing ${fmt(s3.dirDeg, 1)} deg (own ${fmt(ownDir(), 1)})`);
      check("level look: the pin is in view, so the arrow points down to the named mark, at the bottom edge", pin().inside && up() && s3.inFrame && s3.v > 0.8 && angDiff(s3.dirDeg, ownDir()) <= 3 && Math.abs(s3.dirDeg + 90) < 20);
      // looking at the feet: the named mark is in view; the pin is far above the frame, and the two lines lead there. No arrow.
      await look(yaw0, -45);
      check("45 down at the feet: the named mark in view, the pin outside, no arrow", target().inside && !pin().inside && !up());
      await look(yaw0 + 180, -28);
      const s4 = arrowSeen();
      print(`[C7] facing away from the pins: arrow ${up()} at ${fmt(s4.u, 3)}, ${fmt(s4.v, 3)} pointing ${fmt(s4.dirDeg, 1)} deg`);
      check("facing away: arrow drawn, inside the frame, at a side edge, pointing sideways (not down)", up() && s4.inFrame && (s4.u < 0.2 || s4.u > 0.8) && (Math.abs(s4.dirDeg) < 10 || Math.abs(s4.dirDeg) > 170), `${fmt(s4.u, 3)} ${fmt(s4.dirDeg, 1)}`);
      check("still one chime in this reveal", ui.chimePlays === chimes0 + 1, String(ui.chimePlays - chimes0));
      // the edge: 1 deg inside the frame's bottom edge the arrow stays, 3 deg inside it goes
      const dep = Math.atan2(EYE_CM, DOTS_ROW_CM + camLocal(h).z) * R2D; // depression of the dots row from here
      const edge = -dep + h.cam.fov * R2D / 2; // pitch that puts it on the bottom edge
      await look(yaw0, edge + 4);
      const wasUp = up();
      await look(yaw0, edge - 1);
      const at1 = up();
      await look(yaw0, edge - 3);
      const at3 = up();
      print(`[C7] bottom edge at pitch ${fmt(edge, 2)}: 4 deg outside ${wasUp}, 1 deg inside ${at1}, 3 deg inside ${at3}`);
      check("edge: up outside, stays 1 deg inside, gone 3 deg inside", wasUp && at1 && !at3);

      // ---- Again: cleared; the next reveal chimes once more
      main.again();
      await a.frames(3);
      check("Again: no arrow", !up());
      await look(yaw0 + 60, -28);
      check("CHOOSING after Again, looking away: no arrow", !up() && flow.state.phase === "CHOOSING");
      await driveCase(a, "C219", false, 9, 1.2);
      check("new reveal, on the lane: no arrow, no new chime", !up() && ui.chimePlays === chimes0 + 1);
      await look(yaw0 + 40, -28);
      check("new reveal, away: arrow and one more chime", up() && ui.chimePlays === chimes0 + 2, String(ui.chimePlays - chimes0));
      const ca = ui.chimeAt;
      print(`[C7] second reveal: chimes in total ${ui.chimePlays - chimes0}; the chime played from lane-local (${fmt(ca.x, 1)}, ${fmt(ca.y, 1)}, ${fmt(ca.z, 1)}) (own: the 10 pin ${fmt(PIN10.x, 1)}, ${fmt(PIN10.y, 1)}, ${fmt(PIN10.z, 1)}); on-finish callbacks ${ui.chimeFinished}`);
      check("the second reveal's chime plays from the pin too", Math.abs(ca.x - PIN10.x) < 0.5 && Math.abs(ca.y - PIN10.y) < 0.5 && Math.abs(ca.z - PIN10.z) < 0.5);

      // ---- an aim miss (C231): the named mark is the dot at the arrows, not the dots row
      const r2 = await driveCase(a, "C231", false, 9, 1.2);
      const yawA = h.state.yawDeg;
      const ax = ownX(r2.ownAim, "R");
      const aimDot = (): { u: number; v: number; inside: boolean; depth: number } => h.screen(ax, 0, -ARROWS_CM);
      check("C231 is an aim miss", !!flow.roll && flow.roll.label === "AIM");
      check("C231 at 28 down: no arrow, no new chime", aimDot().inside && !up() && ui.chimePlays === chimes0 + 2);
      await look(yawA, 10);
      const s5 = arrowSeen();
      const ca5 = ui.chimeAt;
      print(`[C7] C231 (aim ${fmt(r2.ownAim, 2)}), 10 deg up: pin inside ${pin().inside}, aim dot inside ${aimDot().inside}; arrow ${up()} at ${fmt(s5.u, 3)}, ${fmt(s5.v, 3)} pointing ${fmt(s5.dirDeg, 1)} deg (own: to the aim dot ${fmt(dirTo(aimDot()), 1)}); chime from (${fmt(ca5.x, 1)}, ${fmt(ca5.y, 1)}, ${fmt(ca5.z, 1)}) (own: ${fmt(ax, 1)}, 0, -${fmt(ARROWS_CM, 1)})`);
      check("C231, 10 up: the pin in view, the aim dot below the frame", pin().inside && !aimDot().inside);
      check("C231, 10 up: the arrow points at the dot at the arrows (own direction, +-3 deg)", up() && s5.inFrame && angDiff(s5.dirDeg, dirTo(aimDot())) <= 3, `${fmt(s5.dirDeg, 1)} vs ${fmt(dirTo(aimDot()), 1)}`);
      check("C231: the chime plays from the dot at the arrows", ui.chimePlays === chimes0 + 3 && Math.abs(ca5.x - ax) < 0.5 && ca5.y === 0 && Math.abs(ca5.z + ARROWS_CM) < 0.5);
      await look(yawA + 40, -20);
      const s6 = arrowSeen();
      check("C231, 40 right: the arrow points at the pin", up() && s6.inFrame && !pin().inside && angDiff(s6.dirDeg, dirTo(pin())) <= 3, `${fmt(s6.dirDeg, 1)} vs ${fmt(dirTo(pin()), 1)}`);

      // ---- a make: nothing to point back to
      await driveCase(a, "C217", false, 9, 1.2);
      const yawM = h.state.yawDeg;
      check("C217 is a make", !!flow.roll && flow.roll.label === "MADE");
      await look(yawM + 40, -28);
      await look(yawM + 180, 0);
      check("a make, looking away: no arrow, no chime", !up() && ui.chimePlays === chimes0 + 3, `${up()} ${ui.chimePlays - chimes0}`);

      print(`[C7] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL); allow-list failures before the reveal ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C7] FAIL ${f}`);
      print(`[C7] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}

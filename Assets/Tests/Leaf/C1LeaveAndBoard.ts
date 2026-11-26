// c1 (done criterion 1): the leave rack and the board under you, and nothing
// of the system drawn. Preview only.
// - Four planted leaves (10 pin R, 3-9 R double, 7 pin L, 4-7 L double):
//   the rack's lit dots (read from the dot colours) equal the leave, its name
//   is right, the deck's visible pins equal the leave.
// - Readout: at 8 positions across the approach for each hand, the text
//   equals the test's own board formula from the camera position, after
//   exactly one Lens update (the same frame the Lens reads the moved camera);
//   about 6 cm tall, about 60 cm ahead on the floor. Hidden off the lane on
//   both sides and past the foul line.
// - Rack: 120 cm from the eye, 25 deg below eye level at the stand, to the
//   side, faces the eye, lazy follow (5 cm: stays; 15 cm: re-placed).
// - Corner tag in the frame's bottom-left, left of the centre. Its last words
//   say who moves the head: "scripted walk (test)" while this scenario sets the
//   pose (DeviceTracking off), "your walk is the keyboard" only with the
//   preview's own tracking on (session 9).
// - EVERY frame of the scenario: the enabled visuals under Lane and UI are
//   exactly the allow-list (lane geometry, the leave's pins, rack, readout
//   when it should show, the hint under the rack while choosing, the tag).
// - Session 9: the hint under the rack reads "Pick your board and arrow. /
//   Hold still to lock.", in two lines, and the rack's drawn extent with it
//   stays inside the layout's clearance box. No stand-board mark, no arrow
//   highlight, no line.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, LANE_W_CM, fmt } from "./WimProbe";
import { FrameAudit, camLocal, deckPins, ownBoard, ownName, ownReadout, ownX, rackLitByColour } from "./WimAudit";
import type { HandK } from "./WimAudit";
import { RACK_BOTTOM_CM, RACK_TOP_CM } from "../../Scripts/UI/UiLayout";

const R2D = 180 / Math.PI;
const LEAVES: { leave: number[]; hand: HandK }[] = [
  { leave: [10], hand: "R" },
  { leave: [3, 9], hand: "R" },
  { leave: [7], hand: "L" },
  { leave: [4, 7], hand: "L" },
];
// boards and distances behind the foul line (cm) across the approach
const SPOTS: [number, number][] = [[31, 430], [29.5, 400], [22.3, 330], [14.26, 260], [1.3, 200], [38.6, 150], [20, 60], [8.7, 5]];

@component
export class C1LeaveAndBoard extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = a.ui;
    const main = h.main;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C1] FAIL ${name} ${d}`);
      }
    };
    try {
      // ---- leaves
      for (const L of LEAVES) {
        main.flow.plantLeave(L.leave, L.hand);
        await h.go(ownX(31, L.hand), EYE_CM, 430, 0, -28, 0);
        await a.frames(2);
        const lit = rackLitByColour(ui).join("-");
        const deck = deckPins().join("-");
        const want = L.leave.slice().sort((x, y) => x - y).join("-");
        const name = (ui.rackName as Text).text;
        print(`[C1] leave ${L.hand} ${want}: rack lit ${lit}, name "${name}", deck ${deck}, state ${main.flow.state.leaveName} phase ${main.flow.state.phase}`);
        check(`rack ${want}`, lit === want, lit);
        check(`name ${want}`, name === ownName(L.leave) && main.flow.state.leaveName === ownName(L.leave), name);
        check(`deck ${want}`, deck === want, deck);
      }

      // ---- readout across the approach, both hands
      let shown = 0;
      for (const hand of ["R", "L"] as HandK[]) {
        main.flow.plantLeave(hand === "R" ? [10] : [7], hand);
        await a.frames(1);
        for (const [b, z] of SPOTS) {
          h.set(ownX(b, hand), EYE_CM, z, 0, -28);
          await a.frame(); // exactly one Lens update after the move
          const p = camLocal(h);
          const want = ownReadout(ownBoard(p.x, hand));
          const ro = ui.readout as Text;
          const vis = ro.getSceneObject().enabled;
          const pos = ro.getSceneObject().getTransform().getWorldPosition().sub(h.laneOrigin());
          const ht = ro.localAabbMax().y - ro.localAabbMin().y;
          print(`[C1] ${hand} cam x ${fmt(p.x, 2)} z ${fmt(p.z, 1)}: own board ${fmt(ownBoard(p.x, hand), 3)} -> "${want}", readout "${ro.text}" visible ${vis}, ${fmt(p.z - pos.z, 1)} cm ahead, y ${fmt(pos.y, 2)}, text height ${fmt(ht, 2)} cm (Lens frame ${h.state.frame})`);
          check(`readout ${hand} ${b}`, vis && ro.text === want, ro.text);
          check(`readout ${hand} ${b} 60 cm ahead`, Math.abs(p.z - pos.z - 60) < 0.01 && Math.abs(pos.x - p.x) < 0.01 && pos.y < 1);
          if (ht > 0) check(`readout height ${hand} ${b}`, Math.abs(ht - 6) < 0.6, fmt(ht, 2));
          shown++;
        }
        // off the lane, both sides, and past the foul line
        for (const [x, z, what] of [[LANE_W_CM / 2 + 2, 300, "off right"], [-LANE_W_CM / 2 - 2, 300, "off left"], [0, -20, "past the foul line"]] as [number, number, string][]) {
          h.set(x, EYE_CM, z, 0, -28);
          await a.frame();
          const vis = (ui.readout as Text).getSceneObject().enabled;
          print(`[C1] ${hand} ${what} (x ${fmt(x, 1)}, z ${z}): readout visible ${vis}`);
          check(`hidden ${hand} ${what}`, !vis);
        }
      }
      check("readout positions >= 6 per hand", shown >= 12, String(shown));

      // ---- rack placement and lazy follow (right-hander, 10 pin, at the stand)
      main.flow.plantLeave([10], "R");
      await h.go(ownX(31, "R"), EYE_CM, 430, 0, -28, 0);
      await a.frames(2);
      const rackPos = (): vec3 => (ui.rack as SceneObject).getTransform().getWorldPosition();
      const eye = h.camObj.getTransform().getWorldPosition();
      const rp = rackPos();
      const d = rp.sub(eye);
      const dist = d.length;
      const dep = Math.asin(-d.y / dist) * R2D;
      const side = Math.atan2(d.x, -d.z) * R2D;
      const facing = (ui.rack as SceneObject).getTransform().getWorldRotation().multiplyVec3(new vec3(0, 0, 1)).dot(eye.sub(rp).normalize());
      const sp = h.cam.worldSpaceToScreenSpace(rp);
      print(`[C1] rack: ${fmt(dist, 2)} cm from the eye, ${fmt(dep, 2)} deg below eye level, ${fmt(side, 2)} deg to the side, faces the eye (cos ${fmt(facing, 4)}); screen u ${fmt(sp.x, 3)} v ${fmt(sp.y, 3)} at pitch -28`);
      check("rack 120 cm", Math.abs(dist - 120) < 0.5);
      check("rack 25 deg down", Math.abs(dep - 25) < 0.5);
      check("rack to the side", Math.abs(side) > 8);
      check("rack faces the eye", facing > 0.999);
      check("rack in frame at pitch -28", sp.x > 0 && sp.x < 1 && sp.y > 0 && sp.y < 1);
      const n0 = ui.rackPlacements;
      h.set(ownX(31, "R") + 5, EYE_CM, 430, 0, -28);
      await a.frames(2);
      const n1 = ui.rackPlacements;
      h.set(ownX(31, "R") + 5, EYE_CM, 415, 0, -28);
      await a.frames(2);
      const n2 = ui.rackPlacements;
      h.set(ownX(31, "R") + 5, EYE_CM, 415, 9, -28);
      await a.frames(2);
      const n3 = ui.rackPlacements;
      print(`[C1] lazy follow: placements ${n0} -> ${n1} after a 5 cm step, -> ${n2} after 15 cm more, -> ${n3} after a 9 deg turn`);
      check("5 cm: stays", n1 === n0);
      check("15 cm: re-placed", n2 === n1 + 1);
      check("9 deg: re-placed", n3 === n2 + 1);

      // ---- corner tag: bottom-left, left of the centre
      const tag = ui.tag as Text;
      const mn = tag.worldAabbMin(), mx = tag.worldAabbMax();
      const s0 = h.cam.worldSpaceToScreenSpace(mn), s1 = h.cam.worldSpaceToScreenSpace(mx);
      const uMax = Math.max(s0.x, s1.x), uMin = Math.min(s0.x, s1.x), vMax = Math.max(s0.y, s1.y), vMin = Math.min(s0.y, s1.y);
      print(`[C1] corner tag "${tag.text}": screen u ${fmt(uMin, 3)}..${fmt(uMax, 3)} v ${fmt(vMin, 3)}..${fmt(vMax, 3)}`);
      check("tag inside, bottom-left, left of centre", uMin >= 0 && uMax < 0.5 && vMax <= 1 && vMin > 0.85);
      // session 9: under the name, while choosing, the hint (the allow-list above requires it on every CHOOSING frame)
      const hint = ui.hint as Text;
      const hintH = hint.localAabbMax().y - hint.localAabbMin().y, hintW = hint.localAabbMax().x - hint.localAabbMin().x;
      const hintDeg = (Math.atan2(hintH / 2, 120) * 180) / Math.PI; // two lines: one line's letters are about half the block
      print(`[C1] hint "${hint.text.replace("\n", " / ")}": drawn ${hint.getSceneObject().isEnabledInHierarchy}, block ${fmt(hintW, 2)} x ${fmt(hintH, 2)} cm (two lines), phase ${main.flow.state.phase}`);
      check("hint text, word for word", hint.text === "Pick your board and arrow.\nHold still to lock.", hint.text);
      check("hint drawn while choosing", main.flow.state.phase === "CHOOSING" && hint.getSceneObject().isEnabledInHierarchy);
      check("hint: two lines, no wider than the rack's 20 cm + 4, each line >= 0.5 deg tall", hintW <= 24 && hintH >= 2.8 && hintH <= 4.2 && hintDeg >= 0.5, `${fmt(hintW, 2)} x ${fmt(hintH, 2)} cm`);
      // session 9: the tag says who moves the head. This scenario sets the pose itself (DeviceTracking off), so
      // the tag must NOT say "your walk is the keyboard"; with tracking handed back to the preview it must.
      check("the camera has a DeviceTracking component", h.hasTracking());
      const tagScripted = tag.text.replace("\n", " ");
      check("tag text while the scenario drives the head: scripted walk (test)", tagScripted === "Lens Studio preview · stand-in lane and centre · scripted walk (test)", tagScripted);
      const flagScripted = main.scripted;
      h.tracked(true);
      await a.frames(3);
      check("the Lens's own flag follows the tracking component", flagScripted === true && main.scripted === false, `${flagScripted} -> ${main.scripted}`);
      const tagPerson = tag.text.replace("\n", " ");
      check("tag text with the preview's tracking on: your walk is the keyboard", tagPerson === "Lens Studio preview · stand-in lane and centre · your walk is the keyboard", tagPerson);
      h.tracked(false);
      await h.go(ownX(31, "R") + 5, EYE_CM, 415, 9, -28, 0);
      await a.frames(3);
      const tagBack = tag.text.replace("\n", " ");
      check("tag text after the scenario takes the head again: scripted walk (test)", tagBack === tagScripted && tagBack.indexOf("keyboard") < 0, tagBack);
      print(`[C1] corner tag by driver: scenario "${tagScripted}" | preview tracking "${tagPerson}" | scenario again "${tagBack}"`);
      // the rack's drawn extent (dots, name, label) in rack-local cm: inside the layout's clearance box
      const rt = (ui.rack as SceneObject).getTransform();
      const inv = rt.getInvertedWorldTransform();
      let lx0 = 1e9, lx1 = -1e9, ly0 = 1e9, ly1 = -1e9;
      const rackObj = ui.rack as SceneObject;
      for (let i = 0; i < rackObj.getChildrenCount(); i++) {
        const o = rackObj.getChild(i);
        if (!o.enabled) continue;
        const v = (o.getComponent("Component.RenderMeshVisual") || o.getComponent("Component.Text")) as BaseMeshVisual;
        const w0 = v.worldAabbMin(), w1 = v.worldAabbMax();
        for (let k = 0; k < 8; k++) {
          const l = inv.multiplyPoint(new vec3(k & 1 ? w1.x : w0.x, k & 2 ? w1.y : w0.y, k & 4 ? w1.z : w0.z));
          lx0 = Math.min(lx0, l.x); lx1 = Math.max(lx1, l.x); ly0 = Math.min(ly0, l.y); ly1 = Math.max(ly1, l.y);
        }
      }
      print(`[C1] rack drawn extent (rack-local): x ${fmt(lx0, 2)}..${fmt(lx1, 2)} cm, y ${fmt(ly0, 2)}..${fmt(ly1, 2)} cm (layout box: y -${RACK_BOTTOM_CM}..${RACK_TOP_CM})`);
      check("rack extent inside the layout box", ly1 <= RACK_TOP_CM + 0.3 && ly0 >= -RACK_BOTTOM_CM - 0.3 && lx1 - lx0 <= 23, `${fmt(ly0, 2)}..${fmt(ly1, 2)} w ${fmt(lx1 - lx0, 2)}`);

      print(`[C1] audited ${a.stats.frames} frames; allow-list failures ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C1] FAIL ${f}`);
      print(`[C1] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      main.flow.plantLeave([10], "R");
      h.release();
    }
  }
}

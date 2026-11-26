// v1 (session 8, the day-7 visual pass): draw order and sizes AS DRAWN.
// Preview only. Not a done criterion of the brief; it is the visual pass's own check.
// Three states are visited (Setup; choosing the 10 pin; the reveal of C284, a
// two-cause miss) and in each:
// - DRAW ORDER: every visual under the Lane and UI roots (enabled or not) is
//   read back (getRenderOrder) and compared with the test's OWN copy of the
//   table; a visual the table does not know fails the check. Flat overlays
//   must skip the depth test and write no depth (read from each material /
//   Text), so the order alone decides what is on top;
// - SIZES: each element's size is measured from what is drawn (text bounds,
//   mesh bounds x scale, object positions), printed in cm, in degrees from
//   the eye and in px of the 1590 px preview viewport, and checked against
//   the brief's number where the brief gives one.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { EYE_CM, Head, fmt } from "./WimProbe";
import { FrameAudit, ownX } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { textHeightCm, textWidthCm } from "./WimRects";
import { WimUI } from "../../Scripts/UI/WimUI";
import { RevealView } from "../../Scripts/Reveal/RevealView";
import { SetupView } from "../../Scripts/Setup/SetupView";

const R2D = 180 / Math.PI;
const BOARD_CM = (41.5 * 2.54) / 39;
const PX_PER_DEG = 1590 / 36.59;

/** Own copy of the draw-order table: the first rule whose test matches a visual's path decides. */
const ORDER_RULES: { re: RegExp; order: number; overlay: boolean }[] = [
  { re: /^Lane\/Gutters$/, order: 0, overlay: false },
  // session 11: the stand-in centre, twenty solid parts by name: floors, masking unit and pit first; the standing
  // furniture (it can stand in front of a flat mark) with the pins, after every flat mark
  { re: /^Lane\/Centre\/(Maple|Foul|Pine|Gutter|Mask (top|front|side)|Trim (side|front)|Pit|Carpet)$/, order: 0, overlay: false },
  { re: /^Lane\/Centre\/(Pins|Grey (top|front|side)|Ball [AB]|Settee (top|front|side))$/, order: 12, overlay: false },
  { re: /^Lane\/Wood$/, order: 1, overlay: false },
  { re: /^Lane\/Pine$/, order: 2, overlay: true },
  { re: /^Lane\/BoardLines$/, order: 3, overlay: true },
  { re: /^Lane\/FoulLine$/, order: 4, overlay: true },
  { re: /^Lane\/Marks$/, order: 5, overlay: true },
  { re: /^UI\/Reveal\/Plan Path (Near|Mid|Far)$/, order: 6, overlay: true }, // session 10: the two lines
  { re: /^UI\/Reveal\/Ball Path (Near|Mid|Far)$/, order: 7, overlay: true },
  { re: /^UI\/Reveal\/Plan Tick$/, order: 8, overlay: true },
  { re: /^UI\/Reveal\/(Start Strip|Walk Bracket)$/, order: 9, overlay: true },
  { re: /^UI\/Reveal\/Aim Dot$/, order: 10, overlay: true },
  { re: /^UI\/Reveal\/Target Ring$/, order: 11, overlay: true },
  { re: /^Lane\/Pins\/Pin \d+$/, order: 12, overlay: false },
  { re: /^Lane\/Ball$/, order: 13, overlay: false },
  { re: /^UI\/Reveal\/[A-Za-z ]+ Label$/, order: 14, overlay: true }, // session 9: the words on the marks
  { re: /^UI\/Board Readout$/, order: 20, overlay: true },
  { re: /^UI\/Leave Rack\/Rack Dot \d+$/, order: 21, overlay: true },
  { re: /^UI\/Leave Rack\/(Leave Name|Choose Hint)$/, order: 22, overlay: true },
  { re: /^UI\/Reveal\/Sentence Block\/Sentence Stalk$/, order: 22, overlay: true },
  { re: /^UI\/Reveal\/Sentence Block\/Sentence$/, order: 23, overlay: true },
  { re: /^UI\/Round Card\/Card /, order: 23, overlay: true },
  { re: /^UI\/Setup Panel\/Setup [A-Za-z]+ (Label|Value)$/, order: 23, overlay: true },
  { re: /^UI\/Setup Panel\/Setup Note \d$/, order: 23, overlay: true },
  { re: /^UI\/Leave Rack\/Made Check$/, order: 24, overlay: true },
  { re: / Button Label$/, order: 25, overlay: true },
  { re: / Button Frame$/, order: 24, overlay: true }, // the Lens's own outline round each button
  { re: / Button(\/|$)/, order: 24, overlay: false }, // UI Kit's own button visuals (their depth settings are UI Kit's)
  { re: /^UI\/Corner Tag$/, order: 30, overlay: true },
  { re: /^UI\/Off-view Arrow$/, order: 31, overlay: true },
];

function pathOf(o: SceneObject, root: SceneObject): string {
  const names: string[] = [];
  let c: SceneObject | null = o;
  while (c && c !== root) {
    names.unshift(c.name);
    c = c.getParent();
  }
  return root.name + "/" + names.join("/");
}

@component
export class V1VisualAudit extends Scenario {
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
        print(`[V1] FAIL ${name} ${d}`);
      }
    };
    /** Read every visual under both roots against the own table. Returns "order: n visuals" lines. */
    const orderAudit = (tag: string): void => {
      const seen: { [order: number]: number } = {};
      let n = 0, wrong = 0, unlisted = 0, depthBad = 0;
      const notes: string[] = [];
      const walk = (o: SceneObject, root: SceneObject): void => {
        const p = pathOf(o, root);
        const visuals: { order: number; depthOff: boolean }[] = [];
        for (const c of o.getComponents("Component.RenderMeshVisual") as RenderMeshVisual[]) {
          const pass = c.mainMaterial ? c.mainMaterial.mainPass : null;
          visuals.push({ order: c.getRenderOrder(), depthOff: !!pass && pass.depthTest === false && pass.depthWrite === false });
        }
        for (const c of o.getComponents("Component.Text") as Text[]) visuals.push({ order: c.getRenderOrder(), depthOff: c.depthTest === false });
        for (const v of visuals) {
          n++;
          const rule = ORDER_RULES.filter((r) => r.re.test(p))[0];
          if (!rule) {
            unlisted++;
            if (notes.length < 6) notes.push(`unlisted ${p} (order ${v.order})`);
            continue;
          }
          seen[rule.order] = (seen[rule.order] || 0) + 1;
          if (v.order !== rule.order) {
            wrong++;
            if (notes.length < 6) notes.push(`${p} order ${v.order}, table ${rule.order}`);
          }
          if (rule.overlay && !v.depthOff) {
            depthBad++;
            if (notes.length < 6) notes.push(`${p} is an overlay but tests / writes depth`);
          }
        }
        for (let i = 0; i < o.getChildrenCount(); i++) walk(o.getChild(i), root);
      };
      for (const root of [a.laneRoot, a.uiRoot]) for (let i = 0; i < root.getChildrenCount(); i++) walk(root.getChild(i), root);
      print(`[V1] ${tag}: ${n} visuals read; per order ${Object.keys(seen).map(Number).sort((x, y) => x - y).map((k) => k + ":" + seen[k]).join(" ")}; wrong ${wrong}, unlisted ${unlisted}, overlays with depth ${depthBad}`);
      for (const s of notes) print(`[V1] FAIL ${tag}: ${s}`);
      check(`${tag}: every visual at its table order`, wrong === 0 && unlisted === 0, `${wrong} / ${unlisted}`);
      check(`${tag}: overlays skip the depth test`, depthBad === 0, String(depthBad));
    };
    /** cm at a lane-local point -> degrees from the eye and px in the viewport */
    const ang = (cm: number, x: number, y: number, z: number): string => {
      const e = h.camObj.getTransform().getWorldPosition().sub(h.laneOrigin());
      const d = Math.hypot(x - e.x, y - e.y, z - e.z);
      const deg = 2 * Math.atan(cm / 2 / d) * R2D;
      return `${fmt(cm, 2)} cm at ${fmt(d, 0)} cm = ${fmt(deg, 2)} deg = ${fmt(deg * PX_PER_DEG, 0)} px`;
    };
    const posOf = (o: SceneObject): vec3 => o.getTransform().getWorldPosition().sub(h.laneOrigin());
    const size = (name: string, cm: number, o: SceneObject, want: number = NaN, tol: number = 0): void => {
      const p = posOf(o);
      print(`[V1] SIZE ${name}: ${ang(cm, p.x, p.y, p.z)}${isNaN(want) ? "" : ` (brief / design ${want})`}`);
      if (!isNaN(want)) check(`${name} = ${want} +-${tol}`, Math.abs(cm - want) <= tol, fmt(cm, 3));
    };
    const meshSize = (o: SceneObject): { w: number; len: number; h: number } => {
      const r = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
      const s = o.getTransform().getWorldScale();
      return { w: (r.mesh.aabbMax.x - r.mesh.aabbMin.x) * s.x, len: (r.mesh.aabbMax.z - r.mesh.aabbMin.z) * s.z, h: (r.mesh.aabbMax.y - r.mesh.aabbMin.y) * s.y };
    };
    const child = (root: SceneObject, name: string): SceneObject => {
      for (let i = 0; i < root.getChildrenCount(); i++) if (root.getChild(i).name === name) return root.getChild(i);
      throw new Error("no " + name);
    };
    try {
      // ---- 1. Setup, start pose, level look
      main.setHand("R");
      flow.setOffset(6);
      flow.setWalkLeft(0);
      flow.openSetup();
      await h.go(ownX(20, "R"), EYE_CM, 430, 0, 0, 2);
      await a.frames(4);
      orderAudit("setup");
      const s = ui.setup as SetupView;
      size("Setup sentence block (\"Ball lands 6 boards / right of my slide foot\", two lines)", textHeightCm(s.values[1]), s.values[1].getSceneObject());
      size("Setup sentence width (widest line)", textWidthCm(s.values[1]), s.values[1].getSceneObject());
      size("Setup note line height (with descenders)", textHeightCm(s.notes[0]), s.notes[0].getSceneObject());
      size("Setup note 1 width", textWidthCm(s.notes[0]), s.notes[0].getSceneObject());
      const sb = s.buttons["Setup Start Button"], mb = s.buttons["Setup Offset Minus Button"];
      size("Setup Start button width", sb.button.size.x, sb.obj, 11, 0.01);
      size("Setup Start button height", sb.button.size.y, sb.obj, 10, 0.01);
      size("Setup - / + button side", mb.button.size.x, mb.obj, 7, 0.01);
      size("Button label cap (\"Start\")", textHeightCm(sb.label), sb.obj, 1.8, 0.35);

      // ---- 2. choosing: the 10 pin, board 31, 28 deg down
      main.startRound();
      await h.go(ownX(31, "R"), EYE_CM, 430, 0, -28, 2);
      await a.frames(4);
      orderAudit("choosing");
      const rack = ui.rack as SceneObject;
      let x0 = 9e9, x1 = -9e9;
      for (let i = 0; i < rack.getChildrenCount(); i++) {
        const o = rack.getChild(i);
        if (o.name.indexOf("Rack Dot ") !== 0) continue;
        const lx = o.getTransform().getLocalPosition().x;
        const r = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        x0 = Math.min(x0, lx + r.mesh.aabbMin.x); x1 = Math.max(x1, lx + r.mesh.aabbMax.x);
      }
      size("Leave rack width (dot edge to dot edge)", x1 - x0, rack, 20, 0.05);
      const dot10 = child(rack, "Rack Dot 10");
      size("Rack dot diameter", meshSize(dot10).w, dot10, 3.2, 0.05);
      const nameT = ui.rackName as Text;
      size("Leave name height (\"10 pin\", with the p's descender)", textHeightCm(nameT), nameT.getSceneObject());
      const lab = ui.hint as Text;
      size("Hint block height (2 lines)", textHeightCm(lab), lab.getSceneObject());
      size("Hint block width", textWidthCm(lab), lab.getSceneObject());
      const ro = ui.readout as Text;
      size("Board readout digit height (\"31\")", textHeightCm(ro), ro.getSceneObject(), 6, 0.4);
      const tag = ui.tag as Text;
      size("Corner tag block height (2 lines)", textHeightCm(tag), tag.getSceneObject());
      size("Corner tag width", textWidthCm(tag), tag.getSceneObject());
      // the lane itself, from its meshes
      const lane = a.laneRoot;
      const pine = (child(lane, "Pine").getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh;
      // the pine's near and far ends from its vertices (the mesh's own bounds include the origin: the first run
      // of this scenario read "from 0.00 cm" off aabbMax.z for a mesh that starts 487.68 cm down the lane)
      const pz = pine.extractVerticesForAttribute("position");
      let pineNear = 1e9, pineFar = -1e9, pineNearMax = -1e9;
      for (let i = 2; i < pz.length; i += 3) {
        pineNear = Math.min(pineNear, -pz[i]);
        pineFar = Math.max(pineFar, -pz[i]);
      }
      // each board's strip has two near vertices: the latest near edge is the even boards' (the splice's fingers)
      for (let i = 2; i < pz.length; i += 12) pineNearMax = Math.max(pineNearMax, Math.min(-pz[i], -pz[i + 3], -pz[i + 6], -pz[i + 9]));
      const wood = (child(lane, "Wood").getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh;
      const lines = (child(lane, "BoardLines").getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh;
      print(`[V1] LANE wood x ${fmt(wood.aabbMin.x, 2)}..${fmt(wood.aabbMax.x, 2)} z ${fmt(wood.aabbMin.z, 1)}..${fmt(wood.aabbMax.z, 1)}; pine x ${fmt(pine.aabbMin.x, 2)}..${fmt(pine.aabbMax.x, 2)}, from ${fmt(pineNear, 2)} (alternate boards ${fmt(pineNearMax, 2)}) to ${fmt(pineFar, 2)} cm past the foul line; board lines x ${fmt(lines.aabbMin.x, 2)}..${fmt(lines.aabbMax.x, 2)}`);
      check("lane 105.41 cm wide (41.5 in), pine on the lane only", Math.abs(pine.aabbMax.x - pine.aabbMin.x - 105.41) < 0.01 && Math.abs(lines.aabbMax.x - lines.aabbMin.x - 105.41 - 0.12) < 0.01);
      check("pine from 16 ft (487.68 cm): past the arrows; alternate boards 15 cm later", Math.abs(pineNear - 487.68) < 0.01 && Math.abs(pineNearMax - 502.68) < 0.01, `${fmt(pineNear, 2)} ${fmt(pineNearMax, 2)}`);
      // ---- session 11: the stand-in centre AS DRAWN, from its meshes' own vertices: twenty parts, each a solid
      // that tests and writes depth; nothing of it on this lane, its gutters or its approach below 60 cm; the
      // masking unit's bottom edge above the sight line from this eye to the top of the 10 pin
      {
        const centre = child(lane, "Centre");
        let parts = 0, cverts = 0, ctris = 0, intr = 0, solid = 0, maskLow = 1e9, maskFront = -1e9;
        let nearest = 1e9;
        const cnames: string[] = [];
        for (let i = 0; i < centre.getChildrenCount(); i++) {
          const o = centre.getChild(i);
          const r = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
          if (!r) continue;
          parts++;
          cnames.push(o.name);
          const pass = r.mainMaterial.mainPass;
          if (pass.depthTest !== false && pass.depthWrite !== false) solid++;
          const pv = r.mesh.extractVerticesForAttribute("position");
          cverts += pv.length / 3;
          ctris += r.mesh.extractIndices().length / 3;
          const lp = o.getTransform().getWorldPosition().sub(h.laneOrigin());
          for (let k = 0; k < pv.length; k += 3) {
            const x = pv[k] + lp.x, y = pv[k + 1] + lp.y, z = pv[k + 2] + lp.z;
            if (y < 60 - 1e-3 && z > -1915.6 && z < 502.1) {
              nearest = Math.min(nearest, Math.abs(x));
              if (Math.abs(x) < 62) intr++;
            }
            if (o.name.indexOf("Mask") === 0 || o.name.indexOf("Trim") === 0) {
              maskLow = Math.min(maskLow, y);
              maskFront = Math.max(maskFront, z);
            }
          }
        }
        // own: the sight line from this eye (board 31, 430 cm back, 150 cm up) to the top of the 10 pin, where it passes the unit's front
        const e = h.camObj.getTransform().getWorldPosition().sub(h.laneOrigin());
        const p10z = -(60 * 12 * 2.54 + 3 * 10.39 * 2.54);
        const sight = e.y + (38.1 - e.y) * ((maskFront - e.z) / (p10z - e.z));
        print(`[V1] CENTRE ${parts} parts (${cnames.join(", ")}), ${cverts} vertices, ${ctris} triangles, ${solid} solid; nearest to the centre line below 60 cm: ${fmt(nearest, 2)} cm (lane edge 52.71); masking unit bottom ${fmt(maskLow, 1)} cm, front ${fmt(-maskFront, 1)} cm past the foul line; sight line to the 10 pin's top passes it at ${fmt(sight, 1)} cm`);
        check("centre: twenty parts, all solids", parts === 20 && solid === 20, `${parts} ${solid}`);
        check("centre: light (under 4,000 vertices)", cverts < 4000, String(cverts));
        check("centre: nothing within 62 cm of the centre line below 60 cm (lane, gutters, approach clear)", intr === 0 && nearest > 62, `${intr} ${fmt(nearest, 2)}`);
        check("centre: the masking unit is above the sight line to the pins", maskLow >= 60 - 1e-3 && sight < maskLow - 5, `${fmt(maskLow, 1)} ${fmt(sight, 1)}`);
      }
      const pin10 = child(child(lane, "Pins"), "Pin 10");
      const ps = meshSize(pin10);
      size("Pin height", ps.h, pin10, 38.1, 0.05);
      size("Pin belly width", ps.w, pin10, 12.1, 0.2);
      // one board at the dots row and at the arrows, from here
      print(`[V1] SIZE one board at the dots row from the stand: ${ang(BOARD_CM, 0, 0, -213.36)}; at the arrows: ${ang(BOARD_CM, 0, 0, -457.2)}`);

      // ---- 3. the reveal (C284: two causes, the longest sentence)
      await driveCase(a, "C284", false, 9, 1.4);
      await a.frames(3);
      orderAudit("reveal");
      const view = ui.reveal as RevealView;
      check("reveal up with five marks", flow.state.phase === "REVEAL" && view.marks.length === 5);
      const by: { [n: string]: SceneObject } = {};
      for (const v of view.marks) by[v.mark.name] = v.obj;
      // a named mark pulses up to 1.18x: read the mesh at scale 1 (the mesh is the size), print the pulse separately
      const m1 = (o: SceneObject): { w: number; len: number } => {
        const r = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        return { w: r.mesh.aabbMax.x - r.mesh.aabbMin.x, len: r.mesh.aabbMax.z - r.mesh.aabbMin.z };
      };
      const roll = flow.roll;
      const drift = roll ? Math.abs(roll.foul - roll.start) : NaN;
      size("Start strip width", m1(by["Start Strip"]).w, by["Start Strip"], BOARD_CM, 0.01);
      size("Start strip length", m1(by["Start Strip"]).len, by["Start Strip"], 10, 0.01);
      size("Plan tick width", m1(by["Plan Tick"]).w, by["Plan Tick"], 1.7 * BOARD_CM, 0.01);
      size("Plan tick length", m1(by["Plan Tick"]).len, by["Plan Tick"], 14, 0.01);
      size(`Walk bracket width (start to foul board + its legs; drift ${fmt(drift, 1)} boards)`, m1(by["Walk Bracket"]).w, by["Walk Bracket"], drift * BOARD_CM + 0.9, 0.02);
      size("Aim dot width", m1(by["Aim Dot"]).w, by["Aim Dot"], 3 * BOARD_CM, 0.01);
      size("Aim dot length", m1(by["Aim Dot"]).len, by["Aim Dot"], 3 * BOARD_CM * 2.6, 0.01);
      size("Target ring width", m1(by["Target Ring"]).w, by["Target Ring"], 5.6 * BOARD_CM, 0.01);
      size("Target ring length", m1(by["Target Ring"]).len, by["Target Ring"], 5.6 * BOARD_CM * 2.6, 0.01);
      const so = view.sentence.getSceneObject();
      print(`[V1] reveal sentence "${view.sentence.text}" cap ${fmt(view.capCm, 2)} cm, block ${fmt(textWidthCm(view.sentence), 1)} x ${fmt(textHeightCm(view.sentence), 1)} cm, stalk ${fmt(view.stalkCm, 1)} cm`);
      size("Sentence cap height (set)", view.capCm, so);
      check("sentence cap between 2.4 and 4 cm", view.capCm >= 2.4 - 1e-6 && view.capCm <= 4 + 1e-6, fmt(view.capCm, 2));
      size("Sentence block width", textWidthCm(view.sentence), so);
      // the drawn bounds run a little past the 33 cm wrap rect (33.75 cm measured on the first run: the last glyphs' overhang);
      // the row keeps 4 cm between the text and the buttons, so up to 1 cm is accepted here and c4 checks the real overlap
      check("sentence block within 1 cm of its 33 cm wrap", textWidthCm(view.sentence) <= 34, fmt(textWidthCm(view.sentence), 2));
      const rs = rack.getTransform().getWorldScale().x;
      size("Leave rack width during the reveal (0.6 scale)", 20 * rs, rack, 12, 0.05);
      size("Again / next button width", 11, view.againObj);
      size("Again / next button height", 10, view.nextObj);
      const gap = posOf(view.againObj).y - posOf(view.nextObj).y;
      print(`[V1] SIZE Again -> next centre spacing ${fmt(gap, 2)} cm (10 cm button + 3 cm gap, in a plane tilted to the eye)`);
      // off-view arrow, from its mesh
      const arrow = ui.offArrow as SceneObject;
      const am = (arrow.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh;
      print(`[V1] SIZE Off-view arrow: ${fmt(am.aabbMax.x - am.aabbMin.x, 2)} x ${fmt(am.aabbMax.y - am.aabbMin.y, 2)} cm at 100 cm = ${fmt(2 * Math.atan(2.25 / 100) * R2D, 2)} deg = ${fmt(2 * Math.atan(2.25 / 100) * R2D * PX_PER_DEG, 0)} px`);
      check("off-view arrow 4.5 x 4.5 cm", Math.abs(am.aabbMax.x - am.aabbMin.x - 4.5) < 0.01 && Math.abs(am.aabbMax.y - am.aabbMin.y - 4.5) < 0.01);

      print(`[V1] audited ${a.stats.frames} frames; allow-list failures before the reveal ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[V1] FAIL ${f}`);
      print(`[V1] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}

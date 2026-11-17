// c4 (done criterion 4): the reveal. Preview only. Nine planted cases by id,
// one per label kind (DRIFT C219, START C224, AIM C231, MIXED:drift+start
// C284, MIXED:aim+drift C287, UNSURE C234, MADE C217, left-hander DRIFT C603,
// left-hander MIXED:aim+drift C551), each driven start -> hold -> walk ->
// stop by the autopilot (Flow/Autopilot.ts). Checked, from the drawn objects:
// - every frame before the reveal: only the c1 allow-list (+ the ball while
//   it rolls) is drawn (FrameAudit): nothing of the reveal exists earlier;
// - marks on the measured boards within 0.1 board, read from the objects'
//   transforms (UI root = lane origin, unrotated) and mesh bounds: start strip
//   on the start board, bracket ends on the start and foul boards, aim dot on
//   the aim board, plan tick on recommend().stand (minus the declared walk),
//   ring on the target. The test's own board -> x formula;
// - colours: amber (r > g) when that part's own error >= 1 board, else green
//   (g > r), read from each mark's material; glow: the named part(s) pulse
//   (scale > 1.05 at some frame after 0.9 s, colour brighter), the others
//   never; bloom order start -> walk -> aim (first frame each is enabled);
// - the sentence text equals the port's sentence for the test's measured
//   numbers word for word, and diagnose's label equals the case's lens_says;
// - MADE: only "Made." and the rack's check; no marks;
// - marks, sentence block corners and both buttons inside the frame from the
//   foul-line look;
// - Again and Next leave pinched with real SIK pinches (LeafHandInteractor):
//   Again -> CHOOSING, same leave, marks gone; Next leave (on a dealt leave of
//   round 1) -> the next leave of the round, marks gone.
import { Scenario } from "Leaf.lspkg/Scenarios/scenario/Scenario";
import { expect } from "Leaf.lspkg/Utils/common/Expect";
import { LeafHandInteractor } from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { Head, fmt } from "./WimProbe";
import { FrameAudit, ownX } from "./WimAudit";
import type { HandK } from "./WimAudit";
import { driveCase } from "./WimDrive";
import type { DriveRun } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { RevealView, AGAIN_BUTTON_NAME, NEXT_BUTTON_NAME } from "../../Scripts/Reveal/RevealView";
import { BRACKET_LEG_W_CM } from "../../Scripts/Reveal/RevealLayout";
import { CASES } from "../../Scripts/Spare/SpareCasesData";
import { recommend } from "../../Scripts/Spare/SpareSystem";
import { diagnose, sentence, spoken } from "../../Scripts/Spare/SpareCauses";
import { ROUND_1 } from "../../Scripts/Spare/SpareRound";

const IDS = ["C219", "C224", "C231", "C284", "C287", "C234", "C217", "C603", "C551"];
const BOARD_CM = (41.5 * 2.54) / 39;
const MIR: { [p: number]: number } = { 1: 1, 2: 3, 3: 2, 4: 6, 5: 5, 6: 4, 7: 10, 8: 9, 9: 8, 10: 7 };

interface MarkSeen { firstOn: number; maxScale: number; minScale: number; maxBright: number; minBright: number }

@component
export class C4Reveal extends Scenario {
  async run(): Promise<void> {
    const h = await Head.take();
    const a = new FrameAudit(h);
    const ui = WimUI.instance as WimUI;
    const view = ui.reveal as RevealView;
    const flow = h.main.flow;
    let bad = 0;
    const check = (name: string, ok: boolean, d: string = ""): void => {
      if (!ok) {
        bad++;
        print(`[C4] FAIL ${name} ${d}`);
      }
    };
    // per-frame sampling of the marks during REVEAL
    let seen: { [n: string]: MarkSeen } = {};
    a.each = (): void => {
      if (flow.state.phase !== "REVEAL") return;
      const age = flow.revealAge(h.state.time);
      for (const v of view.marks) {
        const s = seen[v.mark.name] || (seen[v.mark.name] = { firstOn: NaN, maxScale: 0, minScale: 99, maxBright: 0, minBright: 9 });
        if (v.obj.enabled && isNaN(s.firstOn)) s.firstOn = age;
        if (age >= 0.95) {
          const sc = v.obj.getTransform().getLocalScale().z;
          const c = v.rmv.mainMaterial.mainPass.baseColor as vec4;
          const br = 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
          s.maxScale = Math.max(s.maxScale, sc);
          s.minScale = Math.min(s.minScale, sc);
          s.maxBright = Math.max(s.maxBright, br);
          s.minBright = Math.min(s.minBright, br);
        }
      }
    };
    const inFrame = (x: number, y: number, z: number): boolean => h.screen(x, y, z).inside;
    try {
      for (const id of IDS) {
        seen = {};
        const r: DriveRun = await driveCase(a, id);
        const row = CASES.filter((c) => c[0] === id)[0];
        const hand = r.hand as HandK;
        const rh = r.leave.map((p) => (hand === "L" ? MIR[p] : p)).sort((x, y) => x - y);
        const drift0 = row[9];
        const dg = diagnose(rh, r.ownStart, r.ownAim, r.ownFoul, { expected_drift: drift0, reported_made: row[10] });
        const words = spoken(sentence(dg, hand));
        const rec = recommend(rh);
        const planStart = rec.stand - drift0;
        const text = view.sentence.text;
        const shown = view.sentenceShown && (view.sentence.textFill.color as vec4).a > 0.99;
        const byName: { [n: string]: SceneObject } = {};
        for (const v of view.marks) byName[v.mark.name] = v.obj;
        const errS = r.ownStart - planStart, errW = r.ownFoul - r.ownStart - drift0, errA = r.ownAim - rec.target;
        print(`[C4] ${id} ${hand} ${r.leave.join("-")}: start ${fmt(r.ownStart, 2)} aim ${fmt(r.ownAim, 2)} foul ${fmt(r.ownFoul, 2)}; plan ${planStart}/${rec.target}; label ${dg.label} (case ${row[8]}); sentence "${text}" shown ${shown} cap ${fmt(view.capCm, 2)} cm; marks ${view.marks.length}; check ${view.check.enabled}`);
        check(`${id} label = case`, dg.label === row[8], dg.label);
        check(`${id} words = port sentence`, text === words, `"${text}" vs "${words}"`);
        check(`${id} sentence shown`, shown && view.sentence.getSceneObject().isEnabledInHierarchy);
        if (dg.label === "MADE") {
          check(`${id} MADE: "Made."`, text === "Made.");
          check(`${id} MADE: no marks`, view.marks.length === 0);
          check(`${id} MADE: the check on the rack`, view.check.isEnabledInHierarchy);
        } else {
          check(`${id} no check after a miss`, !view.check.enabled);
          check(`${id} five marks`, view.marks.length === 5);
          const px = (n: string): number => byName[n] ? byName[n].getTransform().getLocalPosition().x : NaN;
          const tol = 0.1 * BOARD_CM;
          const near = (n: string, b: number): boolean => Math.abs(px(n) - ownX(b, hand)) <= tol;
          check(`${id} strip on the start board`, near("Start Strip", r.ownStart), fmt((px("Start Strip") - ownX(r.ownStart, hand)) / BOARD_CM, 3));
          check(`${id} tick on the plan start`, near("Plan Tick", planStart));
          check(`${id} dot on the aim board`, near("Aim Dot", r.ownAim));
          check(`${id} ring on the target`, near("Target Ring", rec.target));
          // bracket ends from its mesh bounds (the legs' centres) and scale
          const bo = byName["Walk Bracket"];
          const rmv = bo.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
          const sx = bo.getTransform().getLocalScale().x;
          const half = (rmv.mesh.aabbMax.x - BRACKET_LEG_W_CM / 2) * sx;
          const ends = [px("Walk Bracket") - half, px("Walk Bracket") + half];
          const want = [ownX(r.ownStart, hand), ownX(r.ownFoul, hand)].sort((x, y) => x - y);
          if (Math.abs(r.ownFoul - r.ownStart) >= 0.5) check(`${id} bracket ends on start and foul`, Math.abs(ends[0] - want[0]) <= tol && Math.abs(ends[1] - want[1]) <= tol, `${fmt(ends[0], 2)},${fmt(ends[1], 2)} vs ${fmt(want[0], 2)},${fmt(want[1], 2)}`);
          else check(`${id} minimal bracket on the foul board`, near("Walk Bracket", r.ownFoul));
          // colours
          const amberOf = (n: string): boolean => {
            const v = view.marks.filter((m) => m.mark.name === n)[0];
            const c = v.rmv.mainMaterial.mainPass.baseColor as vec4;
            return c.r > c.g;
          };
          const want3: { [n: string]: boolean } = { "Start Strip": Math.abs(errS) >= 1, "Plan Tick": Math.abs(errS) >= 1, "Walk Bracket": Math.abs(errW) >= 1, "Aim Dot": Math.abs(errA) >= 1, "Target Ring": Math.abs(errA) >= 1 };
          for (const n of Object.keys(want3)) check(`${id} ${n} ${want3[n] ? "amber" : "green"}`, amberOf(n) === want3[n]);
          // glow
          const lab = dg.label;
          const glowWant: { [n: string]: boolean } = {
            "Start Strip": lab === "START" || lab.indexOf("start") >= 0, "Plan Tick": lab === "START" || lab.indexOf("start") >= 0,
            "Walk Bracket": lab === "DRIFT" || lab.indexOf("drift") >= 0, "Aim Dot": lab === "AIM" || lab.indexOf("aim") >= 0, "Target Ring": lab === "AIM" || lab.indexOf("aim") >= 0,
          };
          for (const n of Object.keys(glowWant)) {
            const s = seen[n];
            const glowed = !!s && s.maxScale > 1.05 && s.maxBright > s.minBright + 0.05;
            const still = !!s && Math.abs(s.maxScale - 1) < 1e-4 && Math.abs(s.maxBright - s.minBright) < 1e-4;
            check(`${id} ${n} glow ${glowWant[n]}`, glowWant[n] ? glowed : still, s ? `scale ${fmt(s.minScale, 3)}..${fmt(s.maxScale, 3)} bright ${fmt(s.minBright, 3)}..${fmt(s.maxBright, 3)}` : "unseen");
          }
          const on = (n: string): number => (seen[n] ? seen[n].firstOn : NaN);
          print(`[C4] ${id} bloom: strip ${fmt(on("Start Strip"), 3)} tick ${fmt(on("Plan Tick"), 3)} bracket ${fmt(on("Walk Bracket"), 3)} dot ${fmt(on("Aim Dot"), 3)} ring ${fmt(on("Target Ring"), 3)} s; glow ${Object.keys(seen).map((n) => n + " " + fmt(seen[n].maxScale, 3)).join(", ")}`);
          check(`${id} bloom order`, on("Start Strip") < 0.1 && on("Walk Bracket") >= 0.3 - 0.06 && on("Walk Bracket") < 0.4 && on("Aim Dot") >= 0.6 - 0.06 && on("Aim Dot") < 0.7);
          // marks inside the frame
          for (const v of view.marks) {
            const p = v.obj.getTransform().getLocalPosition();
            check(`${id} ${v.mark.name} in frame`, inFrame(p.x, p.y, p.z));
          }
        }
        // the sentence block's corners and the buttons, inside the frame
        const st = view.sentence.getSceneObject().getTransform();
        const mn = view.sentence.localAabbMin(), mx = view.sentence.localAabbMax();
        const o = h.laneOrigin();
        let cornersIn = true;
        for (const c of [new vec3(mn.x, mn.y, 0), new vec3(mx.x, mn.y, 0), new vec3(mn.x, mx.y, 0), new vec3(mx.x, mx.y, 0)]) {
          const w = st.getWorldTransform().multiplyPoint(c);
          cornersIn = cornersIn && inFrame(w.x - o.x, w.y - o.y, w.z - o.z);
        }
        const bIn = (so: SceneObject): boolean => {
          const p = so.getTransform().getWorldPosition();
          return so.isEnabledInHierarchy && inFrame(p.x - o.x, p.y - o.y, p.z - o.z);
        };
        print(`[C4] ${id} sentence block ${fmt(mx.x - mn.x, 1)} x ${fmt(mx.y - mn.y, 1)} cm, corners in frame ${cornersIn}; Again in frame ${bIn(view.againObj)}, Next leave in frame ${bIn(view.nextObj)}`);
        check(`${id} sentence in frame`, cornersIn);
        // session 6 fix: the rack, the sentence block and the buttons must not overlap on screen, and the rack stays in frame
        const rectOf = (so: SceneObject, x0: number, y0: number, x1: number, y1: number): number[] => {
          const wt = so.getTransform().getWorldTransform();
          let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
          for (const c of [new vec3(x0, y0, 0), new vec3(x1, y0, 0), new vec3(x0, y1, 0), new vec3(x1, y1, 0)]) {
            const w = wt.multiplyPoint(c);
            const q = h.screen(w.x - o.x, w.y - o.y, w.z - o.z);
            u0 = Math.min(u0, q.u); u1 = Math.max(u1, q.u); v0 = Math.min(v0, q.v); v1 = Math.max(v1, q.v);
          }
          return [u0, v0, u1, v1];
        };
        const rackR = rectOf(ui.rack as SceneObject, -10, -15.6, 10, 9.5);
        const textR = rectOf(view.sentence.getSceneObject(), mn.x, mn.y, mx.x, mx.y);
        const aR = rectOf(view.againObj, -5.5, -5, 5.5, 5), nR = rectOf(view.nextObj, -5.5, -5, 5.5, 5);
        const apart = (p: number[], q: number[]): boolean => p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1];
        const rs = (r: number[]): string => r.map((x) => fmt(x, 3)).join(",");
        print(`[C4] ${id} screen rects (u0,v0,u1,v1): rack ${rs(rackR)} text ${rs(textR)} Again ${rs(aR)} Next ${rs(nR)}`);
        check(`${id} rack in frame`, rackR[0] >= 0 && rackR[1] >= 0 && rackR[2] <= 1 && rackR[3] <= 1 && (ui.rack as SceneObject).isEnabledInHierarchy);
        check(`${id} rack / text / buttons do not overlap`, apart(rackR, textR) && apart(rackR, aR) && apart(rackR, nR) && apart(textR, aR) && apart(textR, nR) && apart(aR, nR));
        check(`${id} buttons shown and in frame`, bIn(view.againObj) && bIn(view.nextObj));
      }

      // ---- Again, with a real SIK pinch
      {
        await driveCase(a, "C219");
        const leave0 = flow.state.leave.join("-");
        const n0 = view.againPresses;
        await LeafHandInteractor.get("right").trigger(findInteractableByName(AGAIN_BUTTON_NAME, undefined, true) as any);
        for (let i = 0; i < 3; i++) await nextFrame();
        print(`[C4] Again pinched: presses ${n0} -> ${view.againPresses}, phase ${flow.state.phase}, leave ${flow.state.leave.join("-")} (was ${leave0}), marks ${view.marks.length}, reveal up ${view.root.enabled}, buttons ${view.againObj.enabled}/${view.nextObj.enabled}`);
        check("Again: one press", view.againPresses === n0 + 1);
        check("Again: CHOOSING, same leave, cleared", flow.state.phase === "CHOOSING" && flow.state.leave.join("-") === leave0 && view.marks.length === 0 && !view.root.enabled && !view.againObj.enabled);
      }
      // ---- Next leave, on a dealt leave of round 1 (the 6 pin), with a real SIK pinch
      {
        flow.deal(1, 2);
        const rh0 = flow.state.rhLeave.join("-");
        const rec = recommend(flow.state.rhLeave);
        // a miss: the planned start and aim, walk drifting 3 boards
        const dr = await driveCase(a, "deal:" + rec.stand + ":" + rec.target + ":" + (rec.stand + 3));
        const n0 = view.nextPresses;
        await LeafHandInteractor.get("right").trigger(findInteractableByName(NEXT_BUTTON_NAME, undefined, true) as any);
        for (let i = 0; i < 3; i++) await nextFrame();
        const want = ROUND_1[3].join("-");
        print(`[C4] Next leave pinched after ${rh0} (${dr.phases.join(">")}): presses ${n0} -> ${view.nextPresses}, phase ${flow.state.phase}, round ${flow.state.round} leave ${flow.state.leaveIndex + 1} rh ${flow.state.rhLeave.join("-")} (want ${want}), marks ${view.marks.length}, reveal up ${view.root.enabled}`);
        check("Next leave: one press", view.nextPresses === n0 + 1);
        check("Next leave: advanced, cleared", flow.state.phase === "CHOOSING" && flow.state.round === 1 && flow.state.leaveIndex === 3 && flow.state.rhLeave.join("-") === want && view.marks.length === 0 && !view.root.enabled);
      }
      print(`[C4] audited ${a.stats.frames} frames (${a.revealFrames} in REVEAL); allow-list failures before the reveal ${a.stats.failures.length}`);
      for (const f of a.stats.failures.slice(0, 5)) print(`[C4] FAIL ${f}`);
      print(`[C4] checks failed: ${bad}`);
      expect(a.stats.failures.length).toBe(0);
      expect(bad).toBe(0);
    } finally {
      flow.plantLeave([10], "R");
      h.release();
    }
  }
}

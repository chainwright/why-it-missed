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
// - Again and Next leave pinched by LEAF's simulated hand on the SIK buttons (LeafHandInteractor; no person's hand):
//   Again -> CHOOSING, same leave, marks gone; Next leave (on a dealt leave of
//   round 1) -> the next leave of the round, marks gone.
// Session 7 (readability fixes from the day-3 stills), each numeric:
// - the lane's own dots and arrows dim while marks are up: the "Lane/Marks"
//   material's luminance during the reveal <= 0.55 of its luminance before,
//   every amber mark >= 0.3 brighter than it and every green mark >= 0.08
//   (own luminance formula); unchanged for a make; full again after Again;
// - the target ring reads outside the aim dot: its inner edge (read from the
//   ring mesh's vertices) is >= 0.5 board outside the dot's edge across the
//   lane and >= 1 board along it, its line is >= 0.5 board, and it is drawn
//   after the dot (render order);
// - the stalk is as tall as the text it carries (within 0.3 cm of the text's
//   measured height) and absent for "Made.";
// - the row sits inside the frame with margin: rack's left edge at u >= 0.04,
//   the buttons' right edge at u <= 0.96; the one-time label is not drawn
//   while the reveal holds the rack;
// - the text block is no taller than its band (it steps the cap down for a
//   long sentence, measured on THAT sentence) and "Made." is at 4 cm.
// Session 9 (judge round 2: the reveal named the cause and stopped):
// - under the sentence, on its own line, the next move: the drawn text equals
//   the sentence + the test's OWN next-ball line for that case, written out
//   below word for word with the brief's board numbers; UNSURE is shown in the
//   new words (no "eyes", no "on plan", no claim about the release); a make
//   has no second line;
// - the plan's marks carry their board: "plan 31" beside the plan tick and
//   "plan 20" beside the target ring (own numbers; since session 10 a label
//   stands beside its mark, not on its board), drawn, inside the frame, clear
//   of the sentence, the rack, the buttons and of each other, letters at
//   least 0.6 deg tall from the eye; none for a make.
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
// session 9: own copy of the five labels a miss must carry: [object name, text or "plan" (then the board follows)]
const OWN_LABELS: [string, string][] = [["Start Strip Label", "you"], ["Plan Tick Label", "plan"], ["Walk Bracket Label", "walk"], ["Aim Dot Label", "you"], ["Target Ring Label", "plan"]];
// own copy of what each case's second line must say (the brief's table: 10 pin stand 31 target 20; 3-9 stand 28
// target 20; the left-hander's cases use the same numbers from the left gutter), and the plan's two boards
const OWN_NEXT: { [id: string]: string } = {
  C219: "Next ball: start on 31 and walk straight.",
  C224: "Next ball: start on 31.",
  C231: "Next ball: aim at board 20.",
  C284: "Next ball: start on 28 and walk straight.",
  C287: "Next ball: aim at board 20 and walk straight.",
  C234: "Next ball: start on 31, aim at board 20.",
  C217: "",
  C603: "Next ball: start on 31 and walk straight.",
  C551: "Next ball: aim at board 15 and walk straight.",
};
const OWN_PLAN: { [id: string]: [string, string] } = {
  C219: ["31", "20"], C224: ["31", "20"], C231: ["31", "20"], C284: ["28", "20"], C287: ["28", "20"], C234: ["31", "20"], C603: ["31", "20"], C551: ["14.5", "15"],
};
const OWN_UNSURE = "No clear cause in your start, aim or walk. This Lens does not measure the release.";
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
    // ages of the REVEAL frames seen, in order (the first is the reveal's own frame, age 0)
    let ages: number[] = [];
    a.each = (): void => {
      if (flow.state.phase !== "REVEAL") return;
      const age = flow.revealAge(h.state.time);
      if (ages.length < 4) ages.push(age);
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
    // session 7: the lane's own marks (dots, arrows), read from the drawn object's material
    const lum = (c: vec4): number => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
    let laneMarks: RenderMeshVisual | null = null;
    for (let i = 0; i < h.main.laneRoot.getChildrenCount(); i++) {
      const o = h.main.laneRoot.getChild(i);
      if (o.name === "Marks") laneMarks = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
    }
    const laneLum = (): number => (laneMarks ? lum(laneMarks.mainMaterial.mainPass.baseColor as vec4) : NaN);
    const laneFull = laneLum();
    print(`[C4] lane marks luminance before any reveal ${fmt(laneFull, 3)}`);
    check("lane marks found, full colour before the reveal", laneFull > 0.8, fmt(laneFull, 3));
    try {
      for (const id of IDS) {
        seen = {};
        ages = [];
        const r: DriveRun = await driveCase(a, id);
        const row = CASES.filter((c) => c[0] === id)[0];
        const hand = r.hand as HandK;
        const rh = r.leave.map((p) => (hand === "L" ? MIR[p] : p)).sort((x, y) => x - y);
        const drift0 = row[9];
        const dg = diagnose(rh, r.ownStart, r.ownAim, r.ownFoul, { expected_drift: drift0, reported_made: row[10] });
        // the first line: the port's sentence as shown; UNSURE in the test's own copy of the new words
        const line1 = dg.label === "UNSURE" ? OWN_UNSURE : spoken(sentence(dg, hand));
        const words = OWN_NEXT[id] === "" ? line1 : line1 + "\n" + OWN_NEXT[id];
        const rec = recommend(rh);
        const planStart = rec.stand - drift0;
        const text = view.sentence.text;
        const shown = view.sentenceShown && (view.sentence.textFill.color as vec4).a > 0.99;
        const byName: { [n: string]: SceneObject } = {};
        for (const v of view.marks) byName[v.mark.name] = v.obj;
        const errS = r.ownStart - planStart, errW = r.ownFoul - r.ownStart - drift0, errA = r.ownAim - rec.target;
        print(`[C4] ${id} ${hand} ${r.leave.join("-")}: start ${fmt(r.ownStart, 2)} aim ${fmt(r.ownAim, 2)} foul ${fmt(r.ownFoul, 2)}; plan ${planStart}/${rec.target}; label ${dg.label} (case ${row[8]}); sentence "${text}" shown ${shown} cap ${fmt(view.capCm, 2)} cm; marks ${view.marks.length}; check ${view.check.enabled}`);
        check(`${id} label = case`, dg.label === row[8], dg.label);
        check(`${id} words = the sentence, then the own next-ball line`, text === words, `"${text.replace(/\n/g, " / ")}" vs "${words.replace(/\n/g, " / ")}"`);
        check(`${id} no overclaim in the drawn words`, !/eyes|on plan|came from/i.test(text), text);
        check(`${id} sentence shown`, shown && view.sentence.getSceneObject().isEnabledInHierarchy);
        if (dg.label === "MADE") {
          check(`${id} MADE: "Made." and no second line`, text === "Made." && text.indexOf("Next ball") < 0);
          check(`${id} MADE: no words on the lane`, view.labels.length === 0, String(view.labels.length));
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
          // the start marks are on by the first frame after the reveal's own (session 7: one 150 ms preview frame
          // put that frame at 0.175 s and failed the old "< 0.1 s" form of this check, with the Lens correct)
          check(`${id} bloom order`, on("Start Strip") <= Math.max(ages.length > 1 ? ages[1] : 0, 0.1) + 1e-6 && on("Start Strip") < 0.3 && on("Walk Bracket") >= 0.3 - 0.06 && on("Walk Bracket") < 0.4 && on("Aim Dot") >= 0.6 - 0.06 && on("Aim Dot") < 0.7);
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

        // ---- session 7: the text block stays inside its band (the fit must measure THIS sentence, not the one before)
        const maxH = view.pose ? view.pose.maxHeightCm : NaN;
        check(`${id} text block inside its band`, mx.y - mn.y <= maxH + 0.3, `${fmt(mx.y - mn.y, 2)} vs band ${fmt(maxH, 2)} cm`);
        // session 9: a miss's block carries two paragraphs, so it steps down from 4 cm; a make stays at 4 cm
        check(`${id} cap: 4 cm for a make, stepped down only as far as the band needs for a miss`, dg.label === "MADE" ? view.capCm >= 4 - 1e-6 : view.capCm <= 4 + 1e-6, fmt(view.capCm, 2));
        check(`${id} cap never under 2.4 cm`, view.capCm >= 2.4 - 1e-6, fmt(view.capCm, 2));
        // ---- session 9: the words on the plan's marks
        if (dg.label !== "MADE") {
          const eyeW = h.camObj.getTransform().getWorldPosition();
          const lr: { n: string; r: number[] }[] = [];
          for (const l of view.labels) {
            const lm = l.text.localAabbMin(), lx = l.text.localAabbMax();
            const rect = rectOf(l.obj, lm.x, lm.y, lx.x, lx.y);
            const hgt = lx.y - lm.y;
            const deg = (Math.atan2(hgt, l.obj.getTransform().getWorldPosition().sub(eyeW).length) * 180) / Math.PI;
            lr.push({ n: l.label.name, r: rect });
            print(`[C4] ${id} label "${l.text.text}" (${l.label.name}): x ${fmt(l.obj.getTransform().getLocalPosition().x, 2)} cm, ${fmt(-l.obj.getTransform().getLocalPosition().z, 0)} cm past the line, letters ${fmt(hgt, 2)} cm = ${fmt(deg, 2)} deg, screen ${rs(rect)}, drawn ${l.obj.isEnabledInHierarchy}`);
            check(`${id} ${l.label.name} drawn`, l.obj.isEnabledInHierarchy && hgt > 0);
            check(`${id} ${l.label.name} inside the frame, margin 0.02`, rect[0] >= 0.02 && rect[1] >= 0.02 && rect[2] <= 0.98 && rect[3] <= 0.98, rs(rect));
            check(`${id} ${l.label.name} letters >= 0.6 deg tall`, deg >= 0.6, fmt(deg, 2));
            check(`${id} ${l.label.name} clear of the sentence, the rack and the buttons`, apart(rect, textR) && apart(rect, rackR) && apart(rect, aR) && apart(rect, nR), rs(rect));
          }
          check(`${id} labels clear of each other`, lr.every((p, i) => lr.every((q, j) => j <= i || apart(p.r, q.r))), lr.map((q) => q.n.replace(" Label", "") + " " + rs(q.r)).join(" | "));
          // session 9 (fix 5): every mark is named: "you" on the bowler's own boards, "walk" beside the bracket
          check(`${id} five labels, one per mark, worded you / plan N / walk / you / plan N`, view.labels.length === 5 && OWN_LABELS.every(([n, t]) => view.labels.some((l) => l.label.name === n && (t === "plan" ? l.text.text.indexOf("plan ") === 0 : l.text.text === t))), view.labels.map((l) => l.label.name + "=" + l.text.text).join(", "));
          // session 10: a label stands BESIDE its mark, level with it, not on its board (c8-ghost-line measures how far);
          // here: each label within 25 cm of its mark's centre across the lane and on the mark's own stretch of lane
          for (const l of view.labels) {
            const mo = byName[l.label.mark];
            const lp = l.obj.getTransform().getLocalPosition(), mp = mo.getTransform().getLocalPosition();
            const half = (l.text.localAabbMax().x - l.text.localAabbMin().x) / 2;
            const mHalf = (mo.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh.aabbMax.x * mo.getTransform().getLocalScale().x;
            const gapX = Math.abs(lp.x - mp.x) - half - mHalf;
            check(`${id} ${l.label.name} beside its mark, not on it (clear by 0.3 to 25 cm), within 25 cm of it along the lane`, gapX >= 0.3 && gapX <= 25 && Math.abs(lp.z - mp.z) <= 25, `${fmt(gapX, 2)} cm, ${fmt(Math.abs(lp.z - mp.z), 1)} cm`);
          }
          // "walk": beside the bracket (its drawn letters clear of both bracket ends), within 6 cm of an end, on the lane
          const wv = view.labels.filter((l) => l.label.name === "Walk Bracket Label")[0];
          if (wv) {
            const wx = wv.obj.getTransform().getLocalPosition().x;
            const wHalf = (wv.text.localAabbMax().x - wv.text.localAabbMin().x) / 2;
            const bx = byName["Walk Bracket"].getTransform().getLocalPosition().x;
            const bHalf = (byName["Walk Bracket"].getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mesh.aabbMax.x * byName["Walk Bracket"].getTransform().getLocalScale().x;
            const gapR = wx - wHalf - (bx + bHalf), gapL = bx - bHalf - (wx + wHalf);
            const gap = Math.max(gapR, gapL);
            print(`[C4] ${id} "walk" at x ${fmt(wx, 2)} cm, letters ${fmt(2 * wHalf, 2)} cm wide; bracket ${fmt(bx - bHalf, 2)}..${fmt(bx + bHalf, 2)} cm; clear by ${fmt(gap, 2)} cm`);
            check(`${id} "walk" beside the bracket: clear of it by 0.5 to 6 cm, on the lane`, gap >= 0.5 && gap <= 6 && Math.abs(wx) + wHalf <= (41.5 * 2.54) / 2 + 0.5, fmt(gap, 2));
          }
          const lt = (n: string): string => { const v = view.labels.filter((l) => l.label.name === n)[0]; return v ? v.text.text : "(none)"; };
          check(`${id} the plan tick's label says "plan ${OWN_PLAN[id][0]}", and the tick is on that board`, lt("Plan Tick Label") === "plan " + OWN_PLAN[id][0] && Math.abs(byName["Plan Tick"].getTransform().getLocalPosition().x - ownX(Number(OWN_PLAN[id][0]), hand)) <= 0.1 * BOARD_CM, lt("Plan Tick Label"));
          check(`${id} the target ring's label says "plan ${OWN_PLAN[id][1]}", and the ring is on that board`, lt("Target Ring Label") === "plan " + OWN_PLAN[id][1] && Math.abs(byName["Target Ring"].getTransform().getLocalPosition().x - ownX(Number(OWN_PLAN[id][1]), hand)) <= 0.1 * BOARD_CM, lt("Target Ring Label"));
        }
        // ---- session 7: readability
        const ll = laneLum();
        const labelOn = (ui.hint as Text).getSceneObject().isEnabledInHierarchy;
        const edgeL = rackR[0], edgeR = Math.max(aR[2], nR[2]);
        check(`${id} row margin: rack u0 >= 0.04, buttons u1 <= 0.96`, edgeL >= 0.04 && edgeR <= 0.96, `${fmt(edgeL, 3)} ${fmt(edgeR, 3)}`);
        check(`${id} the choosing hint is not drawn during the reveal`, !labelOn);
        const srmv = view.stalk.getComponent("Component.RenderMeshVisual") as RenderMeshVisual;
        const stalkH = (srmv.mesh.aabbMax.y - srmv.mesh.aabbMin.y) * view.stalk.getTransform().getLocalScale().y;
        const textH = mx.y - mn.y;
        if (dg.label === "MADE") {
          check(`${id} MADE: no stalk`, !view.stalk.isEnabledInHierarchy);
          check(`${id} MADE: lane marks not dimmed`, Math.abs(ll - laneFull) < 1e-4, fmt(ll, 3));
          print(`[C4] ${id} s7: lane marks ${fmt(ll, 3)} (full ${fmt(laneFull, 3)}); stalk on ${view.stalk.isEnabledInHierarchy}; row u ${fmt(edgeL, 3)}..${fmt(edgeR, 3)}; label drawn ${labelOn}`);
        } else {
          check(`${id} stalk as tall as the text`, view.stalk.isEnabledInHierarchy && Math.abs(stalkH - textH) <= 0.3, `${fmt(stalkH, 2)} vs ${fmt(textH, 2)}`);
          check(`${id} lane marks dimmed to <= 0.55 of full`, ll <= 0.55 * laneFull, `${fmt(ll, 3)} vs ${fmt(laneFull, 3)}`);
          let minAmber = 9, minGreen = 9;
          for (const v of view.marks) {
            const base = seen[v.mark.name] ? seen[v.mark.name].minBright : NaN;
            const c = v.rmv.mainMaterial.mainPass.baseColor as vec4;
            if (c.r > c.g) minAmber = Math.min(minAmber, base); else minGreen = Math.min(minGreen, base);
          }
          check(`${id} amber marks >= 0.3 brighter than the lane's marks`, minAmber === 9 || minAmber - ll >= 0.3, fmt(minAmber - ll, 3));
          check(`${id} green marks >= 0.08 brighter than the lane's marks`, minGreen === 9 || minGreen - ll >= 0.08, fmt(minGreen - ll, 3));
          // the ring against the dot, from the meshes
          const ringV = view.marks.filter((m) => m.mark.name === "Target Ring")[0];
          const dotV = view.marks.filter((m) => m.mark.name === "Aim Dot")[0];
          const pos = ringV.rmv.mesh.extractVerticesForAttribute("position");
          let innerX = 1e9, innerZ = 1e9;
          for (let i = 0; i + 2 < pos.length; i += 3) {
            if (Math.abs(pos[i + 2]) < 1e-3) innerX = Math.min(innerX, Math.abs(pos[i]));
            if (Math.abs(pos[i]) < 1e-3) innerZ = Math.min(innerZ, Math.abs(pos[i + 2]));
          }
          const outerX = ringV.rmv.mesh.aabbMax.x, dotX = dotV.rmv.mesh.aabbMax.x, dotZ = dotV.rmv.mesh.aabbMax.z;
          const gapX = (innerX - dotX) / BOARD_CM, gapZ = (innerZ - dotZ) / BOARD_CM, line = (outerX - innerX) / BOARD_CM;
          const oR = ringV.rmv.getRenderOrder(), oD = dotV.rmv.getRenderOrder();
          check(`${id} ring gap across >= 0.5 board`, gapX >= 0.5, fmt(gapX, 3));
          check(`${id} ring gap along >= 1 board`, gapZ >= 1, fmt(gapZ, 3));
          check(`${id} ring line >= 0.5 board`, line >= 0.5, fmt(line, 3));
          check(`${id} ring drawn after the dot`, oR > oD, `${oR} vs ${oD}`);
          print(`[C4] ${id} s7: lane marks ${fmt(ll, 3)} (full ${fmt(laneFull, 3)}), amber - lane ${minAmber === 9 ? "n/a" : fmt(minAmber - ll, 3)}, green - lane ${minGreen === 9 ? "n/a" : fmt(minGreen - ll, 3)}; ring gap ${fmt(gapX, 2)} / ${fmt(gapZ, 2)} boards, line ${fmt(line, 2)}, order ring ${oR} dot ${oD}; stalk ${fmt(stalkH, 2)} cm vs text ${fmt(textH, 2)} cm; row u ${fmt(edgeL, 3)}..${fmt(edgeR, 3)}; label drawn ${labelOn}`);
        }
      }

      // ---- Again, pinched by LEAF's simulated hand
      {
        await driveCase(a, "C219");
        const leave0 = flow.state.leave.join("-");
        const n0 = view.againPresses;
        await LeafHandInteractor.get("right").trigger(findInteractableByName(AGAIN_BUTTON_NAME, undefined, true) as any);
        for (let i = 0; i < 3; i++) await nextFrame();
        print(`[C4] Again pinched: presses ${n0} -> ${view.againPresses}, phase ${flow.state.phase}, leave ${flow.state.leave.join("-")} (was ${leave0}), marks ${view.marks.length}, reveal up ${view.root.enabled}, buttons ${view.againObj.enabled}/${view.nextObj.enabled}`);
        check("Again: one press", view.againPresses === n0 + 1);
        check("Again: lane marks back to full colour", Math.abs(laneLum() - laneFull) < 1e-4, fmt(laneLum(), 3));
        check("Again: CHOOSING, same leave, cleared (marks and their words)", flow.state.phase === "CHOOSING" && flow.state.leave.join("-") === leave0 && view.marks.length === 0 && view.labels.length === 0 && !view.root.enabled && !view.againObj.enabled);
      }
      // ---- Next leave, on a dealt leave of round 1 (the 6 pin), pinched by LEAF's simulated hand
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

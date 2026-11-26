// Session 7: shared by c5, c5b and the round stills. Plays a round of six
// through the Lens the way the demo autopilot will: for each dealt leave,
// plant a reference case BY ID on it (flow.plantRoundCase: same hand, same
// pins, the round position kept), drive start -> hold -> walk -> stop
// (WimDrive.driveCase), wait for the reveal, press the "next" button.
// The expected counts are the test's OWN: its own copy of the two rounds, its
// own label -> bucket rule, counting the labels the planted cases carry
// (lens_says in the case table), not anything read back from the Lens's tally.
// Preview only.

import { LeafHandInteractor } from "Leaf.lspkg/Interactors/interactor/LeafTwoHandInteractor";
import { findInteractableByName } from "Leaf.lspkg/Interactors/InteractableUtils";
import { nextFrame } from "Leaf.lspkg/Utils/common/Utils";
import { FrameAudit, enabledVisuals } from "./WimAudit";
import { driveCase } from "./WimDrive";
import { WimUI } from "../../Scripts/UI/WimUI";
import { RevealView, NEXT_BUTTON_NAME, AGAIN_BUTTON_NAME } from "../../Scripts/Reveal/RevealView";
import { RoundCardView } from "../../Scripts/Reveal/RoundCardView";
import { CASES } from "../../Scripts/Spare/SpareCasesData";

/** Own copy of the two rounds (right-hander's pins). Session 9: round 2 deals the same six leaves as round 1. */
export const OWN_ROUNDS: number[][][] = [[[10], [7], [6], [4], [3, 9], [2, 8]], [[10], [7], [6], [4], [3, 9], [2, 8]]];
/** Own copy of the caption a scripted round's card must carry (every LEAF round is scripted: the scenario moves the head). */
export const OWN_CAPTION = "Demo round: shots planted by script";

export interface OwnCounts { leaves: number; made: number; start: number; aim: number; walk: number; mixed: number; unsure: number }

/** Own rule: the bucket a label is counted in. */
export function ownBucket(label: string): string {
  if (label === "MADE") return "made";
  if (label === "DRIFT") return "walk";
  if (label === "START") return "start";
  if (label === "AIM") return "aim";
  if (label === "UNSURE") return "unsure";
  return label.indexOf("MIXED:") === 0 ? "mixed" : "?";
}

export function ownCounts(labels: string[]): OwnCounts {
  const c: { [k: string]: number } = { leaves: labels.length, made: 0, start: 0, aim: 0, walk: 0, mixed: 0, unsure: 0 };
  for (const l of labels) c[ownBucket(l)] = (c[ownBucket(l)] || 0) + 1;
  return c as any as OwnCounts;
}

/** The case's label in the case table (lens_says). */
export function caseLabel(id: string): string {
  const row = CASES.filter((c) => c[0] === id)[0];
  return row ? row[8] : "?";
}

/** Own: the card column expected for a round's labels, top to bottom (header, made, sub, start, aim, walk, mixed, unsure). */
export function ownColumn(round: number, labels: string[]): string[] {
  const c = ownCounts(labels);
  return ["Round " + round, c.made + " of " + c.leaves, "", String(c.start), String(c.aim), String(c.walk), String(c.mixed), String(c.unsure)];
}

/** Own copy of the card's row labels. */
export const OWN_ROW_LABELS = ["", "Made", "Misses by cause", "Start", "Aim", "Walk", "Two causes", "No clear cause"];

export class RoundPlayer {
  readonly a: FrameAudit;
  readonly ui: WimUI;
  readonly view: RevealView;
  readonly card: RoundCardView;
  bad = 0;
  tag: string;

  constructor(a: FrameAudit, tag: string) {
    this.a = a;
    this.tag = tag;
    this.ui = WimUI.instance as WimUI;
    this.view = this.ui.reveal as RevealView;
    this.card = this.ui.card as RoundCardView;
  }

  check(name: string, ok: boolean, d: string = ""): void {
    if (!ok) {
      this.bad++;
      print(`[${this.tag}] FAIL ${name} ${d}`);
    }
  }

  /** Press the "next" button: a pinch by LEAF's simulated hand on the SIK button (LeafHandInteractor; no person's hand), or the Lens's own handler when `pinch` is false. */
  async pressNext(pinch: boolean): Promise<void> {
    const n0 = this.view.nextPresses;
    if (pinch) {
      await LeafHandInteractor.get("right").trigger(findInteractableByName(NEXT_BUTTON_NAME, undefined, true) as any);
      this.check("next: one press per pinch", this.view.nextPresses === n0 + 1, `${n0} -> ${this.view.nextPresses}`);
    } else {
      this.a.h.main.nextLeave();
    }
    for (let i = 0; i < 3; i++) await nextFrame();
    await this.a.frame();
  }

  async pressAgain(): Promise<void> {
    await LeafHandInteractor.get("right").trigger(findInteractableByName(AGAIN_BUTTON_NAME, undefined, true) as any);
    for (let i = 0; i < 3; i++) await nextFrame();
    await this.a.frame();
  }

  /**
   * Play round `round` with the six case ids (one per dealt leave, in order).
   * `againAt` >= 0: on that leave, after its first roll, pinch Again and roll
   * `againId` (which must NOT be counted). Ends on the sixth reveal, the
   * "next" button unpressed. Returns the labels that count.
   */
  async playRound(round: number, ids: string[], pinchNext: boolean, againAt: number = -1, againId: string = ""): Promise<string[]> {
    const flow = this.a.h.main.flow;
    const labels: string[] = [];
    for (let i = 0; i < 6; i++) {
      const f = flow.state;
      const wantLeave = OWN_ROUNDS[round - 1][i].join("-");
      this.check(`r${round} leave ${i + 1}: dealt ${wantLeave}, CHOOSING`, f.round === round && f.leaveIndex === i && f.rhLeave.join("-") === wantLeave && f.phase === "CHOOSING",
        `round ${f.round} index ${f.leaveIndex} rh ${f.rhLeave.join("-")} ${f.phase}`);
      const r = await driveCase(this.a, "round:" + ids[i], false, 9, 1.2);
      const lab = caseLabel(ids[i]);
      labels.push(lab);
      const roll = flow.roll;
      const btn = this.view.nextText.text;
      const wantBtn = i < 5 ? "Next leave" : "See round";
      print(`[${this.tag}] r${round} leave ${i + 1} (${r.leave.join("-")}) case ${ids[i]}: ${r.phases.join(">")}, label ${roll ? roll.label : "?"} (case ${lab}), counted ${flow.state.rollCounted}, button "${btn}"`);
      this.check(`r${round} leave ${i + 1}: reveal, label = case`, flow.state.phase === "REVEAL" && roll !== null && roll.label === lab, roll ? roll.label : "no roll");
      this.check(`r${round} leave ${i + 1}: counted`, flow.state.rollCounted === true);
      this.check(`r${round} leave ${i + 1}: button reads "${wantBtn}"`, btn === wantBtn && this.view.nextObj.isEnabledInHierarchy, btn);
      this.check(`r${round} leave ${i + 1}: still round ${round} leave ${i + 1}`, flow.state.round === round && flow.state.leaveIndex === i);
      if (i === againAt) {
        await this.pressAgain();
        this.check(`r${round} leave ${i + 1}: Again -> CHOOSING, same leave`, flow.state.phase === "CHOOSING" && flow.state.round === round && flow.state.leaveIndex === i && flow.state.rhLeave.join("-") === wantLeave);
        await driveCase(this.a, "round:" + againId, false, 9, 1.2);
        const roll2 = flow.roll;
        print(`[${this.tag}] r${round} leave ${i + 1} AGAIN with ${againId}: label ${roll2 ? roll2.label : "?"} (case ${caseLabel(againId)}), counted ${flow.state.rollCounted}`);
        this.check(`r${round} leave ${i + 1}: the Again roll reveals its own label`, flow.state.phase === "REVEAL" && roll2 !== null && roll2.label === caseLabel(againId) && roll2.label !== lab);
        this.check(`r${round} leave ${i + 1}: the Again roll is not counted`, flow.state.rollCounted === false);
      }
      if (i < 5) await this.pressNext(pinchNext);
    }
    return labels;
  }

  /** The card's column `c` as drawn (enabled cells' text; "" for a cell not drawn), top to bottom. */
  drawnColumn(c: number): string[] {
    return this.card.cols[c].map((t) => (t.getSceneObject().isEnabledInHierarchy ? t.text : ""));
  }

  drawnLabels(): string[] {
    return this.card.labels.map((t) => (t.getSceneObject().isEnabledInHierarchy ? t.text : ""));
  }

  /** Screen rect (u0, v0, u1, v1) of a drawn Text, from its own bounds. */
  textRect(t: Text): number[] {
    const h = this.a.h;
    const o = h.laneOrigin();
    const wt = t.getSceneObject().getTransform().getWorldTransform();
    const mn = t.localAabbMin(), mx = t.localAabbMax();
    let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
    for (const c of [new vec3(mn.x, mn.y, 0), new vec3(mx.x, mn.y, 0), new vec3(mn.x, mx.y, 0), new vec3(mx.x, mx.y, 0)]) {
      const w = wt.multiplyPoint(c);
      const q = h.screen(w.x - o.x, w.y - o.y, w.z - o.z);
      u0 = Math.min(u0, q.u); u1 = Math.max(u1, q.u); v0 = Math.min(v0, q.v); v1 = Math.max(v1, q.v);
    }
    return [u0, v0, u1, v1];
  }

  /**
   * Everything about the card on show that does not depend on the counts:
   * phase, the reveal gone, the rack hidden, the lane's marks at full colour,
   * only the card / the one button / the corner tag / the lane drawn, every
   * cell inside the frame (margin 0.04) and apart from every other cell and
   * from the button, cap height, no Again.
   */
  checkCardDrawn(nCols: number, laneFull: number, laneLum: number): void {
    const h = this.a.h;
    const flow = h.main.flow;
    this.check("card: phase ROUND_CARD", flow.state.phase === "ROUND_CARD", flow.state.phase);
    this.check("card: drawn", this.card.isUp() && this.card.root.isEnabledInHierarchy);
    this.check("card: the reveal is gone (no marks, no sentence)", this.view.marks.length === 0 && !this.view.root.enabled);
    this.check("card: the leave rack is hidden", !(this.ui.rack as SceneObject).isEnabledInHierarchy);
    this.check("card: no Again button", !this.view.againObj.isEnabledInHierarchy);
    this.check("card: the lane's own marks at full colour", Math.abs(laneLum - laneFull) < 1e-4, `${laneLum} vs ${laneFull}`);
    this.check("card: readout hidden", !(this.ui.readout as Text).getSceneObject().isEnabledInHierarchy);
    // only these may be drawn
    const allowed = ["Lane/", "UI/Round Card/", "UI/" + NEXT_BUTTON_NAME, "UI/Corner Tag"];
    const extra = enabledVisuals(this.a.laneRoot).concat(enabledVisuals(this.a.uiRoot)).filter((p) => !allowed.some((q) => p.indexOf(q) === 0));
    this.check("card: nothing else is drawn", extra.length === 0, extra.join(","));
    // cells: in frame with margin, apart
    const rects: { n: string; r: number[] }[] = [];
    const add = (t: Text): void => {
      if (t.getSceneObject().isEnabledInHierarchy) rects.push({ n: t.getSceneObject().name, r: this.textRect(t) });
    };
    for (const t of this.card.labels) add(t);
    for (let c = 0; c < this.card.cols.length; c++) for (const t of this.card.cols[c]) add(t);
    const want = 7 + nCols * 7; // 7 row labels (the header row has none) + 7 cells per round (the sub-heading row has none)
    this.check(`card: ${want} cells drawn`, rects.length === want, String(rects.length));
    // session 9: this round was walked by a script (the scenario sets the head pose, DeviceTracking off) with
    // shots planted by case id, so the card must say so: one line, word for word, drawn, above the table
    const cap = this.card.caption;
    const capOn = cap.getSceneObject().isEnabledInHierarchy;
    this.check("card: the head is script-driven in this scenario (the Lens's own flag)", h.main.scripted === true);
    this.check(`card: caption "${OWN_CAPTION}" is drawn`, capOn && cap.text === OWN_CAPTION, capOn ? cap.text : "(not drawn)");
    if (capOn) {
      const cr = this.textRect(cap);
      const tableTop = rects.map((q) => q.r[1]).reduce((x, y) => Math.min(x, y), 9);
      const capCm = cap.localAabbMax().y - cap.localAabbMin().y;
      this.check("card: the caption is above the table", cr[3] <= tableTop, `${cr[3].toFixed(3)} vs ${tableTop.toFixed(3)}`);
      this.check("card: the caption's letters are at least 1.5 cm tall", capCm >= 1.5, capCm.toFixed(2));
      print(`[${this.tag}] caption "${cap.text}": screen u ${cr[0].toFixed(3)}..${cr[2].toFixed(3)} v ${cr[1].toFixed(3)}..${cr[3].toFixed(3)}, ${capCm.toFixed(2)} cm tall (with descenders); table top v ${tableTop.toFixed(3)}`);
      rects.push({ n: "caption", r: cr });
    }
    // the button's rect from its 11 x 10 cm face
    const bt = this.view.nextObj.getTransform().getWorldTransform();
    const o = h.laneOrigin();
    let b = [9, 9, -9, -9];
    for (const c of [new vec3(-5.5, -5, 0), new vec3(5.5, -5, 0), new vec3(-5.5, 5, 0), new vec3(5.5, 5, 0)]) {
      const w = bt.multiplyPoint(c);
      const q = h.screen(w.x - o.x, w.y - o.y, w.z - o.z);
      b = [Math.min(b[0], q.u), Math.min(b[1], q.v), Math.max(b[2], q.u), Math.max(b[3], q.v)];
    }
    rects.push({ n: "button", r: b });
    let u0 = 9, v0 = 9, u1 = -9, v1 = -9;
    for (const q of rects) { u0 = Math.min(u0, q.r[0]); v0 = Math.min(v0, q.r[1]); u1 = Math.max(u1, q.r[2]); v1 = Math.max(v1, q.r[3]); }
    this.check("card: every cell and the button inside the frame, margin 0.04", u0 >= 0.04 && v0 >= 0.04 && u1 <= 0.96 && v1 <= 0.96, `${u0.toFixed(3)},${v0.toFixed(3)},${u1.toFixed(3)},${v1.toFixed(3)}`);
    const apart = (p: number[], q: number[]): boolean => p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1];
    const clash: string[] = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) if (!apart(rects[i].r, rects[j].r)) clash.push(rects[i].n + " x " + rects[j].n);
    this.check("card: no cell overlaps another or the button", clash.length === 0, clash.slice(0, 4).join("; "));
    // session 9: the quieter cells ("Round N" headers, "Misses by cause") are drawn at >= 0.78 of full brightness
    // (they were 0.62 and read weakly over the wood), and stay quieter than the counts
    const lumOf = (t: Text): number => { const c = t.textFill.color as vec4; return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b; };
    const dimCells = [this.card.labels[2], this.card.cols[0][0]].map(lumOf), full = lumOf(this.card.labels[1]);
    this.check("card: dim cells at 0.78 or brighter, still under the counts", dimCells.every((l) => l >= 0.78 && l < full), `${dimCells.map((l) => l.toFixed(3)).join(" ")} vs ${full.toFixed(3)}`);
    print(`[${this.tag}] card brightness: "Misses by cause" ${dimCells[0].toFixed(3)}, "Round 1" ${dimCells[1].toFixed(3)}, counts ${full.toFixed(3)}`);
    // cap height: "Made" has no descender, so its bounds' height is the cap height (2.4 cm)
    const made = this.card.labels[1];
    const capCm = made.localAabbMax().y - made.localAabbMin().y;
    this.check("card: cap height 2.4 cm (+-0.3)", Math.abs(capCm - 2.4) <= 0.3, capCm.toFixed(2));
    const widest = rects.filter((q) => q.n !== "button" && q.n !== "caption").map((q) => q.r[2] - q.r[0]).reduce((x, y) => Math.max(x, y), 0);
    print(`[${this.tag}] card drawn: ${want} cells + button${capOn ? " + caption" : ""}, screen box u ${u0.toFixed(3)}..${u1.toFixed(3)} v ${v0.toFixed(3)}..${v1.toFixed(3)}, cap ${capCm.toFixed(2)} cm, widest cell ${widest.toFixed(3)} of the frame, button u ${b[0].toFixed(3)}..${b[2].toFixed(3)}; other visuals ${extra.length}`);
  }
}

/** Luminance of the lane's own marks (dots, arrows), read from the drawn object's material. */
export function laneMarksLum(laneRoot: SceneObject): number {
  for (let i = 0; i < laneRoot.getChildrenCount(); i++) {
    const o = laneRoot.getChild(i);
    if (o.name !== "Marks") continue;
    const c = (o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual).mainMaterial.mainPass.baseColor as vec4;
    return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
  }
  return NaN;
}
